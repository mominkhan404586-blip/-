import { Copy, ExternalLink, Printer, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { AppLanguage } from '../../types';

export const PRIVACY_POLICY_EFFECTIVE_DATE_EN = '21 December 2026';
export const PRIVACY_POLICY_EFFECTIVE_DATE_BN = '২১ ডিসেম্বর ২০২৬';

export interface PolicySection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  footer?: string;
}

export const PRIVACY_POLICY_SECTIONS_EN: PolicySection[] = [
  {
    title: '1. Introduction',
    paragraphs: [
      'BatchFee (Coaching & Batch Management) is designed to help teachers and coaching administrators manage students, batches, tuition fees, payments, expenses, and related educational activities efficiently.',
      'We respect your privacy and are committed to protecting the personal information stored and managed through our application. This Privacy Policy explains what information may be accessed, how it is stored, and how it is protected.',
    ],
  },
  {
    title: '2. Information We Collect',
    paragraphs: ['BatchFee may allow users to enter and manage the following information:'],
    bullets: [
      'Student Information: Student name, class and batch information, mobile phone number, address and relevant identification details, and admission date.',
      'Financial Information: Monthly tuition fee records, payment amounts, payment dates, exact payment time and transaction records, outstanding and paid fees, other charges (including examination and additional fees), income, expenses, and financial summaries.',
      'Teacher and Institution Information: Teacher name and profile information, subjects and classes taught, coaching or institution name, batch schedules, and related management information.',
    ],
    footer:
      'Users are responsible for ensuring that they have appropriate permission to enter and manage other individuals’ information.',
  },
  {
    title: '3. Offline Data Storage',
    paragraphs: ['BatchFee is built with an offline-first architecture:'],
    bullets: [
      'All ordinary application activities can be performed without an internet connection.',
      'Information entered by users is stored locally on their devices (no cloud or Firebase database is currently connected).',
      'Student records, payment history, batch information, and financial records remain on the device for application functionality.',
      'Internet access is only used when you explicitly check for app updates or open external links.',
    ],
    footer:
      'If cloud backup, synchronization, or other online services are introduced in a future version, relevant information may be transmitted only to the associated service enabled by you.',
  },
  {
    title: '4. How We Use Information',
    paragraphs: ['Information entered into BatchFee is used exclusively to support application functionality, including:'],
    bullets: [
      'Managing students and batches.',
      'Recording tuition fee payments and maintaining exact payment dates, weekdays, and timestamps.',
      'Tracking outstanding fees and credit balances.',
      'Managing teacher and coaching institution information.',
      'Preparing daily, weekly, monthly, and yearly financial reports.',
      'Generating payment receipts and due-fee summaries.',
      'Improving the reliability and functionality of the application.',
    ],
  },
  {
    title: '5. Data Sharing and Disclosure',
    paragraphs: [
      'BatchFee does not sell, rent, or trade users’ personal information to third parties. Personal information is not shared with third parties for advertising or marketing purposes.',
      'Information may be disclosed only when:',
    ],
    bullets: [
      'Required by applicable law.',
      'Necessary to protect legal rights or prevent misuse.',
      'Explicitly exported, shared, or enabled by the user (for example, sharing a receipt, SMS reminder, or JSON/CSV backup).',
    ],
  },
  {
    title: '6. SMS, Phone and Device Permissions',
    paragraphs: ['Certain optional features may interact with device functionality:'],
    bullets: [
      'SMS: To help users open their device messaging app with a pre-filled fee reminder (the app does not read your SMS inbox or send messages automatically).',
      'Phone: To help users place calls to students or guardians using the device dialer.',
      'Notifications / Reminders: To display in-app due reminders and update availability indicators.',
      'Storage / File Download: Where necessary to save or restore exported JSON backups, CSV reports, or text receipts.',
    ],
    footer: 'These capabilities are used only when triggered by the user and never for unrelated purposes.',
  },
  {
    title: '7. Data Security',
    paragraphs: ['We take reasonable technical measures to protect information stored within the application:'],
    bullets: [
      'Local device-only data storage.',
      'Optional App Lock (PIN, Password, Pattern, or device Biometric) and separate Transaction PIN stored using salted SHA-256 hashes—never plaintext.',
      'Automatic pre-migration safety backup snapshots before schema updates.',
      'Immutable payment creation timestamps and permanent audit logs for edits, refunds, and voids.',
      'Manual JSON backup and restore tools controlled by the user.',
    ],
    footer:
      'However, no digital storage system can guarantee absolute security. Users should maintain regular backups of important records.',
  },
  {
    title: '8. Data Retention and Deletion',
    paragraphs: [
      'Information stored locally remains on the device until the user deletes it, resets the app, or uninstalls the application, subject to device storage and backup settings.',
      'Users may manage, archive, void, export, or clear records through the available application features. If cloud synchronization is enabled in a future version, associated cloud records may need to be deleted separately.',
    ],
  },
  {
    title: '9. Children’s Privacy',
    paragraphs: [
      'BatchFee is an administrative tool for teachers and coaching administrators. It is not designed as a direct social networking or communication platform for children.',
      'Teachers and administrators must obtain appropriate consent from parents or guardians where required before entering children’s personal information.',
    ],
  },
  {
    title: '10. Third-Party Services',
    paragraphs: [
      'BatchFee may use limited third-party services for specific technical purposes such as application distribution and read-only update version checks (for example, GitHub Releases API to detect newer APK releases). If cloud storage or crash reporting is added in a future version, this policy will be updated accordingly.',
      'Such third-party services process information according to their respective privacy policies.',
    ],
  },
  {
    title: '11. Changes to This Privacy Policy',
    paragraphs: [
      'We may update this Privacy Policy when application features, security practices, or applicable requirements change. Any updated version will be published within the application and through the official distribution channel.',
    ],
  },
  {
    title: '12. Contact Information',
    paragraphs: [
      'If you have questions, concerns, or requests regarding this Privacy Policy or the handling of your information, please contact us:',
    ],
    bullets: [
      'Application Name: BatchFee — Smart Fee Management',
      'Developer: Mominul Islam Momin (Independent App Developer)',
      'Phone: 01331712797',
      'Email: mominkhan404586@gmail.com',
      'Facebook: https://www.facebook.com/share/1APmGNZ7jr/',
    ],
    footer:
      'Your Privacy Matters. BatchFee is committed to providing a reliable, secure, and privacy-conscious coaching management experience.',
  },
];

