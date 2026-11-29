import React, { useState } from 'react';
import { Database, Download, Upload, RotateCcw } from 'lucide-react';
import { SiteSettings, Article } from '../../types/blog';
import { INITIAL_SETTINGS } from '../../data/initialData';

interface DataBackupSettingsTabProps {
  formData: SiteSettings;
  setFormData: React.Dispatch<React.SetStateAction<SiteSettings>>;
  articles: Article[];
  onSaveSettings: (newSettings: SiteSettings) => void;
  onImportArticles: (articles: Article[]) => void;
  onResetData: () => void;
  setImportNotification: (val: { type: 'success' | 'error'; message: string } | null) => void;
  isAr: boolean;
}

export const DataBackupSettingsTab: React.FC<DataBackupSettingsTabProps> = ({
  formData,
  setFormData,
  articles,
  onSaveSettings,
  onImportArticles,
  onResetData,
  setImportNotification,
  isAr,
}) => {
  const [confirmResetPending, setConfirmResetPending] = useState(false);

  const handleExportData = () => {
    const dataToExport = {
      settings: formData,
      articles,
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `al-riyadh-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.settings) {
          setFormData(json.settings);
          onSaveSettings(json.settings);
        }
        if (json.articles && Array.isArray(json.articles)) {
          onImportArticles(json.articles);
        }
        setImportNotification({
          type: 'success',
          message: isAr ? 'تم استيراد البيانات والإعدادات بنجاح!' : 'Data imported successfully!',
        });
        setTimeout(() => setImportNotification(null), 4000);
      } catch (err) {
        setImportNotification({
          type: 'error',
          message: isAr ? 'ملف غير صالح، يرجى اختيار ملف JSON صحيح.' : 'Invalid backup JSON file.',
        });
        setTimeout(() => setImportNotification(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs space-y-6 animate-in fade-in duration-200">
      <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
        <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        <span>{isAr ? 'إدارة البيانات، النسخ الاحتياطي والاستعادة' : 'Data Management & Backup'}</span>
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={handleExportData}
          className="p-5 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800 hover:bg-[#DFD2BF] dark:hover:bg-zinc-700 border border-[#D8CBB8] dark:border-zinc-700 text-start space-y-2 transition-colors cursor-pointer"
        >
          <Download className="w-6 h-6 text-zinc-900 dark:text-amber-300" />
          <h4 className="font-bold text-sm text-zinc-900 dark:text-white">
            {isAr ? 'تصدير نسخة احتياطية' : 'Export Full Backup'}
          </h4>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {isAr ? 'تنزيل جميع المقالات والإعدادات كملف JSON محفوظ.' : 'Download articles and settings.'}
          </p>
        </button>

        <label className="p-5 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800 hover:bg-[#DFD2BF] dark:hover:bg-zinc-700 border border-[#D8CBB8] dark:border-zinc-700 text-start space-y-2 transition-colors cursor-pointer">
          <Upload className="w-6 h-6 text-zinc-900 dark:text-amber-300" />
          <h4 className="font-bold text-sm text-zinc-900 dark:text-white">
            {isAr ? 'استيراد نسخة سابقة' : 'Restore from Backup'}
          </h4>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {isAr ? 'رفع ملف JSON تم تصديره مسبقاً.' : 'Upload JSON backup file.'}
          </p>
          <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
        </label>

        <div className="p-5 rounded-2xl bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 text-start space-y-2">
          <RotateCcw className="w-6 h-6 text-red-600" />
          <h4 className="font-bold text-sm text-red-900 dark:text-red-200">
            {isAr ? 'إعادة التعيين الافتراضي' : 'Reset to Defaults'}
          </h4>
          <p className="text-xs text-red-700/80 dark:text-red-300/80">
            {isAr ? 'استعادة المقالات النموذجية الأصلية لموقع الرياض للتشطيب والدهانات.' : 'Restore seed sample articles.'}
          </p>
          {!confirmResetPending ? (
            <button
              type="button"
              onClick={() => setConfirmResetPending(true)}
              className="mt-2 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {isAr ? 'إعادة ضبط البيانات' : 'Reset Data'}
            </button>
          ) : (
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetData();
                  setFormData(INITIAL_SETTINGS);
                  setConfirmResetPending(false);
                }}
                className="px-3 py-1.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {isAr ? 'تأكيد إعادة الضبط' : 'Confirm Reset'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetPending(false)}
                className="px-3 py-1.5 rounded-xl bg-[#DFD2BF] dark:bg-zinc-800 text-zinc-800 dark:text-stone-300 text-xs font-bold transition-colors cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
