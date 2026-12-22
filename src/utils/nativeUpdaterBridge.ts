import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export interface ApkDownloadProgress {
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
  stage: 'downloading' | 'verifying';
}

export interface ApkDownloadResult {
  filePath: string;
  sizeBytes: number;
  sha256: string;
  verified: boolean;
}

export interface ApkInstallResult {
  launched: boolean;
  permissionRequired: boolean;
}

interface AppUpdaterPluginInterface {
  canInstallPackages(): Promise<{ allowed: boolean; requiresPermissionApi: boolean }>;
  openInstallPermissionSettings(): Promise<{ opened: boolean }>;
  cancelDownload(): Promise<{ cancelled: boolean }>;
  cleanupUpdateCache(): Promise<{ cleaned: boolean }>;
  downloadAndVerifyApk(options: {
    url: string;
    expectedSha256?: string;
    version?: string;
  }): Promise<ApkDownloadResult>;
  installApk(options: { filePath: string }): Promise<ApkInstallResult>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: ApkDownloadProgress) => void
  ): Promise<PluginListenerHandle>;
}

const AppUpdater = registerPlugin<AppUpdaterPluginInterface>('AppUpdater');

export function isNativeAppUpdaterAvailable(): boolean {
  try {
    return (
      Capacitor.isNativePlatform() &&
      Capacitor.getPlatform() === 'android' &&
      Capacitor.isPluginAvailable('AppUpdater')
    );
  } catch {
    return false;
  }
}

export async function canInstallApkPackages(): Promise<boolean> {
  if (!isNativeAppUpdaterAvailable()) return false;
  try {
    const res = await AppUpdater.canInstallPackages();
    return Boolean(res?.allowed);
  } catch {
    return false;
  }
}

export async function openInstallUnknownAppsSettings(): Promise<boolean> {
  if (!isNativeAppUpdaterAvailable()) return false;
  try {
    const res = await AppUpdater.openInstallPermissionSettings();
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function cancelNativeApkDownload(): Promise<void> {
  if (!isNativeAppUpdaterAvailable()) return;
  try {
    await AppUpdater.cancelDownload();
  } catch {
    // ignore cancel errors
  }
}

export async function cleanupNativeUpdateCache(): Promise<void> {
  if (!isNativeAppUpdaterAvailable()) return;
  try {
    await AppUpdater.cleanupUpdateCache();
  } catch {
    // ignore cleanup errors
  }
}

export async function downloadAndVerifyNativeApk(params: {
  url: string;
  expectedSha256?: string;
  version?: string;
  onProgress?: (progress: ApkDownloadProgress) => void;
}): Promise<ApkDownloadResult> {
  let listenerHandle: PluginListenerHandle | null = null;
  try {
    if (params.onProgress) {
      listenerHandle = await AppUpdater.addListener('downloadProgress', params.onProgress);
    }
    return await AppUpdater.downloadAndVerifyApk({
      url: params.url,
      expectedSha256: params.expectedSha256,
      version: params.version,
    });
  } finally {
    if (listenerHandle) {
      try {
        await listenerHandle.remove();
      } catch {
        // ignore listener cleanup errors
      }
    }
  }
}

export async function launchNativeApkInstaller(filePath: string): Promise<ApkInstallResult> {
  return AppUpdater.installApk({ filePath });
}