export const PRIVACY_POLICY_SECTIONS_BN: PolicySection[] = [
  {
    title: '১. পরিচিতি',
    paragraphs: [
      'BatchFee (কোচিং ও ব্যাচ ম্যানেজমেন্ট) শিক্ষক ও কোচিং পরিচালকদের শিক্ষার্থী, ব্যাচ, টিউশন ফি, পেমেন্ট, খরচ এবং সংশ্লিষ্ট শিক্ষা কার্যক্রম দক্ষতার সাথে পরিচালনার জন্য তৈরি করা হয়েছে।',
      'আমরা আপনার গোপনীয়তাকে সম্মান করি এবং অ্যাপের মাধ্যমে সংরক্ষিত ও পরিচালিত ব্যক্তিগত তথ্য সুরক্ষিত রাখতে প্রতিশ্রুতিবদ্ধ। এই গোপনীয়তা নীতিতে কোন তথ্য ব্যবহৃত হতে পারে, তা কীভাবে সংরক্ষিত হয় এবং কীভাবে সুরক্ষিত রাখা হয় তা ব্যাখ্যা করা হয়েছে।',
    ],
  },
  {
    title: '২. আমরা যে তথ্য সংগ্রহ করি',
    paragraphs: ['BatchFee ব্যবহারকারীদের নিচের তথ্যগুলো এন্ট্রি ও পরিচালনা করার সুবিধা দেয়:'],
    bullets: [
      'শিক্ষার্থীর তথ্য: শিক্ষার্থীর নাম, শ্রেণি ও ব্যাচের তথ্য, মোবাইল নম্বর, ঠিকানা, প্রাসঙ্গিক পরিচয় তথ্য এবং ভর্তির তারিখ।',
      'আর্থিক তথ্য: মাসিক টিউশন ফি রেকর্ড, পেমেন্টের পরিমাণ, তারিখ, পেমেন্টের সঠিক সময় ও লেনদেন রেকর্ড, বকেয়া ও পরিশোধিত ফি, অন্যান্য চার্জ (পরীক্ষা ও অতিরিক্ত ফি সহ), আয়, ব্যয় এবং আর্থিক সারাংশ।',
      'শিক্ষক ও প্রতিষ্ঠানের তথ্য: শিক্ষকের নাম ও প্রোফাইল তথ্য, পড়ানোর বিষয় ও শ্রেণি, কোচিং বা প্রতিষ্ঠানের নাম, ব্যাচের সময়সূচি এবং সংশ্লিষ্ট ব্যবস্থাপনার তথ্য।',
    ],
    footer:
      'অন্য ব্যক্তির তথ্য এন্ট্রি ও পরিচালনা করার ক্ষেত্রে যথাযথ অনুমতি নেওয়ার দায়িত্ব ব্যবহারকারীর।',
  },
  {
    title: '৩. অফলাইন ডেটা সংরক্ষণ',
    paragraphs: ['BatchFee সম্পূর্ণ অফলাইন-ফার্স্ট কাঠামোতে নির্মিত:'],
    bullets: [
      'অ্যাপের সব সাধারণ কার্যক্রম ইন্টারনেট সংযোগ ছাড়াই ব্যবহার করা যায়।',
      'ব্যবহারকারীর এন্ট্রি করা তথ্য শুধু তার নিজের ডিভাইসেই সংরক্ষিত থাকে (বর্তমানে কোনো ক্লাউড বা ফায়ারবেস ডাটাবেজ সংযুক্ত নয়)।',
      'শিক্ষার্থীর রেকর্ড, পেমেন্ট ইতিহাস, ব্যাচের তথ্য এবং আর্থিক হিসাব অ্যাপের কার্যকারিতার জন্য ডিভাইসেই থাকে।',
      'ইন্টারনেট কেবল তখনই ব্যবহৃত হয় যখন আপনি নিজে অ্যাপ আপডেট যাচাই করেন অথবা বাহ্যিক লিঙ্ক খোলেন।',
    ],
    footer:
      'ভবিষ্যতের কোনো সংস্করণে ক্লাউড ব্যাকআপ, সিঙ্ক্রোনাইজেশন বা অনলাইন সেবা যুক্ত হলে প্রাসঙ্গিক তথ্য কেবল আপনার চালু করা সংশ্লিষ্ট সেবাতেই পাঠানো হবে।',
  },
  {
    title: '৪. তথ্য ব্যবহারের উদ্দেশ্য',
    paragraphs: ['BatchFee-তে এন্ট্রি করা তথ্য কেবল অ্যাপের কার্যক্রম পরিচালনার জন্যই ব্যবহৃত হয়, যার মধ্যে রয়েছে:'],
    bullets: [
      'শিক্ষার্থী ও ব্যাচ পরিচালনা করা।',
      'টিউশন ফি পেমেন্ট রেকর্ড করা এবং সঠিক তারিখ, বার ও সময় সংরক্ষণ করা।',
      'বকেয়া ফি ও অগ্রিম ক্রেডিট ব্যালেন্স হিসাব রাখা।',
      'শিক্ষক ও কোচিং প্রতিষ্ঠানের তথ্য পরিচালনা করা।',
      'দৈনিক, সাপ্তাহিক, মাসিক ও বাৎসরিক আর্থিক রিপোর্ট তৈরি করা।',
      'পেমেন্ট রশিদ ও বকেয়া সারাংশ তৈরি করা।',
      'অ্যাপের নির্ভরযোগ্যতা ও কার্যকারিতা উন্নত করা।',
    ],
  },
  {
    title: '৫. তথ্য শেয়ারিং ও প্রকাশ',
    paragraphs: [
      'BatchFee ব্যবহারকারীর ব্যক্তিগত তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি, ভাড়া বা লেনদেন করে না। বিজ্ঞাপন বা মার্কেটিংয়ের উদ্দেশ্যেও কারো সাথে তথ্য শেয়ার করা হয় না।',
      'তথ্য কেবল নিচের ক্ষেত্রেই প্রকাশ হতে পারে:',
    ],
    bullets: [
      'প্রযোজ্য আইন অনুযায়ী বাধ্যতামূলক হলে।',
      'আইনি অধিকার রক্ষা বা অপব্যবহার প্রতিরোধে প্রয়োজন হলে।',
      'ব্যবহারকারী নিজে রপ্তানি, শেয়ার বা সক্রিয় করলে (যেমন: রশিদ, SMS রিমাইন্ডার বা JSON/CSV ব্যাকআপ শেয়ার)।',
    ],
  },
  {
    title: '৬. SMS, ফোন ও ডিভাইস অনুমতি',
    paragraphs: ['কিছু ঐচ্ছিক ফিচার ডিভাইসের নির্দিষ্ট সুবিধার সাথে কাজ করতে পারে:'],
    bullets: [
      'SMS: আগে থেকে লেখা ফি রিমাইন্ডারসহ ডিভাইসের মেসেজিং অ্যাপ খুলতে সাহায্য করে (অ্যাপটি আপনার SMS ইনবক্স পড়ে না বা নিজে থেকে মেসেজ পাঠায় না)।',
      'ফোন: ডিভাইসের ডায়ালার ব্যবহার করে শিক্ষার্থী বা অভিভাবককে কল করতে সাহায্য করে।',
      'নোটিফিকেশন / রিমাইন্ডার: অ্যাপের ভেতরে বকেয়া রিমাইন্ডার ও আপডেটের তথ্য দেখাতে ব্যবহৃত হয়।',
      'স্টোরেজ / ফাইল ডাউনলোড: JSON ব্যাকআপ, CSV রিপোর্ট বা টেক্সট রশিদ সংরক্ষণ ও রিস্টোর করতে ব্যবহৃত হয়।',
    ],
    footer: 'এই সুবিধাগুলো কেবল ব্যবহারকারীর নির্দেশেই কাজ করে এবং অন্য কোনো উদ্দেশ্যে ব্যবহৃত হয় না।',
  },
  {
    title: '৭. তথ্য নিরাপত্তা',
    paragraphs: ['অ্যাপে সংরক্ষিত তথ্য সুরক্ষিত রাখতে আমরা প্রয়োজনীয় প্রযুক্তিগত ব্যবস্থা গ্রহণ করি:'],
    bullets: [
      'কেবল ডিভাইসেই স্থানীয়ভাবে তথ্য সংরক্ষণ।',
      'ঐচ্ছিক অ্যাপ লক (PIN, পাসওয়ার্ড, প্যাটার্ন বা বায়োমেট্রিক) এবং আলাদা ট্রানজেকশন PIN সল্টেড SHA-256 হ্যাশ হিসেবে সংরক্ষিত থাকে—কখনোই সাধারণ লেখায় নয়।',
      'স্কিমা আপডেটের আগে স্বয়ংক্রিয় নিরাপত্তা ব্যাকআপ স্ন্যাপশট।',
      'পেমেন্ট এন্ট্রির অপরিবর্তনীয় সময়সূচি এবং সংশোধন, রিফান্ড ও বাতিলের স্থায়ী অডিট লগ।',
      'ব্যবহারকারী-নিয়ন্ত্রিত ম্যানুয়াল JSON ব্যাকআপ ও রিস্টোর সুবিধা।',
    ],
    footer:
      'তবে কোনো ডিজিটাল স্টোরেজ ব্যবস্থাই শতভাগ নিরাপত্তার নিশ্চয়তা দিতে পারে না। গুরুত্বপূর্ণ রেকর্ডের নিয়মিত ব্যাকআপ রাখার অনুরোধ করা হচ্ছে।',
  },
  {
    title: '৮. তথ্য সংরক্ষণ ও মুছে ফেলা',
    paragraphs: [
      'ডিভাইসে সংরক্ষিত তথ্য ব্যবহারকারী মুছে না ফেলা, অ্যাপ রিসেট না করা বা আনইনস্টল না করা পর্যন্ত ডিভাইসেই থাকে (ডিভাইসের স্টোরেজ ও ব্যাকআপ সেটিংসের ওপর নির্ভর করে)।',
      'ব্যবহারকারী অ্যাপের বিদ্যমান ফিচারের মাধ্যমে যেকোনো রেকর্ড পরিচালনা, আর্কাইভ, বাতিল, এক্সপোর্ট বা মুছে ফেলতে পারেন। ভবিষ্যতে ক্লাউড সিঙ্ক চালু হলে সংশ্লিষ্ট ক্লাউড রেকর্ড আলাদাভাবে মুছতে হতে পারে।',
    ],
  },
  {
    title: '৯. শিশুদের গোপনীয়তা',
    paragraphs: [
      'BatchFee শিক্ষক ও কোচিং পরিচালকদের জন্য একটি প্রশাসনিক টুল। এটি শিশুদের সরাসরি ব্যবহারের কোনো সোশ্যাল নেটওয়ার্কিং বা যোগাযোগ মাধ্যম হিসেবে তৈরি নয়।',
      'শিশুদের ব্যক্তিগত তথ্য এন্ট্রি করার আগে প্রযোজ্য ক্ষেত্রে অভিভাবকের যথাযথ সম্মতি নেওয়া শিক্ষক ও পরিচালকদের দায়িত্ব।',
    ],
  },
  {
    title: '১০. তৃতীয় পক্ষের সেবা',
    paragraphs: [
      'অ্যাপ বিতরণ ও রিড-অনলি আপডেট সংস্করণ যাচাইয়ের মতো নির্দিষ্ট প্রযুক্তিগত কাজের জন্য BatchFee সীমিত তৃতীয় পক্ষের সেবা (যেমন: নতুন APK যাচাইয়ের জন্য GitHub Releases API) ব্যবহার করতে পারে। ভবিষ্যতে ক্লাউড স্টোরেজ বা ক্র্যাশ রিপোর্টিং যুক্ত হলে এই নীতিমালা সেই অনুযায়ী আপডেট করা হবে।',
      'এই ধরনের তৃতীয় পক্ষের সেবাগুলো তাদের নিজ নিজ গোপনীয়তা নীতি অনুযায়ী তথ্য প্রক্রিয়া করে।',
    ],
  },
  {
    title: '১১. গোপনীয়তা নীতিতে পরিবর্তন',
    paragraphs: [
      'অ্যাপের ফিচার, নিরাপত্তা ব্যবস্থা বা প্রযোজ্য প্রয়োজনীয়তার পরিবর্তন হলে আমরা এই গোপনীয়তা নীতি আপডেট করতে পারি। যেকোনো হালনাগাদ সংস্করণ অ্যাপের ভেতরে এবং অফিসিয়াল বিতরণ মাধ্যমের মাধ্যমে প্রকাশ করা হবে।',
    ],
  },
  {
    title: '১২. যোগাযোগের তথ্য',
    paragraphs: [
      'এই গোপনীয়তা নীতি বা আপনার তথ্য পরিচালনা সম্পর্কে কোনো প্রশ্ন, উদ্বেগ বা অনুরোধ থাকলে আমাদের সাথে যোগাযোগ করুন:',
    ],
    bullets: [
      'অ্যাপের নাম: BatchFee — Smart Fee Management',
      'নির্মাতা: Mominul Islam Momin (স্বাধীন অ্যাপ ডেভেলপার)',
      'ফোন: 01331712797',
      'ইমেইল: mominkhan404586@gmail.com',
      'ফেসবুক: https://www.facebook.com/share/1APmGNZ7jr/',
    ],
    footer:
      'আপনার গোপনীয়তা আমাদের কাছে গুরুত্বপূর্ণ। BatchFee একটি নির্ভরযোগ্য, নিরাপদ এবং গোপনীয়তা-বান্ধব কোচিং ব্যবস্থাপনা অভিজ্ঞতা দিতে প্রতিশ্রুতিবদ্ধ।',
  },
];

