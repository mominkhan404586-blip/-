import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CORE_COPY,
  getCopy,
  t,
  translateBnTextToEn,
  translateEnTextToBn,
} from './i18n';
import { createEmptyAppData } from '../data/coachingData';
import {
  parseAndValidateBackup,
  serializeBackup,
} from './coachingLogic';

test('bidirectional i18n translates audited BN->EN labels without altering user names', () => {
  assert.equal(translateBnTextToEn('শিক্ষক প্রোফাইল (Teacher Profile)'), 'Teacher Profile');
  assert.equal(translateBnTextToEn('অ্যাপ নিরাপত্তা (App Security)'), 'App Security');
  assert.equal(translateBnTextToEn('ক্লাস, ব্যাচ ও হাজিরা'), 'Classes, Batches & Attendance');
  assert.equal(translateBnTextToEn('মাসিক বেতন লেজার'), 'Monthly Tuition Ledger');
  assert.equal(translateBnTextToEn('পেমেন্ট বাতিল (Void)'), 'Void Payment');
  assert.equal(translateBnTextToEn('অডিট হিস্ট্রি ও সংশোধন লগ'), 'Audit History & Correction Log');
  // Proper Bengali user name must NOT be altered
  assert.equal(translateBnTextToEn('সফল একাডেমি'), 'সফল একাডেমি');
  assert.equal(translateBnTextToEn('রাফি আহমেদ'), 'রাফি আহমেদ');
});

test('bidirectional i18n translates stray English UI labels into pure Bengali', () => {
  assert.equal(translateEnTextToBn('Edit Profile'), 'প্রোফাইল সম্পাদনা');
  assert.equal(translateEnTextToBn('Light Mode'), 'লাইট মোড');
  assert.equal(translateEnTextToBn('Dark Mode'), 'ডার্ক মোড');
  assert.equal(translateEnTextToBn('System Default'), 'সিস্টেম ডিফল্ট');
  assert.equal(
    translateEnTextToBn('শিক্ষক প্রোফাইল (Teacher Profile)'),
    'শিক্ষক প্রোফাইল'
  );
  assert.equal(
    translateEnTextToBn('নতুন মাস শুরু (Billing Rollover)'),
    'নতুন মাস শুরু'
  );
  // Proper English names must stay intact
  assert.equal(translateEnTextToBn('Mominul Islam Momin'), 'Mominul Islam Momin');
  assert.equal(translateEnTextToBn('BatchFee'), 'BatchFee');
});

test('CORE_COPY has matching keys for BN and EN and t() returns proper values', () => {
  const bnKeys = Object.keys(CORE_COPY.bn).sort();
  const enKeys = Object.keys(CORE_COPY.en).sort();
  assert.deepEqual(bnKeys, enKeys);
  assert.equal(t('themeLight', 'bn'), 'লাইট মোড');
  assert.equal(t('themeLight', 'en'), 'Light Mode');
  assert.equal(getCopy('bn').languageLabel, 'অ্যাপের ভাষা');
  assert.equal(getCopy('en').languageLabel, 'App Language');
});

test('backup serialize/restore preserves logoDataUrl, logoShape, logoTransform, and developerPhotoDataUrl', () => {
  const data = createEmptyAppData();
  data.settings.logoDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
  data.settings.logoShape = 'circle';
  data.settings.logoTransform = { x: 12, y: -8, scale: 1.4 };
  data.settings.developerPhotoDataUrl = 'data:image/png;base64,DEVPHOTO=';

  const json = serializeBackup(data);
  const res = parseAndValidateBackup(json);
  assert.equal(res.valid, true);
  assert.equal(res.data?.settings.logoDataUrl, 'data:image/png;base64,iVBORw0KGgo=');
  assert.equal(res.data?.settings.logoShape, 'circle');
  assert.deepEqual(res.data?.settings.logoTransform, { x: 12, y: -8, scale: 1.4 });
  assert.equal(res.data?.settings.developerPhotoDataUrl, 'data:image/png;base64,DEVPHOTO=');
});
