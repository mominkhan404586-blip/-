package com.hishabi.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Native Android in-place APK updater plugin for BatchFee.
 *
 * Security invariants:
 * - Strictly HTTPS-only and allowlisted GitHub release hosts on every redirect hop.
 * - Verifies SHA-256 checksum (when provided) and ZIP/APK magic header before exposing the file.
 * - Stores APKs exclusively inside app cache/updates/ and checks canonical path containment.
 * - Hands off to the official Android Package Installer via FileProvider so existing app data
 *   remains 100% intact during in-place upgrades.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private static final String UPDATES_SUBDIR = "updates";
    private static final String PART_FILENAME = "BatchFee-update.apk.part";
    private static final String READY_FILENAME = "BatchFee-update.apk";
    private static final long MAX_APK_BYTES = 150L * 1024L * 1024L; // 150 MB guard
    private static final int MAX_REDIRECTS = 5;
    private static final int CONNECT_TIMEOUT_MS = 15000;
    private static final int READ_TIMEOUT_MS = 30000;
    private static final String ALLOWED_REPO_PREFIX = "/mominkhan404586-blip/-/";

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean isDownloading = new AtomicBoolean(false);
    private final AtomicBoolean cancelRequested = new AtomicBoolean(false);

    @Override
    protected void handleOnDestroy() {
        cancelRequested.set(true);
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        boolean allowed = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            allowed = getContext().getPackageManager().canRequestPackageInstalls();
        }
        JSObject ret = new JSObject();
        ret.put("allowed", allowed);
        ret.put("requiresPermissionApi", Build.VERSION.SDK_INT >= Build.VERSION_CODES.O);
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Uri packageUri = Uri.parse("package:" + getContext().getPackageName());
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, packageUri);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            }
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Could not open install permission settings: " + e.getMessage());
        }
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        cancelRequested.set(true);
        JSObject ret = new JSObject();
        ret.put("cancelled", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void cleanupUpdateCache(PluginCall call) {
        File dir = getUpdatesDir();
        boolean cleaned = true;
        if (dir.exists()) {
            File[] files = dir.listFiles();
            if (files != null) {
                for (File f : files) {
                    if (!f.delete() && f.exists()) {
                        cleaned = false;
                    }
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("cleaned", cleaned);
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadAndVerifyApk(PluginCall call) {
        String rawUrl = call.getString("url", "");
        String expectedSha256Raw = call.getString("expectedSha256", "");
        final String expectedSha256 = normalizeSha256(expectedSha256Raw);

        if (rawUrl == null || !isAllowedHttpsUrl(rawUrl.trim())) {
            call.reject("Download URL is not allowed.", "BLOCKED_URL");
            return;
        }
        if (expectedSha256Raw != null && !expectedSha256Raw.trim().isEmpty() && expectedSha256.isEmpty()) {
            call.reject("Expected SHA-256 digest is invalid.", "INVALID_CHECKSUM");
            return;
        }
        if (!isDownloading.compareAndSet(false, true)) {
            call.reject("Another update download is already in progress.", "BUSY");
            return;
        }

        cancelRequested.set(false);
        final String startUrl = rawUrl.trim();

        executor.execute(() -> {
            HttpURLConnection conn = null;
            File updatesDir = getUpdatesDir();
            File partFile = new File(updatesDir, PART_FILENAME);
            File readyFile = new File(updatesDir, READY_FILENAME);

            try {
                if (!updatesDir.exists() && !updatesDir.mkdirs()) {
                    throw new IOException("Unable to create update cache directory.");
                }
                if (partFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    partFile.delete();
                }
                if (readyFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    readyFile.delete();
                }

                conn = openValidatedConnection(startUrl);
                int status = conn.getResponseCode();
                if (status < 200 || status >= 300) {
                    throw new IOException("HTTP " + status);
                }

                long totalBytes = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N
                        ? conn.getContentLengthLong()
                        : (long) conn.getContentLength();
                if (totalBytes > MAX_APK_BYTES) {
                    throw new IOException("APK file exceeds maximum allowed size.");
                }

                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                long downloaded = 0L;
                int lastPercent = -1;
                long lastEmitMs = 0L;

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(partFile)) {
                    byte[] buffer = new byte[16 * 1024];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        if (cancelRequested.get() || Thread.currentThread().isInterrupted()) {
                            throw new InterruptedException("Download cancelled by user.");
                        }
                        downloaded += read;
                        if (downloaded > MAX_APK_BYTES) {
                            throw new IOException("APK download exceeded maximum allowed size.");
                        }
                        out.write(buffer, 0, read);
                        digest.update(buffer, 0, read);

                        long now = System.currentTimeMillis();
                        int pct = totalBytes > 0
                                ? (int) Math.min(100L, (downloaded * 100L) / totalBytes)
                                : -1;
                        if (pct != lastPercent || (now - lastEmitMs) >= 180L) {
                            lastPercent = pct;
                            lastEmitMs = now;
                            JSObject progress = new JSObject();
                            progress.put("downloadedBytes", downloaded);
                            progress.put("totalBytes", totalBytes > 0 ? totalBytes : 0);
                            progress.put("percent", pct);
                            progress.put("stage", "downloading");
                            notifyListeners("downloadProgress", progress);
                        }
                    }
                    out.flush();
                }

                if (downloaded < 100L || !hasZipMagicHeader(partFile)) {
                    throw new IOException("Downloaded file is not a valid APK package.");
                }

                JSObject verifyEvent = new JSObject();
                verifyEvent.put("downloadedBytes", downloaded);
                verifyEvent.put("totalBytes", totalBytes > 0 ? totalBytes : downloaded);
                verifyEvent.put("percent", 100);
                verifyEvent.put("stage", "verifying");
                notifyListeners("downloadProgress", verifyEvent);

                String actualSha256 = toHex(digest.digest());
                boolean verified = false;
                if (!expectedSha256.isEmpty()) {
                    if (!MessageDigest.isEqual(
                            actualSha256.getBytes(java.nio.charset.StandardCharsets.US_ASCII),
                            expectedSha256.getBytes(java.nio.charset.StandardCharsets.US_ASCII)
                    )) {
                        //noinspection ResultOfMethodCallIgnored
                        partFile.delete();
                        call.reject(
                                "SHA-256 verification failed. The update file was discarded for your safety.",
                                "CHECKSUM_MISMATCH"
                        );
                        return;
                    }
                    verified = true;
                }

                if (!partFile.renameTo(readyFile)) {
                    throw new IOException("Could not finalize downloaded update file.");
                }

                JSObject result = new JSObject();
                result.put("filePath", readyFile.getCanonicalPath());
                result.put("sizeBytes", readyFile.length());
                result.put("sha256", actualSha256);
                result.put("verified", verified);
                call.resolve(result);
            } catch (InterruptedException e) {
                //noinspection ResultOfMethodCallIgnored
                partFile.delete();
                call.reject("Download cancelled.", "CANCELLED");
            } catch (SecurityException e) {
                //noinspection ResultOfMethodCallIgnored
                partFile.delete();
                call.reject(e.getMessage(), "BLOCKED_URL");
            } catch (Exception e) {
                //noinspection ResultOfMethodCallIgnored
                partFile.delete();
                call.reject(
                        e.getMessage() != null ? e.getMessage() : "Download failed.",
                        "DOWNLOAD_FAILED"
                );
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
                isDownloading.set(false);
            }
        });
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        String requestedPath = call.getString("filePath", "");
        if (requestedPath == null || requestedPath.trim().isEmpty()) {
            call.reject("Update APK path is missing.", "INVALID_PATH");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getContext().getPackageManager().canRequestPackageInstalls()) {
            JSObject ret = new JSObject();
            ret.put("launched", false);
            ret.put("permissionRequired", true);
            call.resolve(ret);
            return;
        }

        try {
            File updatesDir = getUpdatesDir().getCanonicalFile();
            File apkFile = new File(requestedPath).getCanonicalFile();

            // Strict canonical boundary check to prevent arbitrary file exposure via FileProvider
            String dirPrefix = updatesDir.getPath() + File.separator;
            if (!apkFile.getPath().startsWith(dirPrefix) || !apkFile.isFile()) {
                call.reject("Update file location is not permitted.", "INVALID_PATH");
                return;
            }
            if (!hasZipMagicHeader(apkFile)) {
                call.reject("Update file is corrupted or not an APK.", "INVALID_APK");
                return;
            }

            String authority = getContext().getPackageName() + ".fileprovider";
            Uri contentUri = FileProvider.getUriForFile(getContext(), authority, apkFile);

            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(installIntent);

            JSObject ret = new JSObject();
            ret.put("launched", true);
            ret.put("permissionRequired", false);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(
                    "Could not open Android Package Installer: " + e.getMessage(),
                    "INSTALL_FAILED"
            );
        }
    }

    private File getUpdatesDir() {
        return new File(getContext().getCacheDir(), UPDATES_SUBDIR);
    }

    private HttpURLConnection openValidatedConnection(String startUrl) throws IOException {
        String currentUrl = startUrl;
        for (int hops = 0; hops <= MAX_REDIRECTS; hops++) {
            if (!isAllowedHttpsUrl(currentUrl)) {
                throw new SecurityException("Blocked redirect to untrusted URL host.");
            }
            URL parsed = new URL(currentUrl);
            HttpURLConnection conn = (HttpURLConnection) parsed.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
            conn.setReadTimeout(READ_TIMEOUT_MS);
            conn.setRequestMethod("GET");
            conn.setRequestProperty("Accept", "application/octet-stream, application/vnd.android.package-archive");
            conn.setRequestProperty("User-Agent", "BatchFee-Android-Updater");

            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_PERM
                    || code == HttpURLConnection.HTTP_MOVED_TEMP
                    || code == HttpURLConnection.HTTP_SEE_OTHER
                    || code == 307
                    || code == 308) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.trim().isEmpty()) {
                    throw new IOException("Redirect response missing Location header.");
                }
                URL next = new URL(parsed, location.trim());
                currentUrl = next.toString();
                continue;
            }
            return conn;
        }
        throw new IOException("Too many redirects while downloading APK.");
    }

    private boolean isAllowedHttpsUrl(String raw) {
        try {
            URL url = new URL(raw);
            if (!"https".equalsIgnoreCase(url.getProtocol())) {
                return false;
            }
            String host = url.getHost();
            if (host == null) return false;
            String normalizedHost = host.toLowerCase(Locale.ROOT);
            String path = url.getPath() != null ? url.getPath() : "";

            if ("github.com".equals(normalizedHost)) {
                return path.startsWith(ALLOWED_REPO_PREFIX);
            }
            return "objects.githubusercontent.com".equals(normalizedHost)
                    || "release-assets.githubusercontent.com".equals(normalizedHost);
        } catch (Exception ignored) {
            return false;
        }
    }

    private boolean hasZipMagicHeader(File file) {
        if (!file.isFile() || file.length() < 4) return false;
        byte[] header = new byte[4];
        try (FileInputStream fis = new FileInputStream(file)) {
            int read = fis.read(header);
            return read == 4
                    && header[0] == 0x50
                    && header[1] == 0x4B
                    && header[2] == 0x03
                    && header[3] == 0x04;
        } catch (IOException ignored) {
            return false;
        }
    }

    private String normalizeSha256(String value) {
        if (value == null) return "";
        String cleaned = value.trim().toLowerCase(Locale.ROOT);
        if (cleaned.length() != 64) return "";
        for (int i = 0; i < cleaned.length(); i++) {
            char c = cleaned.charAt(i);
            boolean isHex = (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f');
            if (!isHex) return "";
        }
        return cleaned;
    }

    private String toHex(byte[] bytes) {
        char[] hexChars = "0123456789abcdef".toCharArray();
        char[] out = new char[bytes.length * 2];
        for (int i = 0; i < bytes.length; i++) {
            int v = bytes[i] & 0xFF;
            out[i * 2] = hexChars[v >>> 4];
            out[i * 2 + 1] = hexChars[v & 0x0F];
        }
        return new String(out);
    }
}
