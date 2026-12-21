import { Copy, ExternalLink, Printer, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { AppLanguage } from '../../types';

export const PRIVACY_POLICY_EFFECTIVE_DATE = '21 December 2026';

export const PRIVACY_POLICY_SECTIONS: { title: string; paragraphs?: string[]; bullets?: string[]; footer?: string }[] = [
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
      'Developer: BatchFee App Development Team',
      'Email: [Insert Official Support Email]',
    ],
    footer:
      'Your Privacy Matters. BatchFee is committed to providing a reliable, secure, and privacy-conscious coaching management experience.',
  },
];

interface PrivacyPolicyModalProps {
  open: boolean;
  language?: AppLanguage;
  onClose: () => void;
}

export function PrivacyPolicyModal({ open, language = 'bn', onClose }: PrivacyPolicyModalProps) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const isEn = language === 'en';

  const plainText = [
    'Privacy Policy — BatchFee (Coaching & Batch Management)',
    `Effective Date: ${PRIVACY_POLICY_EFFECTIVE_DATE}`,
    '',
    ...PRIVACY_POLICY_SECTIONS.flatMap((sec) => [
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
                {isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি (Privacy Policy)'}
              </h2>
              <p className="text-[11px] text-[#687E76] truncate">
                BatchFee — Coaching & Batch Management · Effective Date: {PRIVACY_POLICY_EFFECTIVE_DATE}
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
          {PRIVACY_POLICY_SECTIONS.map((sec) => (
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
              {copied ? (isEn ? 'Copied' : 'কপি হয়েছে') : isEn ? 'Copy' : 'কপি'}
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
              href="./privacy-policy.html"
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
