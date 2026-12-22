export type AppDistribution = 'direct' | 'play_store';

export const PLAY_STORE_PACKAGE_ID = 'com.hishabi.app';
export const GOOGLE_PLAY_STORE_URL =
  `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE_ID}`;

export function resolveAppDistribution(rawValue?: string): AppDistribution {
  const normalized = (rawValue || '').trim().toLowerCase();
  if (normalized === 'play_store' || normalized === 'playstore' || normalized === 'google_play') {
    return 'play_store';
  }
  return 'direct';
}

export function getAppDistribution(): AppDistribution {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    return resolveAppDistribution(env?.VITE_DISTRIBUTION);
  } catch {
    return 'direct';
  }
}

export function isPlayStoreDistribution(rawValue?: string): boolean {
  if (rawValue !== undefined) {
    return resolveAppDistribution(rawValue) === 'play_store';
  }
  return getAppDistribution() === 'play_store';
}