// Keep original export alias for backwards compatibility
export const PRIVACY_POLICY_SECTIONS = PRIVACY_POLICY_SECTIONS_EN;
export const PRIVACY_POLICY_EFFECTIVE_DATE = PRIVACY_POLICY_EFFECTIVE_DATE_EN;

interface PrivacyPolicyModalProps {
  open: boolean;
  language?: AppLanguage;
  onClose: () => void;
}

export function PrivacyPolicyModal({ open, language = 'bn', onClose }: PrivacyPolicyModalProps) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const isEn = language === 'en';
  const sections = isEn ? PRIVACY_POLICY_SECTIONS_EN : PRIVACY_POLICY_SECTIONS_BN;
  const effectiveDate = isEn ? PRIVACY_POLICY_EFFECTIVE_DATE_EN : PRIVACY_POLICY_EFFECTIVE_DATE_BN;

  const plainText = [
    isEn
      ? 'Privacy Policy — BatchFee (Coaching & Batch Management)'
      : 'গোপনীয়তা নীতি — BatchFee (কোচিং ও ব্যাচ ম্যানেজমেন্ট)',
    isEn ? `Effective Date: ${effectiveDate}` : `কার্যকর তারিখ: ${effectiveDate}`,
    '',
    ...sections.flatMap((sec) => [
      sec.title,
      ...(sec.paragraphs || []),
      ...(sec.bullets || []).map((b) => `- ${b}`),
      ...(sec.footer ? [sec.footer] : []),
      '',
    ]),
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#11221B]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
      data-no-i18n="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] bg-white rounded-2xl border border-[#DCE6E1] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#EAF2EE] flex items-center justify-between gap-3 bg-[#FBFDFC] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#E3F2EC] text-[#0B533E] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 id="privacy-policy-title" className="text-base font-bold text-[#11221B] truncate">
                {isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি'}
              </h2>
              <p className="text-[11px] text-[#687E76] truncate">
                {isEn
                  ? `BatchFee — Coaching & Batch Management · Effective Date: ${effectiveDate}`
                  : `BatchFee — কোচিং ও ব্যাচ ম্যানেজমেন্ট · কার্যকর তারিখ: ${effectiveDate}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
            className="w-8 h-8 rounded-lg hover:bg-[#EAF2EE] text-[#687E76] flex items-center justify-center cursor-pointer shrink-0 no-print"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs sm:text-sm text-[#445C53] leading-relaxed">
          {sections.map((sec) => (
            <section key={sec.title} className="space-y-1.5">
              <h3 className="text-sm font-bold text-[#11221B]">{sec.title}</h3>
              {sec.paragraphs?.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
              {sec.bullets && (
                <ul className="list-disc pl-5 space-y-1">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              )}
              {sec.footer && (
                <p className="text-xs font-medium text-[#0B533E] bg-[#F4F7F5] rounded-xl px-3 py-2">
                  {sec.footer}
                </p>
              )}
            </section>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-[#EAF2EE] bg-[#FBFDFC] flex flex-wrap items-center justify-between gap-2 shrink-0 no-print">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[36px] px-3 rounded-xl bg-[#E3F2EC] hover:bg-[#D4EAE1] text-[#0B533E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? (isEn ? 'Copied' : 'কপি হয়েছে') : isEn ? 'Copy' : 'কপি'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[36px] px-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] text-[#11221B] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {isEn ? 'Print' : 'প্রিন্ট'}
            </button>
            <a
              href={`./privacy-policy.html?lang=${language}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] px-3 rounded-xl bg-[#F4F7F5] border border-[#DCE6E1] text-[#11221B] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isEn ? 'Full Page' : 'আলাদা পেজ'}
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-xl bg-[#0F6B50] hover:bg-[#0B533E] text-white text-xs font-bold cursor-pointer"
          >
            {isEn ? 'Close' : 'বন্ধ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}
