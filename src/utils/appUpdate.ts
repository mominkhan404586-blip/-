import type { AppUpdateState } from '../types';
import { APP_VERSION } from '../data/coachingData';

export const UPDATE_META_STORAGE_KEY = 'batchfee_update_meta_v1';
export const GITHUB_RELEASE_API_URL =
  'https://api.github.com/repos/mominkhan404586-blip/-/releases/latest';
export const GITHUB_RELEASES_PAGE_URL =
  'https://github.com/mominkhan404586-blip/-/releases/latest';
export const DIRECT_APK_DOWNLOAD_URL =
  'https://github.com/mominkhan404586-blip/-/releases/download/latest/BatchFee.apk';

export const DEFAULT_APP_BUILD = 3;

const ALLOWED_REPO_PATH_PREFIX = '/mominkhan404586-blip/-/';
const ALLOWED_ASSET_HOSTS = new Set([
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

export function compareVersions(a: string, b: string): number {
  const cleanA = a.replace(/^v/i, '').trim().split('.').map((n) => parseInt(n, 10) || 0);
  const cleanB = b.replace(/^v/i, '').trim().split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(cleanA.length, cleanB.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = cleanA[i] || 0;
    const vb = cleanB[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function extractVersionFromRelease(
  tagName?: string,
  name?: string,
  body?: string
): { version?: string; build?: number } {
  const combined = `${tagName || ''} ${name || ''} ${body || ''}`;
  const semverMatch = /v?(\d+\.\d+\.\d+)/i.exec(combined);
  const buildMatch = /(?:versionCode|build(?:\s*code|\s*number)?|vc)[\s:=#\-`]*(\d+)/i.exec(
    combined
  );
  return {
    version: semverMatch ? semverMatch[1] : undefined,
    build: buildMatch ? parseInt(buildMatch[1], 10) : undefined,
  };
}

export function extractSha256FromRelease(body?: string): string | undefined {
  if (!body) return undefined;
  const labeledMatch = /SHA-?256[^\da-fA-F]{0,20}([a-fA-F0-9]{64})\b/i.exec(body);
  if (labeledMatch) return labeledMatch[1].toLowerCase();
  return undefined;
}

export function extractApkSizeFromRelease(body?: string): string | undefined {
  if (!body) return undefined;
  const match =
    /(?:ফাইল\s*সাইজ|APK\s*Size|File\s*Size|Size)\s*[:：]\s*`?([0-9]+(?:\.[0-9]+)?\s*(?:KB|MB|GB|K|M|G|B))`?/i.exec(
      body
    );
  if (!match) return undefined;
  return match[1].trim();
}

export function formatBytesCompact(bytes?: number): string | undefined {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return undefined;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isAllowedApkDownloadUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'github.com') {
      return (
        parsed.pathname.startsWith(ALLOWED_REPO_PATH_PREFIX) &&
        !parsed.pathname.includes('..')
      );
    }
    return ALLOWED_ASSET_HOSTS.has(host);
  } catch {
    return false;
  }
}

export function getUpdateIdentityKey(state: Pick<AppUpdateState, 'latestVersion' | 'latestBuild'>): string {
  const v = (state.latestVersion || '').trim();
  const b = typeof state.latestBuild === 'number' ? String(state.latestBuild) : '';
  return b ? `${v}+${b}` : v;
}

export function isUpdateDismissed(state: AppUpdateState): boolean {
  if (!state.hasUpdate || !state.dismissedVersion) return false;
  const currentKey = getUpdateIdentityKey(state);
  return Boolean(currentKey && state.dismissedVersion === currentKey);
}

export function dismissUpdateForVersion(state: AppUpdateState): AppUpdateState {
  const key = getUpdateIdentityKey(state);
  const next: AppUpdateState = {
    ...state,
    dismissedVersion: key || undefined,
  };
  saveUpdateMeta(next);
  return next;
}

export function isNewerReleaseAvailable(params: {
  installedVersion: string;
  installedBuild: number;
  latestVersion?: string;
  latestBuild?: number;
}): boolean {
  const { installedVersion, installedBuild, latestVersion, latestBuild } = params;
  if (latestVersion && compareVersions(latestVersion, installedVersion) > 0) {
    return true;
  }
  if (
    latestVersion &&
    compareVersions(latestVersion, installedVersion) === 0 &&
    typeof latestBuild === 'number' &&
    latestBuild > installedBuild
  ) {
    return true;
  }
  if (!latestVersion && typeof latestBuild === 'number' && latestBuild > installedBuild) {
    return true;
  }
  return false;
}

export function createInitialUpdateState(
  installedVersion = APP_VERSION,
  installedBuild = DEFAULT_APP_BUILD
): AppUpdateState {
  return {
    status: 'idle',
    installedVersion,
    installedBuild,
    downloadUrl: DIRECT_APK_DOWNLOAD_URL,
    releaseUrl: GITHUB_RELEASES_PAGE_URL,
    hasUpdate: false,
  };
}

export function loadUpdateMeta(
  installedVersion = APP_VERSION,
  installedBuild = DEFAULT_APP_BUILD
): AppUpdateState {
  const base = createInitialUpdateState(installedVersion, installedBuild);
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = localStorage.getItem(UPDATE_META_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppUpdateState>;
    const hasUpdate = isNewerReleaseAvailable({
      installedVersion,
      installedBuild,
      latestVersion: parsed.latestVersion,
      latestBuild: parsed.latestBuild,
    });
    const safeDownloadUrl = isAllowedApkDownloadUrl(parsed.downloadUrl)
      ? parsed.downloadUrl
      : DIRECT_APK_DOWNLOAD_URL;
    return {
      ...base,
      ...parsed,
      installedVersion,
      installedBuild,
      downloadUrl: safeDownloadUrl,
      hasUpdate,
      status: hasUpdate
        ? 'update_available'
        : parsed.status === 'error'
          ? 'error'
          : parsed.lastCheckedAtISO
            ? 'up_to_date'
            : 'idle',
    };
  } catch {
    return base;
  }
}

export function saveUpdateMeta(state: AppUpdateState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(UPDATE_META_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export async function checkForAppUpdate(
  installedVersion = APP_VERSION,
  installedBuild = DEFAULT_APP_BUILD
): Promise<AppUpdateState> {
  const nowISO = new Date().toISOString();
  const prev = loadUpdateMeta(installedVersion, installedBuild);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(GITHUB_RELEASE_API_URL, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      const errState: AppUpdateState = {
        ...prev,
        installedVersion,
        installedBuild,
        lastCheckedAtISO: nowISO,
        status: 'error',
        errorMessage: `HTTP ${res.status}`,
      };
      saveUpdateMeta(errState);
      return errState;
    }

    const payload = (await res.json()) as {
      tag_name?: string;
      name?: string;
      body?: string;
      html_url?: string;
      published_at?: string;
      assets?: Array<{ name?: string; browser_download_url?: string; size?: number }>;
    };

    const extracted = extractVersionFromRelease(payload.tag_name, payload.name, payload.body);
    const apkAsset =
      payload.assets?.find(
        (a) => typeof a.name === 'string' && a.name.toLowerCase() === 'batchfee.apk'
      ) ||
      payload.assets?.find(
        (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk')
      );

    const candidateUrl = apkAsset?.browser_download_url;
    const downloadUrl = isAllowedApkDownloadUrl(candidateUrl)
      ? candidateUrl
      : DIRECT_APK_DOWNLOAD_URL;

    const latestVersion = extracted.version || installedVersion;
    const latestBuild = extracted.build;
    const hasUpdate = isNewerReleaseAvailable({
      installedVersion,
      installedBuild,
      latestVersion,
      latestBuild,
    });

    const releaseNotes = (payload.body || '').trim();
    const expectedSha256 = extractSha256FromRelease(releaseNotes);
    const apkSizeLabel =
      formatBytesCompact(apkAsset?.size) || extractApkSizeFromRelease(releaseNotes);

    const identityKey = getUpdateIdentityKey({ latestVersion, latestBuild });
    const nextDismissed =
      prev.dismissedVersion && prev.dismissedVersion === identityKey
        ? prev.dismissedVersion
        : undefined;

    const nextState: AppUpdateState = {
      status: hasUpdate ? 'update_available' : 'up_to_date',
      installedVersion,
      installedBuild,
      latestVersion,
      latestBuild,
      releaseNotes: releaseNotes || undefined,
      releaseUrl: payload.html_url || GITHUB_RELEASES_PAGE_URL,
      downloadUrl,
      expectedSha256,
      apkSizeLabel,
      publishedAtISO: payload.published_at || undefined,
      dismissedVersion: nextDismissed,
      lastCheckedAtISO: nowISO,
      hasUpdate,
      errorMessage: undefined,
    };
    saveUpdateMeta(nextState);
    return nextState;
  } catch (err) {
    const nextState: AppUpdateState = {
      ...prev,
      installedVersion,
      installedBuild,
      lastCheckedAtISO: nowISO,
      status: 'error',
      errorMessage: err instanceof Error ? err.message : 'Network unavailable',
    };
    saveUpdateMeta(nextState);
    return nextState;
  }
}
