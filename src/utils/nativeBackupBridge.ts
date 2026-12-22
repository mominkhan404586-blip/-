/**
 * Cross-platform backup file picker bridge.
 * - On native Android APK (Capacitor): calls BackupStoragePlugin (ACTION_CREATE_DOCUMENT / ACTION_OPEN_DOCUMENT).
 * - On modern desktop/Chromium web: uses File System Access API (save/open pickers) when available.
 * - On other browsers/WebViews: falls back cleanly to standard file download / file input.
 * 100% offline.
 */

import { Capacitor, registerPlugin } from '@capacitor/core';
import type { BackupHistoryEntry, BackupHistoryStatus } from './backupSystem';
import { utf8ByteLength } from './backupCrypto';

interface NativeSaveResult {
  cancelled?: boolean;
  uri?: string;
  displayName?: string;
  sizeBytes?: number;
  locationLabel?: string;
  persistablePermission?: boolean;
}

interface NativeOpenResult {
  cancelled?: boolean;
  uri?: string;
  displayName?: string;
  sizeBytes?: number;
  locationLabel?: string;
  content?: string;
}

interface NativeExistsResult {
  exists: boolean;
  displayName?: string;
  sizeBytes?: number;
  locationLabel?: string;
  reason?: string;
}

interface BackupStoragePluginInterface {
  saveBackupDocument(options: {
    filename: string;
    content: string;
    mimeType?: string;
  }): Promise<NativeSaveResult>;
  openBackupDocument(): Promise<NativeOpenResult>;
  checkDocumentExists(options: { uri: string }): Promise<NativeExistsResult>;
}

const BackupStorage = registerPlugin<BackupStoragePluginInterface>('BackupStorage');

export function isNativeAndroidBackupAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export interface SaveBackupOutcome {
  cancelled: boolean;
  saved: boolean;
  filename: string;
  sizeBytes: number;
  locationLabel: string;
  uri?: string;
  persistablePermission?: boolean;
  status: BackupHistoryStatus;
  error?: string;
}

export interface OpenBackupOutcome {
  cancelled: boolean;
  ok: boolean;
  filename?: string;
  sizeBytes?: number;
  locationLabel?: string;
  uri?: string;
  content?: string;
  error?: string;
}

interface FileSystemWritableFileStreamLike {
  write: (data: string | Blob) => Promise<void>;
  close: () => Promise<void>;
}

interface FileSystemFileHandleLike {
  name?: string;
  createWritable: () => Promise<FileSystemWritableFileStreamLike>;
  getFile: () => Promise<File>;
}

type WindowWithFS = Window & {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandleLike>;
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandleLike[]>;
};

export async function saveBackupFileWithPicker(params: {
  filename: string;
  content: string;
}): Promise<SaveBackupOutcome> {
  const byteSize = utf8ByteLength(params.content);

  // 1. Native Android APK — Storage Access Framework (ACTION_CREATE_DOCUMENT)
  if (isNativeAndroidBackupAvailable()) {
    try {
      const res = await BackupStorage.saveBackupDocument({
        filename: params.filename,
        content: params.content,
        mimeType: 'application/json',
      });
      if (res.cancelled) {
        return {
          cancelled: true,
          saved: false,
          filename: params.filename,
          sizeBytes: byteSize,
          locationLabel: '',
          status: 'unverified',
        };
      }
      return {
        cancelled: false,
        saved: true,
        filename: res.displayName || params.filename,
        sizeBytes: res.sizeBytes && res.sizeBytes > 0 ? res.sizeBytes : byteSize,
        locationLabel: res.locationLabel || 'Selected Folder',
        uri: res.uri,
        persistablePermission: Boolean(res.persistablePermission),
        status: 'available',
      };
    } catch (err) {
      return {
        cancelled: false,
        saved: false,
        filename: params.filename,
        sizeBytes: byteSize,
        locationLabel: '',
        status: 'failed',
        error: err instanceof Error ? err.message : 'Failed to save backup file via Android File Picker.',
      };
    }
  }

  // 2. Modern Web — File System Access API (lets desktop users choose folder & filename)
  const win = typeof window !== 'undefined' ? (window as WindowWithFS) : undefined;
  if (win && typeof win.showSaveFilePicker === 'function') {
    try {
      // Only use native web picker when top-level or permitted; iframe blocks throw SecurityError
      const handle = await win.showSaveFilePicker({
        suggestedName: params.filename,
        types: [
          {
            description: 'BatchFee Backup (.json)',
            accept: { 'application/json': ['.json', '.bfbak'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(params.content);
      await writable.close();
      return {
        cancelled: false,
        saved: true,
        filename: handle.name || params.filename,
        sizeBytes: byteSize,
        locationLabel: 'User Selected Folder',
        status: 'unverified',
      };
    } catch (err) {
      const domErr = err as { name?: string };
      if (domErr?.name === 'AbortError') {
        return {
          cancelled: true,
          saved: false,
          filename: params.filename,
          sizeBytes: byteSize,
          locationLabel: '',
          status: 'unverified',
        };
      }
      // Fall through cleanly to standard browser download if SecurityError (e.g., iframe) or unsupported
    }
  }

  // 3. Universal browser download fallback
  try {
    const blob = new Blob([params.content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = params.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return {
      cancelled: false,
      saved: true,
      filename: params.filename,
      sizeBytes: byteSize,
      locationLabel: 'Browser Downloads',
      status: 'downloaded',
    };
  } catch (err) {
    return {
      cancelled: false,
      saved: false,
      filename: params.filename,
      sizeBytes: byteSize,
      locationLabel: '',
      status: 'failed',
      error: err instanceof Error ? err.message : 'Browser download failed.',
    };
  }
}

export async function openBackupFileWithNativePicker(): Promise<OpenBackupOutcome> {
  if (!isNativeAndroidBackupAvailable()) {
    return { cancelled: false, ok: false, error: 'NATIVE_PICKER_UNAVAILABLE' };
  }
  try {
    const res = await BackupStorage.openBackupDocument();
    if (res.cancelled) {
      return { cancelled: true, ok: false };
    }
    if (typeof res.content !== 'string') {
      return { cancelled: false, ok: false, error: 'Selected file could not be read.' };
    }
    return {
      cancelled: false,
      ok: true,
      filename: res.displayName || 'backup.json',
      sizeBytes: res.sizeBytes || utf8ByteLength(res.content),
      locationLabel: res.locationLabel || 'Selected Folder',
      uri: res.uri,
      content: res.content,
    };
  } catch (err) {
    return {
      cancelled: false,
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to open backup file.',
    };
  }
}

/**
 * Verifies whether a previously saved backup URI still exists on Android.
 * Never falsely claims a file exists on web browsers where URI persistence is unavailable.
 */
export async function checkBackupEntryExists(
  entry: BackupHistoryEntry
): Promise<{ status: BackupHistoryStatus; sizeBytes?: number; locationLabel?: string }> {
  if (!isNativeAndroidBackupAvailable()) {
    return { status: entry.status === 'downloaded' ? 'downloaded' : 'unverified' };
  }
  if (!entry.uri) {
    return { status: 'missing' };
  }
  try {
    const res = await BackupStorage.checkDocumentExists({ uri: entry.uri });
    return {
      status: res.exists ? 'available' : 'missing',
      sizeBytes: res.sizeBytes && res.sizeBytes > 0 ? res.sizeBytes : entry.sizeBytes,
      locationLabel: res.locationLabel || entry.locationLabel,
    };
  } catch {
    return { status: 'missing' };
  }
}
