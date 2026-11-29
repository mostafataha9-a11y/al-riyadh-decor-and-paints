import React from 'react';
import { FileText, ShieldAlert, Award, CheckCircle, Scale, AlertCircle, Home } from 'lucide-react';
import { SiteSettings } from '../types/blog';
import { SubpageBreadcrumb } from './SubpageBreadcrumb';

interface TermsViewProps {
  settings: SiteSettings;
  onNavigateHome?: () => void;
}

export const TermsView: React.FC<TermsViewProps> = ({ settings, onNavigateHome }) => {
  const isAr = settings.language === 'ar';
  const authorName = settings.authorName || 'استاذ : سيد عوض';

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 animate-in fade-in duration-300">
      {/* Interactive Breadcrumb Navigation: Homepage > Terms of Use */}
      <SubpageBreadcrumb
        isAr={isAr}
        currentPageTitle={isAr ? 'شروط الاستخدام' : 'Terms of Use'}
        onNavigateHome={onNavigateHome || (() => window.location.hash = '')}
      />

      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EADFD0] dark:bg-zinc-800 border border-[#D8CBB8] dark:border-zinc-700 text-zinc-900 dark:text-amber-300 text-xs font-semibold">
          <Scale className="w-4 h-4" />
          <span>{isAr ? 'شروط وأحكام الاستخدام' : 'Terms of Service'}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-zinc-900 dark:text-white">
          {isAr ? 'شروط الاستخدام لموقع الرياض للتشطيب الداخلي والدهانات' : 'Al-Riyadh Decor & Paints Terms of Use'}
        </h1>
        <p className="text-stone-600 dark:text-stone-400 text-xs sm:text-sm">
          {isAr
            ? `تسري هذه الشروط على جميع الزوار والقراء | صاحب الموقع: «${authorName}»`
            : `Applicable to all visitors and users | Owner: ${authorName}`}
        </p>

        {onNavigateHome && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-amber-300" />
              <span>{isAr ? 'العودة للصفحة الرئيسية' : 'Return to Home'}</span>
            </button>
          </div>
        )}
      </div>


      {/* Main Content Body */}
      <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-4 sm:p-10 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm space-y-8 text-stone-700 dark:text-stone-300 leading-relaxed text-xs sm:text-sm break-words">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-zinc-800 dark:text-amber-400" />
            <span>{isAr ? '1. الموافقة على الشروط' : '1. Acceptance of Terms'}</span>
          </h2>
          <p>
            {isAr
              ? `بوصولك إلى موقع «الرياض للتشطيب الداخلي والدهانات» (Al-Riyadh Decor & Paints) واستخدامك لمحتواه ومقالاته، فإنك توافق تماماً على الالتزام بشروط الاستخدام الموضحة هنا. إذا كنت لا توافق على هذه الشروط، يُرجى التوقف عن استخدام المنصة.`
              : `By accessing Al-Riyadh Decor & Paints and utilizing its design articles and resources, you agree to comply with these terms of use in full.`}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-zinc-800 dark:text-amber-400" />
            <span>{isAr ? '2. حقوق الملكية الفكرية والعلامة التجارية' : '2. Intellectual Property Rights'}</span>
          </h2>
          <p>
            {isAr
              ? `جميع حقوق الملكية الفكرية للمقالات، التصاميم البصرية، الهويات، والشعارات المعروضة في موقع «الرياض» محفوظة لصاحب الموقع «${authorName}» ولإدارة المنصة. يُسمح بمشاركة روابط المقالات ونشرها عبر وسائل التواصل الاجتماعي مع ذكر المصدر الأصلي ورابط المقال، بينما يُحظر نسخ المقالات كاملة أو إعادة نشرها بدون تصريح كتابي مسبق.`
              : `All intellectual property rights pertaining to articles, visual identities, and editorial works belong to ${authorName} and Al-Riyadh Decor & Paints. Sharing article links on social media with proper attribution is welcomed, while verbatim plagiarism without consent is strictly prohibited.`}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-zinc-800 dark:text-amber-400" />
            <span>{isAr ? '3. سياسة التعليقات والمشاركات المجتمعية' : '3. Commenting & Community Conduct'}</span>
          </h2>
          <ul className="list-disc list-inside space-y-1.5 ps-2">
            <li>
              {isAr
                ? 'يجب أن تكون التعليقات بنّاءة ومحترمة وتصب في نقاش موضوع المقال والتصميم.'
                : 'Comments must remain professional, respectful, and relevant to the design topic.'}
            </li>
            <li>
              {isAr
                ? 'يُمنع نشر أي روابط تسويقية ضارة (Spam) أو محتوى مسيء أو انتهاك لحقوق الغير.'
                : 'Spam, promotional solicitations, and abusive language are strictly prohibited.'}
            </li>
            <li>
              {isAr
                ? 'تحتفظ إدارة الموقع والمشرفون بالحق الكامل في تعديل أو حذف أي تعليق يخالف هذه المعايير.'
                : 'The administration and supervisors reserve the right to moderate or delete non-compliant comments.'}
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <span>{isAr ? '4. إخلاء المسؤولية ومحتوى الذكاء الاصطناعي' : '4. AI Content & Disclaimer'}</span>
          </h2>
          <p>
            {isAr
              ? 'يتضمن الموقع مقالات وأدوات مدعومة بنماذج الذكاء الاصطناعي (Gemini). يتم بذل أقصى جهد لضمان دقة المعلومات التصميمية والتقنية، ومع ذلك يُقدَّم المحتوى لأغراض التثقيف والإلهام دون ضمانات ضمنية لنتائج مشاريع تجارية محددة.'
              : 'Content includes AI-assisted design perspectives and summaries. Materials are provided for educational and inspirational purposes.'}
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <span>{isAr ? '5. التعديلات على الشروط' : '5. Amendments to Terms'}</span>
          </h2>
          <p>
            {isAr
              ? `تحتفظ إدارة الموقع بحق تحديث أو تعديل هذه الشروط في أي وقت. ويُعتبر استمرارك في استخدام الموقع بمثابة موافقة على التعديلات المحدثة.`
              : 'Al-Riyadh Decor & Paints management reserves the right to amend these terms at any time.'}
          </p>
        </section>
      </div>

      {/* Bottom Return To Homepage Card */}
      {onNavigateHome && (
        <div className="p-6 rounded-3xl bg-[#EADFD0] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-800 text-center space-y-3">
          <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
            {isAr ? 'العودة إلى الصفحة الرئيسية لموقع الرياض للتشطيب الداخلي والدهانات' : 'Return to Home Page'}
          </h3>
          <button
            type="button"
            onClick={onNavigateHome}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-amber-300" />
            <span>{isAr ? 'العودة للصفحة الرئيسية' : 'Return to Home'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

