import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_REMINDER_INTERVAL_MS,
  shouldShowBackupReminder,
} from './backupReminder';

test('shows backup warning immediately when forceShowOnNextLogin is true', () => {
  const now = Date.parse('2026-12-21T12:00:00Z');
  const res = shouldShowBackupReminder(
    {
      forceShowOnNextLogin: true,
      lastDismissedAtISO: '2026-12-21T11:55:00Z',
    },
    '2026-12-21T11:55:00Z',
    now
  );
  assert.equal(res.shouldShow, true);
  assert.equal(res.reason, 'first_account');
});

test('shows backup warning on first login when no previous anchor exists', () => {
  const res = shouldShowBackupReminder({}, undefined, Date.parse('2026-12-21T12:00:00Z'));
  assert.equal(res.shouldShow, true);
  assert.equal(res.reason, 'first_account');
  assert.equal(res.daysSinceLastBackup, undefined);
});

test('suppresses reminder before 7 days after skip/dismiss and re-triggers at 7 full days', () => {
  const dismissedAt = Date.parse('2026-12-01T10:00:00Z');
  const state = {
    lastDismissedAtISO: new Date(dismissedAt).toISOString(),
    forceShowOnNextLogin: false,
  };

  // 6 days 23 hours later -> do not show
  const beforeSeven = shouldShowBackupReminder(
    state,
    undefined,
    dismissedAt + BACKUP_REMINDER_INTERVAL_MS - 3600_000
  );
  assert.equal(beforeSeven.shouldShow, false);
  assert.equal(beforeSeven.reason, 'none');

  // Exactly 7 days later -> show reminder
  const atSeven = shouldShowBackupReminder(
    state,
    undefined,
    dismissedAt + BACKUP_REMINDER_INTERVAL_MS
  );
  assert.equal(atSeven.shouldShow, true);
  assert.equal(atSeven.reason, 'interval_due');
});

test('manual settings backup (lastBackupAt) resets the 7-day cycle and tracks days since backup', () => {
  const oldDismiss = '2026-12-01T00:00:00Z';
  const recentBackup = '2026-12-18T00:00:00Z';
  const now = Date.parse('2026-12-21T00:00:00Z');

  const res = shouldShowBackupReminder(
    { lastDismissedAtISO: oldDismiss },
    recentBackup,
    now
  );
  assert.equal(res.shouldShow, false);
  assert.equal(res.daysSinceLastBackup, 3);

  const overdue = shouldShowBackupReminder(
    { lastDismissedAtISO: oldDismiss },
    '2026-12-10T00:00:00Z',
    now
  );
  assert.equal(overdue.shouldShow, true);
  assert.equal(overdue.reason, 'interval_due');
  assert.equal(overdue.daysSinceLastBackup, 11);
});

test('handles invalid timestamp strings safely without throwing', () => {
  const res = shouldShowBackupReminder(
    {
      lastDismissedAtISO: 'not-a-date',
      lastDownloadedAtISO: '',
    },
    'invalid',
    Date.parse('2026-12-21T00:00:00Z')
  );
  assert.equal(res.shouldShow, true);
  assert.equal(res.reason, 'first_account');
});
