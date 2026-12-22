import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAppSharePayload } from './dashboardHelpers.ts';
import {
  GOOGLE_PLAY_STORE_URL,
  isPlayStoreDistribution,
  resolveAppDistribution,
} from './distribution.ts';

test('resolveAppDistribution distinguishes direct and play_store modes safely', () => {
  assert.equal(resolveAppDistribution(undefined), 'direct');
  assert.equal(resolveAppDistribution(''), 'direct');
  assert.equal(resolveAppDistribution('direct'), 'direct');
  assert.equal(resolveAppDistribution('play_store'), 'play_store');
  assert.equal(resolveAppDistribution('PLAYSTORE'), 'play_store');
  assert.equal(resolveAppDistribution('google_play'), 'play_store');
  assert.equal(isPlayStoreDistribution('play_store'), true);
  assert.equal(isPlayStoreDistribution('direct'), false);
});

test('buildAppSharePayload uses Google Play Store URL when isPlayStore is true', () => {
  const playPayload = buildAppSharePayload({ lang: 'en', isPlayStore: true });
  assert.equal(playPayload.apkUrl, GOOGLE_PLAY_STORE_URL);
  assert.ok(playPayload.fullText.includes('Google Play Store:'));
  assert.ok(!playPayload.fullText.includes('BatchFee.apk'));

  const directPayload = buildAppSharePayload({ lang: 'bn', isPlayStore: false });
  assert.ok(directPayload.apkUrl.endsWith('/BatchFee.apk'));
  assert.ok(directPayload.fullText.includes('Android APK:'));
});
