import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Download,
  History,
  Pencil,
  User,
} from 'lucide-react';
import { toBnDigits } from '../../../data/coachingData';
import type {
  AppData,
  AuditAction,
  AuditEntityType,
  PaymentRecord,
} from '../../../types';
import { formatCurrency, getTodayISO } from '../../../utils/coachingLogic';
import {
  exportAuditLogsCSV,
  findDuplicatePaymentIds,
} from '../../../utils/financeOperations';

interface AuditHistoryTabProps {
  data: AppData;
  onEditPayment: (payment: PaymentRecord) => void;
  onVoidPayment: (payment: PaymentRecord) => void;
  onNotify: (msg: string) => void;
}

const ENTITY_LABELS: Record<AuditEntityType, string> = {
  payment: 'পেমেন্ট',
  income: 'অন্যান্য আয়',
  expense: 'খরচ',
  refund: 'রিফান্ড',
  teacher_salary: 'শিক্ষক সম্মানী',
  teacher: 'শিক্ষক',
  student: 'শিক্ষার্থী',
};

const ACTION_LABELS: Record<AuditAction, string> = {
  create: 'তৈরি',
  edit: 'সংশোধন',
  void: 'বাতিল (Void)',
  restore: 'পুনরুদ্ধার',
};

export const AuditHistoryTab: React.FC<AuditHistoryTabProps> = ({
  data,
  onEditPayment,
  onVoidPayment,
  onNotify,
}) => {
  const [entityFilter, setEntityFilter] = useState<'all' | AuditEntityType>('all');
  const [actionFilter, setActionFilter] = useState<'all' | AuditAction>('all');

  const duplicateIds = useMemo(
    () => findDuplicatePaymentIds(data.payments),
    [data.payments]
  );

  const duplicatePayments = useMemo(
    () => data.payments.filter((p) => duplicateIds.has(p.id)),
    [data.payments, duplicateIds]
  );

  const logs = useMemo(() => {
    return (data.auditLogs || []).filter((log) => {
      if (entityFilter !== 'all' && log.entityType !== entityFilter) return false;
      if (actionFilter !== 'all' && log.action !== actionFilter) return false;
      return true;
    });
  }, [data.auditLogs, entityFilter, actionFilter]);

  const handleExport = () => {
    const csv = '\uFEFF' + exportAuditLogsCSV(logs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `batchfee-audit-history-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('অডিট হিস্ট্রি CSV ডাউনলোড হয়েছে।');
  };

  return (
    <div className="space-y-4">
      {/* Duplicate Entry Warning Banner */}
      {duplicatePayments.length > 0 && (
        <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#FEF3C7]/75 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#B45309]" />
            <div className="min-w-0 flex-1">
              <h4 className="text-[14px] font-bold text-[#92400E]">
                সম্ভাব্য ডুপ্লিকেট পেমেন্ট পাওয়া গেছে ({toBnDigits(duplicatePayments.length)}টি)
              </h4>
              <p className="mt-0.5 text-[12px] text-[#92400E]/90">
                একই শিক্ষার্থী, তারিখ, পরিমাণ ও ফি-এর একাধিক সক্রিয় পেমেন্ট শনাক্ত হয়েছে। অনুগ্রহ করে যাচাই করে ভুল এন্ট্রি বাতিল (Void) করুন।
              </p>
              <div className="mt-3 space-y-2">
                {duplicatePayments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col gap-2 rounded-xl border border-[#F59E0B]/30 bg-white px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="text-[12px]">
                      <span className="font-bold text-[#11221B]">{p.studentNameSnapshot}</span>
                      <span className="text-[#687E76]">
                        {' '}· {p.receiptNo} · {p.dateLabel} · {formatCurrency(p.amount)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEditPayment(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCE6E1] px-2.5 py-1 text-[11px] font-semibold text-[#0F6B50] hover:bg-[#E3F2EC]"
                      >
                        <Pencil size={12} /> সংশোধন
                      </button>
                      <button
                        type="button"
                        onClick={() => onVoidPayment(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#FEE2E2] px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FECACA]"
                      >
                        <Ban size={12} /> বাতিল (Void)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header & Filters */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#11221B]">অডিট হিস্ট্রি ও সংশোধন লগ</h3>
            <p className="text-[12px] text-[#687E76]">
              সব আর্থিক সংশোধন, বাতিল (Void) এবং নতুন এন্ট্রির পূর্বের ও পরের তথ্য সংরক্ষিত থাকে
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE6E1] bg-white px-3 py-2 text-[12px] font-semibold text-[#11221B] hover:bg-[#F4F7F5] disabled:opacity-50"
          >
            <Download size={14} /> CSV ডাউনলোড
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value as 'all' | AuditEntityType)}
            className="rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-1.5 text-[12px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
          >
            <option value="all">সব রেকর্ড ধরন</option>
            {(Object.keys(ENTITY_LABELS) as AuditEntityType[]).map((k) => (
              <option key={k} value={k}>
                {ENTITY_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'all' | AuditAction)}
            className="rounded-xl border border-[#DCE6E1] bg-[#F4F7F5] px-3 py-1.5 text-[12px] font-semibold text-[#11221B] outline-none focus:border-[#0F6B50]"
          >
            <option value="all">সব কার্যক্রম</option>
            {(Object.keys(ACTION_LABELS) as AuditAction[]).map((k) => (
              <option key={k} value={k}>
                {ACTION_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Audit Timeline */}
      <div className="rounded-2xl border border-[#DCE6E1] bg-white overflow-hidden">
        {logs.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <History size={26} className="mx-auto text-[#687E76]/60" />
            <p className="mt-2 text-[14px] font-semibold text-[#11221B]">কোনো অডিট লগ নেই</p>
            <p className="mt-1 text-[12px] text-[#687E76]">
              নতুন পেমেন্ট, আয়-ব্যয়, রিফান্ড, শিক্ষক সম্মানী বা সংশোধন করলে স্বয়ংক্রিয়ভাবে এখানে সংরক্ষিত হবে।
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#DCE6E1]">
            {logs.map((log) => (
              <div key={log.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        log.action === 'void'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : log.action === 'edit'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#E3F2EC] text-[#0F6B50]'
                      }`}
                    >
                      {ACTION_LABELS[log.action]}
                    </span>
                    <span className="rounded-md bg-[#F4F7F5] px-2 py-0.5 text-[10px] font-semibold text-[#687E76]">
                      {ENTITY_LABELS[log.entityType]}
                    </span>
                    <span className="text-[13px] font-bold text-[#11221B]">{log.summary}</span>
                  </div>
                  <span className="text-[11px] text-[#687E76]">{log.timestampLabel}</span>
                </div>

                {(log.beforeSnapshot || log.afterSnapshot) && (
                  <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                    {log.beforeSnapshot && (
                      <div className="rounded-lg border border-[#DCE6E1] bg-[#FEE2E2]/30 px-2.5 py-1.5 text-[11px]">
                        <span className="font-bold text-[#B91C1C]">পূর্বে: </span>
                        <span className="text-[#11221B]">{log.beforeSnapshot}</span>
                      </div>
                    )}
                    {log.afterSnapshot && (
                      <div className="rounded-lg border border-[#DCE6E1] bg-[#E3F2EC]/50 px-2.5 py-1.5 text-[11px]">
                        <span className="font-bold text-[#0F6B50]">পরে: </span>
                        <span className="text-[#11221B]">{log.afterSnapshot}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#687E76]">
                  <span className="inline-flex items-center gap-1">
                    <User size={11} /> {log.performedBy}
                  </span>
                  {log.reason && <span className="font-semibold text-[#B45309]">কারণ: {log.reason}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
