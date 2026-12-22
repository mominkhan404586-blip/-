# BatchFee — গুগল প্লে স্টোর আপলোড গাইড (Play Store Ready Checklist)

এই প্রজেক্টে গুগল প্লে স্টোরের জন্য প্রয়োজনীয় ৪টি প্রযুক্তিগত প্রস্তুতি সম্পন্ন করা হয়েছে:
1. **Android 16 (API Level 36)** টার্গেট (`android/variables.gradle`)
2. **`REQUEST_INSTALL_PACKAGES` পারমিশন ও ইন-অ্যাপ APK আপডেটার বন্ধ** (`android/app/src/playstore/AndroidManifest.xml` + `VITE_DISTRIBUTION=play_store`)
3. **সাইন করা `.aab` (Android App Bundle) বিল্ড ওয়ার্কফ্লো** (`.github/workflows/build-play-store-aab.yml`)
4. **Release Keystore ও Play Store Listing গাইড** (এই ফাইলটি)

> **মনে রাখবেন:** আপনার সাধারণ ডাইরেক্ট APK বিল্ড (`.github/workflows/build-android-apk.yml`) আগের মতোই চালু থাকবে।

---

## ধাপ ১: স্থায়ী Release Keystore (.jks) তৈরি ও নিরাপদ ব্যাকআপ

গুগল প্লে স্টোরে **Debug Key** দিয়ে তৈরি ফাইল আপলোড করা যায় না। একটি স্থায়ী Upload Key (`.jks`) তৈরি করুন এবং **পাসওয়ার্ডসহ Google Drive/PC-তে ব্যাকআপ** রাখুন। (কখনোই `.jks` ফাইল GitHub-এ আপলোড করবেন না।)

### Windows / Mac / Linux-এ JDK ইনস্টল থাকলে টার্মিনালে চালান:
```bash
keytool -genkeypair -v \
  -keystore batchfee-upload.jks \
  -alias batchfee \
  -keyalg RSA -keysize 2048 -validity 10000
```

এরপর ফাইলটিকে **Base64** টেক্সটে রূপান্তর করুন:
- **Linux / Mac:**
  ```bash
  base64 -w 0 batchfee-upload.jks > keystore_b64.txt   # Mac-এ -w 0 ছাড়া চালান
  ```
