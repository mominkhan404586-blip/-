import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareVersions,
  createInitialUpdateState,
  dismissUpdateForVersion,
  extractApkSizeFromRelease,
  extractSha256FromRelease,
  extractVersionFromRelease,
  formatBytesCompact,
  isAllowedApkDownloadUrl,
  isNewerReleaseAvailable,
  isUpdateDismissed,
} from './appUpdate.ts';

const SAMPLE_SHA256 =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

test('extractSha256FromRelease parses CI release notes format and rejects invalid digests', () => {
  const ciNotes = [
    '**BatchFee — Smart Fee Management** (Android APK)',
    '- ভার্সন: `v2.4.0` (versionCode `12`)',
    '- ফাইল সাইজ: `14M`',
    `- SHA-256: \`${SAMPLE_SHA256.toUpperCase()}\``,
  ].join('\n');

  assert.equal(extractSha256FromRelease(ciNotes), SAMPLE_SHA256);
  assert.equal(extractSha256FromRelease('SHA-256: not-a-real-hash'), undefined);
  assert.equal(extractSha256FromRelease(''), undefined);
});

test('extractApkSizeFromRelease parses Bengali and English size lines', () => {
  assert.equal(extractApkSizeFromRelease('- ফাইল সাইজ: `14M`'), '14M');
  assert.equal(extractApkSizeFromRelease('APK Size: 12.4 MB'), '12.4 MB');
  assert.equal(extractApkSizeFromRelease('No size here'), undefined);
  assert.equal(formatBytesCompact(512), '512 B');
  assert.equal(formatBytesCompact(2048), '2 KB');
  assert.equal(formatBytesCompact(5 * 1024 * 1024), '5.0 MB');
});

test('isAllowedApkDownloadUrl enforces HTTPS and strict GitHub allowlist', () => {
  assert.equal(
    isAllowedApkDownloadUrl(
      'https://github.com/mominkhan404586-blip/-/releases/download/latest/BatchFee.apk'
    ),
    true
  );
  assert.equal(
    isAllowedApkDownloadUrl(
      'https://objects.githubusercontent.com/github-production-release-asset-2e65be/123/abc'
    ),
    true
  );
  assert.equal(
    isAllowedApkDownloadUrl(
      'https://release-assets.githubusercontent.com/github-production-release-asset/123/abc'
    ),
    true
  );

  // Blocked cases
  assert.equal(
    isAllowedApkDownloadUrl(
      'http://github.com/mominkhan404586-blip/-/releases/download/latest/BatchFee.apk'
    ),
    false
  );
  assert.equal(
    isAllowedApkDownloadUrl('https://github.com/evil-user/evil-repo/releases/download/v1/a.apk'),
    false
  );
  assert.equal(
    isAllowedApkDownloadUrl('https://github.com/mominkhan404586-blip/-/../../other/file.apk'),
    false
  );
  assert.equal(isAllowedApkDownloadUrl('https://example.com/BatchFee.apk'), false);
  assert.equal(isAllowedApkDownloadUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedApkDownloadUrl(''), false);
});

test('version comparison and update detection handle semver and build numbers', () => {
  assert.equal(compareVersions('2.1.0', '2.0.9'), 1);
  assert.equal(compareVersions('v2.1.0', '2.1.0'), 0);
  assert.equal(compareVersions('1.9.9', '2.0.0'), -1);

  assert.equal(
    isNewerReleaseAvailable({
      installedVersion: '2.0.0',
      installedBuild: 3,
      latestVersion: '2.1.0',
      latestBuild: 3,
    }),
    true
  );
  assert.equal(
    isNewerReleaseAvailable({
      installedVersion: '2.0.0',
      installedBuild: 3,
      latestVersion: '2.0.0',
      latestBuild: 4,
    }),
    true
  );
  assert.equal(
    isNewerReleaseAvailable({
      installedVersion: '2.0.0',
      installedBuild: 4,
      latestVersion: '2.0.0',
      latestBuild: 4,
    }),
    false
  );

  const extracted = extractVersionFromRelease('v2.3.1', 'Release 2.3.1', 'versionCode `15`');
  assert.equal(extracted.version, '2.3.1');
  assert.equal(extracted.build, 15);
});

test('dismissUpdateForVersion only suppresses matching version+build banner', () => {
  const base = {
    ...createInitialUpdateState('1.0.0', 3),
    status: 'update_available' as const,
    hasUpdate: true,
    latestVersion: '1.1.0',
    latestBuild: 4,
  };
  assert.equal(isUpdateDismissed(base), false);

  const dismissed = dismissUpdateForVersion(base);
  assert.equal(isUpdateDismissed(dismissed), true);

  // Newer build of same or higher version shows banner again
  assert.equal(
    isUpdateDismissed({ ...dismissed, latestBuild: 5 }),
    false
  );
  assert.equal(
    isUpdateDismissed({ ...dismissed, latestVersion: '1.2.0', latestBuild: 6 }),
    false
  );
});
