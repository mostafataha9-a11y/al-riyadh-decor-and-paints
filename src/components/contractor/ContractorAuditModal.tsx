import React from 'react';
import { Sparkles, X, CheckCircle2 } from 'lucide-react';

interface ContractorAuditModalProps {
  isOpen: boolean;
  isAuditing: boolean;
  auditError: string | null;
  auditResult: any;
  onClose: () => void;
  onApplyCorrections: () => void;
}

export const ContractorAuditModal: React.FC<ContractorAuditModalProps> = ({
  isOpen,
  isAuditing,
  auditError,
  auditResult,
  onClose,
  onApplyCorrections,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100000] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#F8F2E9] rounded-3xl p-6 sm:p-8 max-w-2xl w-full text-zinc-900 border border-[#D8CBB8] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#D8CBB8] pb-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-amber-600" />
            <h3 className="text-base sm:text-lg font-black text-zinc-900">
              فحص وتدقيق الحسابات بالذكاء الاصطناعي
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-stone-500 hover:text-zinc-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isAuditing ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full border-4 border-amber-400/30 border-t-zinc-900 animate-spin mx-auto" />
            <p className="text-sm font-bold text-zinc-900">
              جارِ فحص ومطابقة جميع الدفعات والمصنعيات وصافي الأرباح...
            </p>
          </div>
        ) : auditError ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-center text-xs font-bold">
            {auditError}
          </div>
        ) : auditResult ? (
          <div className="space-y-4">
            {auditResult.corrections && auditResult.corrections.length > 0 ? (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-2">
                <span className="font-bold block">⚠️ تم رصد بعض الفروقات وتم تصحيحها:</span>
                <ul className="list-disc list-inside space-y-1">
                  {auditResult.corrections.map((c: any, i: number) => (
                    <li key={i}>
                      مشروع «{c.projectName}»: {c.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>جميع العمليات الحسابية والجمعيات متطابقة وصحيحة 100%!</span>
              </div>
            )}

            {auditResult.aiAuditReport && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-stone-700">تقرير الذكاء الاصطناعي وتوصيات الأرباح:</h4>
                <div className="p-4 rounded-xl bg-[#EADFD0] border border-[#D8CBB8] text-xs text-zinc-800 leading-relaxed whitespace-pre-line max-h-56 overflow-y-auto">
                  {auditResult.aiAuditReport}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D8CBB8]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-stone-600 hover:text-zinc-900 cursor-pointer"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={onApplyCorrections}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs shadow-md cursor-pointer"
              >
                اعتماد وتطبيق الحسابات المصححة في الجداول
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