- **Windows PowerShell:**
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("batchfee-upload.jks")) | Set-Content keystore_b64.txt
  ```

---

## ধাপ ২: GitHub Secrets-এ ৪টি তথ্য বসান

আপনার GitHub রিপোজিটরি → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | কী বসাবেন |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `keystore_b64.txt` ফাইলের সম্পূর্ণ লেখা |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore তৈরির সময় দেওয়া পাসওয়ার্ড |
| `ANDROID_KEY_ALIAS` | `batchfee` |
| `ANDROID_KEY_PASSWORD` | Key alias পাসওয়ার্ড (সাধারণত একই পাসওয়ার্ড) |

*(কাজ শেষে `keystore_b64.txt` ফাইলটি কম্পিউটার থেকে মুছে ফেলুন, কিন্তু মূল `batchfee-upload.jks` ও পাসওয়ার্ড নিরাপদে রেখে দিন।)*

---

## ধাপ ৩: সাইন করা `.aab` ফাইল তৈরি ও ডাউনলোড

1. কোডটি GitHub-এ পুশ করুন।
2. GitHub → **Actions** ট্যাবে যান।
3. বাম পাশ থেকে **`Build BatchFee Google Play AAB`** সিলেক্ট করুন।
4. **Run workflow** বাটনে ক্লিক করুন (চাইলে `version_name` যেমন `1.0.0` দিন)।
5. বিল্ড সফল হলে নিচের **Artifacts** থেকে **`BatchFee-v...-PlayStore-AAB`** ডাউনলোড করে জিপ খুলুন — ভেতরে থাকা **`.aab`** ফাইলটি সরাসরি Play Console-এ আপলোড করবেন।

*(এই ওয়ার্কফ্লো স্বয়ংক্রিয়ভাবে যাচাই করে যে API 36 চালু আছে এবং `REQUEST_INSTALL_PACKAGES` সম্পূর্ণ সরানো হয়েছে।)*

---

## ধাপ ৪: Play Store Listing-এ পেস্ট করার তৈরি লেখা

- **App Name (৩০ অক্ষর):** `BatchFee - Coaching & Fee App`
- **Short Description (বাংলা, ৮০ অক্ষরের মধ্যে):**
  `কোচিং ও ব্যাচের শিক্ষার্থী, টিউশন ফি, হাজিরা ও হিসাব রাখুন সহজেই অফলাইনে।`
- **Short Description (English, ≤80 chars):**
  `Offline coaching, student, tuition fee, attendance & accounts manager.`
- **Full Description (বাংলা):**
  ```text
  BatchFee একটি সহজ, দ্রুত এবং সম্পূর্ণ অফলাইন-ফার্স্ট কোচিং ও টিউশন ফি ব্যবস্থাপনা অ্যাপ।

  মূল সুবিধাসমূহ:
  • শিক্ষার্থী ও ব্যাচ ম্যানেজমেন্ট এবং আজকের ব্যাচ শিডিউল
  • মাসিক বেতন, অন্যান্য ফি, বকেয়া তালিকা ও ডিজিটাল রসিদ
  • দৈনিক হাজিরা, অতিরিক্ত আয়/খরচ ও শিক্ষক বেতন হিসাব
  • এক ট্যাপে আয় লুকানোর সুবিধা (Hide Balance) ও মাসিক আদায়ের শতাংশ
  • বাংলা ও ইংরেজি ভাষা এবং লাইট, ডার্ক ও সিস্টেম থিম
  • এনক্রিপ্টেড লোকাল ব্যাকআপ ও ঐচ্ছিক Google Drive (appDataFolder) ক্লাউড ব্যাকআপ
  • বন্ধুদের সাথে সহজে শেয়ার করার সুবিধা

  আপনার সব তথ্য আপনার ফোনেই সুরক্ষিত থাকে — আমাদের কোনো আলাদা সার্ভার বা ডেটাবেজ নেই।
  ```
- **Data Safety উত্তর (Play Console):**
  - কোনো ডেটা কি আপনার সার্ভারে সংগ্রহ করা হয়? **না (No — app stores coaching data locally on device)**।
  - Google Sign-In / Google Drive backup: **ঐচ্ছিক (Optional)**; ব্যাকআপ সরাসরি ব্যবহারকারীর নিজের **Google Drive `appDataFolder`**-এ জমা থাকে, ডেভেলপার তা দেখতে পারে না।
  - Data Deletion: ব্যবহারকারী অ্যাপের ভেতর থেকেই লোকাল ডেটা ও Google Drive ব্যাকআপ মুছে ফেলতে পারেন।

---

## ধাপ ৫: গুরুত্বপূর্ণ শেষ চেকলিস্ট (প্রথম আপলোডের পর)

1. **Google Drive Backup সচল রাখতে (অত্যন্ত জরুরি):**
   - Play Console → **App Integrity → App Signing** থেকে **App Signing Key-এর SHA-1** কপি করুন।
   - Firebase / Google Cloud Console (`gen-lang-client-0667934919`)-এ গিয়ে ওই SHA-1 যুক্ত করুন এবং OAuth Consent Screen **Publish App (Production)** অবস্থায় রাখুন।
2. **প্রয়োজনীয় গ্রাফিক্স:**
   - App Icon: `512×512 PNG`
   - Feature Graphic: `1024×500 PNG`
   - ৪–৬টি মোবাইল স্ক্রিনশট
3. **Closed Testing (ব্যক্তিগত অ্যাকাউন্টের জন্য বাধ্যতামূলক):**
   - কমপক্ষে **১২ জন টেস্টার** (নিরাপত্তার জন্য ১৪–১৫ জন) দিয়ে টানা **১৪ দিন** অ্যাপ ইনস্টল রাখুন, এরপর **Apply for Production** করুন।
4. **Privacy Policy URL:**
   - লাইভ পাবলিক URL-এ হোস্ট করা `privacy-policy.html`-এর লিংক Play Console-এ যুক্ত করুন।
