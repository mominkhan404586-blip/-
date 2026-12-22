import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAppSharePayload,
  computeBackupFreshness,
  doesBatchMeetOnWeekday,
  formatMaybeHiddenCurrency,
  getWeekdayLabel,
} from './dashboardHelpers.ts';

test('formatMaybeHiddenCurrency masks amounts cleanly when hidden', () => {
  assert.equal(formatMaybeHiddenCurrency(12500, true), '৳ ••••');
  assert.equal(formatMaybeHiddenCurrency(0, true), '৳ ••••');
  assert.equal(formatMaybeHiddenCurrency(12500, false).includes('12'), true);
});

test('doesBatchMeetOnWeekday matches Bengali, English, and daily schedules', () => {
  assert.equal(
    doesBatchMeetOnWeekday({ selectedDays: ['শনি', 'সোম', 'বুধ'], schedule: '' }, 1),
    true
  );
  assert.equal(
    doesBatchMeetOnWeekday({ selectedDays: ['শনি', 'সোম', 'বুধ'], schedule: '' }, 2),
    false
  );
  assert.equal(
    doesBatchMeetOnWeekday({ selectedDays: [], schedule: 'Sun, Tue, Thu' }, 4),
    true
  );
  assert.equal(
    doesBatchMeetOnWeekday({ selectedDays: [], schedule: 'প্রতিদিন সকাল ৭টা' }, 5),
    true
  );
  assert.equal(
    doesBatchMeetOnWeekday({ selectedDays: [], schedule: 'Daily Evening' }, 0),
    true
  );
  assert.equal(getWeekdayLabel(6, 'bn'), 'শনিবার');
  assert.equal(getWeekdayLabel(6, 'en'), 'Saturday');
});

test('computeBackupFreshness categorizes never, fresh, and due states', () => {
  const now = new Date('2026-12-22T12:00:00.000Z');
  assert.equal(computeBackupFreshness(undefined, now).status, 'never');
  assert.equal(computeBackupFreshness('2026-12-22T06:00:00.000Z', now).status, 'fresh');
  assert.equal(computeBackupFreshness('2026-12-21T06:00:00.000Z', now).labelEn, 'Backed up yesterday');
  assert.equal(computeBackupFreshness('2026-12-10T06:00:00.000Z', now).status, 'due');
});

test('buildAppSharePayload produces valid WhatsApp, Facebook, Messenger, Telegram, and Email links', () => {
  const bn = buildAppSharePayload({ lang: 'bn', webUrl: 'https://example.com' });
  assert.equal(bn.whatsappUrl.startsWith('https://wa.me/?text='), true);
  assert.equal(bn.facebookUrl.startsWith('https://www.facebook.com/sharer/sharer.php?u='), true);
  assert.equal(bn.messengerUrl.startsWith('fb-messenger://share/?link='), true);
  assert.equal(bn.telegramUrl.startsWith('https://t.me/share/url?url='), true);
  assert.equal(bn.emailUrl.startsWith('mailto:?subject='), true);
  assert.equal(bn.fullText.includes('BatchFee.apk'), true);
  assert.equal(bn.fullText.includes('https://example.com'), true);
});
