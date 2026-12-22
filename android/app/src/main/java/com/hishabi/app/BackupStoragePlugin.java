package com.hishabi.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Native Android Storage Access Framework (SAF) plugin for BatchFee.
 * Supports ACTION_CREATE_DOCUMENT and ACTION_OPEN_DOCUMENT so users can pick
 * Internal Storage, Downloads, Documents, SD Card, or create custom folders
 * completely offline with zero external storage permissions required.
 */
@CapacitorPlugin(name = "BackupStorage")
public class BackupStoragePlugin extends Plugin {
    private static final int MAX_BACKUP_BYTES = 25 * 1024 * 1024; // 25 MB safety guard

    @PluginMethod
    public void saveBackupDocument(PluginCall call) {
        String filename = call.getString("filename", "batchfee-backup.bfbak.json");
        String content = call.getString("content", "");
        String mimeType = call.getString("mimeType", "application/json");

        if (content == null || content.isEmpty()) {
            call.reject("Backup content is empty.");
            return;
        }

        // Save pending payload in call data map isn't persisted on process kill,
        // keep reference on plugin instance for the active ActivityResult flow.
        pendingSaveContent = content;
        writeTempPayload(content);

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mimeType != null && !mimeType.isEmpty() ? mimeType : "application/json");
        intent.putExtra(Intent.EXTRA_TITLE, sanitizeTitle(filename));
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);

        startActivityForResult(call, intent, "handleSaveDocumentResult");
    }

    private String pendingSaveContent = null;
    private static final String TEMP_BACKUP_FILE = "pending_backup_export.tmp";

    private void writeTempPayload(String content) {
        try {
            File tmp = new File(getContext().getCacheDir(), TEMP_BACKUP_FILE);
            try (FileOutputStream fos = new FileOutputStream(tmp)) {
                fos.write(content.getBytes(StandardCharsets.UTF_8));
                fos.flush();
            }
        } catch (Exception ignored) {
            // In-memory reference remains primary
        }
    }

    private String readTempPayload() {
        try {
            File tmp = new File(getContext().getCacheDir(), TEMP_BACKUP_FILE);
            if (!tmp.exists()) return null;
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            try (FileInputStream fis = new FileInputStream(tmp)) {
                byte[] chunk = new byte[8192];
                int n;
                while ((n = fis.read(chunk)) != -1) {
                    buf.write(chunk, 0, n);
                }
            }
            return new String(buf.toByteArray(), StandardCharsets.UTF_8);
        } catch (Exception ignored) {
            return null;
        }
    }

    private void clearTempPayload() {
        try {
            File tmp = new File(getContext().getCacheDir(), TEMP_BACKUP_FILE);
            if (tmp.exists()) {
                tmp.delete();
            }
        } catch (Exception ignored) {
            // ignore cleanup failure
        }
    }

    @ActivityCallback
    private void handleSaveDocumentResult(PluginCall call, ActivityResult result) {
        String contentToWrite = pendingSaveContent != null ? pendingSaveContent : readTempPayload();
        pendingSaveContent = null;
        clearTempPayload();

        if (call == null) {
            return;
        }

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            JSObject cancelled = new JSObject();
            cancelled.put("cancelled", true);
            call.resolve(cancelled);
            return;
        }

        Uri uri = result.getData().getData();
        if (contentToWrite == null) {
            call.reject("Backup payload was lost before writing. Please try again.");
            return;
        }

        ContentResolver resolver = getContext().getContentResolver();
        boolean persistablePermission = false;
        try {
            int flags = result.getData().getFlags()
                & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            if (flags == 0) {
                flags = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
            }
            resolver.takePersistableUriPermission(uri, flags);
            persistablePermission = true;
        } catch (Exception ignored) {
            // Some third-party providers do not grant persistable permissions.
        }

        byte[] bytes = contentToWrite.getBytes(StandardCharsets.UTF_8);
        try (OutputStream out = resolver.openOutputStream(uri, "wt")) {
            if (out == null) {
                call.reject("Could not open selected location for writing.");
                return;
            }
            out.write(bytes);
            out.flush();
        } catch (Exception e) {
            call.reject("Failed to save backup file: " + (e.getMessage() != null ? e.getMessage() : "Write error"));
            return;
        }

        FileMeta meta = queryMeta(resolver, uri);
        JSObject ret = new JSObject();
        ret.put("cancelled", false);
        ret.put("uri", uri.toString());
        ret.put("displayName", meta.displayName != null ? meta.displayName : sanitizeTitle(call.getString("filename", "batchfee-backup.bfbak.json")));
        ret.put("sizeBytes", meta.sizeBytes > 0 ? meta.sizeBytes : bytes.length);
        ret.put("locationLabel", formatLocationLabel(uri));
        ret.put("persistablePermission", persistablePermission);
        call.resolve(ret);
    }

    @PluginMethod
    public void openBackupDocument(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        // Use */* without EXTRA_MIME_TYPES so .json and .bfbak files remain selectable on all Android ROMs
        intent.setType("*/*");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);

        startActivityForResult(call, intent, "handleOpenDocumentResult");
    }

    @ActivityCallback
    private void handleOpenDocumentResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            JSObject cancelled = new JSObject();
            cancelled.put("cancelled", true);
            call.resolve(cancelled);
            return;
        }

        Uri uri = result.getData().getData();
        ContentResolver resolver = getContext().getContentResolver();
        try {
            resolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception ignored) {
            // Optional best-effort persistence
        }

        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) {
                call.reject("Could not read selected backup file.");
                return;
            }
            byte[] chunk = new byte[8192];
            int total = 0;
            int read;
            while ((read = in.read(chunk)) != -1) {
                total += read;
                if (total > MAX_BACKUP_BYTES) {
                    call.reject("Backup file is too large (max 25 MB).");
                    return;
                }
                buffer.write(chunk, 0, read);
            }
        } catch (Exception e) {
            call.reject("Failed to read backup file: " + (e.getMessage() != null ? e.getMessage() : "Read error"));
            return;
        }

        byte[] rawBytes = buffer.toByteArray();
        FileMeta meta = queryMeta(resolver, uri);
        JSObject ret = new JSObject();
        ret.put("cancelled", false);
        ret.put("uri", uri.toString());
        ret.put("displayName", meta.displayName != null ? meta.displayName : "backup.json");
        ret.put("sizeBytes", meta.sizeBytes > 0 ? meta.sizeBytes : rawBytes.length);
        ret.put("locationLabel", formatLocationLabel(uri));
        ret.put("content", new String(rawBytes, StandardCharsets.UTF_8));
        call.resolve(ret);
    }

    @PluginMethod
    public void checkDocumentExists(PluginCall call) {
        String uriStr = call.getString("uri", "");
        if (uriStr == null || uriStr.trim().isEmpty()) {
            JSObject ret = new JSObject();
            ret.put("exists", false);
            ret.put("reason", "no_uri");
            call.resolve(ret);
            return;
        }

        try {
            Uri uri = Uri.parse(uriStr);
            ContentResolver resolver = getContext().getContentResolver();
            FileMeta meta = queryMeta(resolver, uri);

            if (meta.displayName == null) {
                JSObject ret = new JSObject();
                ret.put("exists", false);
                ret.put("reason", "missing_or_moved");
                call.resolve(ret);
                return;
            }

            // Double-check readability to avoid reporting stale provider entries as present
            boolean readable = false;
            try (InputStream in = resolver.openInputStream(uri)) {
                if (in != null) {
                    readable = true;
                }
            } catch (Exception ignored) {
                readable = false;
            }

            JSObject ret = new JSObject();
            ret.put("exists", readable);
            ret.put("displayName", meta.displayName);
            ret.put("sizeBytes", meta.sizeBytes);
            ret.put("locationLabel", formatLocationLabel(uri));
            ret.put("reason", readable ? "ok" : "permission_lost_or_missing");
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("exists", false);
            ret.put("reason", "access_error");
            call.resolve(ret);
        }
    }

    private static class FileMeta {
        String displayName;
        long sizeBytes;
    }

    private FileMeta queryMeta(ContentResolver resolver, Uri uri) {
        FileMeta meta = new FileMeta();
        String[] projection = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        try (Cursor cursor = resolver.query(uri, projection, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (nameIdx >= 0 && !cursor.isNull(nameIdx)) {
                    meta.displayName = cursor.getString(nameIdx);
                }
                int sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE);
                if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) {
                    meta.sizeBytes = cursor.getLong(sizeIdx);
                }
            }
        } catch (Exception ignored) {
            // Return partial/empty metadata; caller marks missing honestly.
        }
        return meta;
    }

    private String sanitizeTitle(String name) {
        if (name == null || name.trim().isEmpty()) {
            return "batchfee-backup.bfbak.json";
        }
        String cleaned = name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        if (cleaned.contains("..")) {
            cleaned = cleaned.replace("..", "_");
        }
        return cleaned.isEmpty() ? "batchfee-backup.bfbak.json" : cleaned;
    }

    private String formatLocationLabel(Uri uri) {
        if (uri == null) return "Selected Folder";
        String authority = uri.getAuthority() != null ? uri.getAuthority() : "";
        String docId = "";
        try {
            if (DocumentsContract.isDocumentUri(getContext(), uri)) {
                docId = DocumentsContract.getDocumentId(uri);
            }
        } catch (Exception ignored) {
            docId = "";
        }

        if (authority.contains("downloads")) {
            return "Downloads";
        }
        if (authority.contains("externalstorage") && docId.contains(":")) {
            String[] parts = docId.split(":", 2);
            String volume = parts[0];
            String relPath = parts[1];
            int slash = relPath.lastIndexOf('/');
            String folder = slash > 0 ? relPath.substring(0, slash) : "";
            String storageName = "primary".equalsIgnoreCase(volume) ? "Internal Storage" : "SD Card (" + volume + ")";
            return folder.isEmpty() ? storageName : storageName + " / " + folder;
        }
        if (!authority.isEmpty()) {
            return authority;
        }
        return "Selected Folder";
    }
}
