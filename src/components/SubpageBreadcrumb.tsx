import React, { useState } from 'react';
import { Home, ChevronLeft, ChevronRight, Share2, Check, Newspaper, Send, ArrowRight, ArrowLeft } from 'lucide-react';

interface SubpageBreadcrumbProps {
  isAr: boolean;
  currentPageTitle: string;
  categoryTitle?: string;
  onNavigateHome: () => void;
  onNavigateArticles?: () => void;
  shareTitle?: string;
}

export const SubpageBreadcrumb: React.FC<SubpageBreadcrumbProps> = ({
  isAr,
  currentPageTitle,
  categoryTitle,
  onNavigateHome,
  onNavigateArticles,
  shareTitle,
}) => {
  const [copied, setCopied] = useState(false);
  const Chevron = isAr ? ChevronLeft : ChevronRight;

  const handleShare = async () => {
    const url = window.location.href;
    const title = shareTitle || currentPageTitle;
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: isAr ? `${title} - الرياض للتشطيب الداخلي وأعمال الدهانات` : title,
          url,
        });
        return;
      } catch (_) {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (_) {
      // In case clipboard fails
    }
  };

  return (
    <nav
      aria-label="مسار التصفح والتنقل"
      className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl p-3 sm:p-4 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs mb-6 flex flex-wrap items-center justify-between gap-3 text-xs"
    >
      {/* Breadcrumb Trail */}
      <ol className="flex items-center flex-wrap gap-1.5 text-stone-600 dark:text-zinc-400 min-w-0 max-w-full">
        <li className="inline-flex items-center">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100 hover:text-black transition-colors cursor-pointer bg-[#EADFD0] dark:bg-zinc-800 px-2.5 py-1 rounded-lg border border-[#D8CBB8] dark:border-zinc-700"
            title={isAr ? 'الانتقال المباشر إلى الصفحة الرئيسية' : 'Go directly to Home'}
          >
            <Home className="w-3.5 h-3.5" />
            <span>{isAr ? 'الصفحة الرئيسية' : 'Home'}</span>
          </button>
        </li>

        <li>
          <Chevron className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-600" />
        </li>

        {categoryTitle && onNavigateArticles && (
          <>
            <li className="inline-flex items-center">
              <button
                type="button"
                onClick={onNavigateArticles}
                className="hover:text-zinc-900 dark:hover:text-white transition-colors font-medium cursor-pointer"
              >
                {categoryTitle}
              </button>
            </li>
            <li>
              <Chevron className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-600" />
            </li>
          </>
        )}

        <li className="font-bold text-zinc-900 dark:text-white line-clamp-1 max-w-full sm:max-w-md min-w-0">
          {currentPageTitle}
        </li>
      </ol>

      {/* Quick Action Buttons: Share/Send + News + Return to Home */}
      <div className="flex items-center flex-wrap gap-2">
        {/* Quick Send/Share Button */}
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EADFD0] dark:bg-zinc-800 hover:bg-[#DFD2C0] dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-semibold transition-colors cursor-pointer border border-[#D8CBB8] dark:border-zinc-700"
          title={isAr ? 'إرسال ومشاركة رابط هذه الصفحة' : 'Share & send this page'}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                {isAr ? 'تم نسخ الرابط!' : 'Link Copied!'}
              </span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5 text-zinc-800 dark:text-zinc-200" />
              <span>{isAr ? 'إرسال ومشاركة' : 'Share'}</span>
            </>
          )}
        </button>

        {onNavigateArticles && (
          <button
            type="button"
            onClick={onNavigateArticles}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EADFD0] dark:bg-zinc-800 hover:bg-[#DFD2C0] dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-semibold transition-colors cursor-pointer border border-[#D8CBB8] dark:border-zinc-700"
          >
            <Newspaper className="w-3.5 h-3.5 text-zinc-800 dark:text-zinc-200" />
            <span>{isAr ? 'الأخبار والمقالات' : 'News & Articles'}</span>
          </button>
        )}

        {/* Back to Home Button */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:from-neutral-950 hover:via-zinc-600 hover:to-black text-white font-bold shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          <span>{isAr ? 'العودة للصفحة الرئيسية' : 'Back to Home'}</span>
        </button>
      </div>
    </nav>
  );
};

