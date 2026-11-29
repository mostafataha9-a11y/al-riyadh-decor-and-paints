import React from 'react';
import {
  Sparkles,
  Palette,
  ShieldCheck,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  Cpu,
  HeartHandshake,
  Home
} from 'lucide-react';
import { SiteSettings, PublicTab } from '../types/blog';
import { AuthorBadge } from './AuthorBadge';
import { SubpageBreadcrumb } from './SubpageBreadcrumb';

interface AboutViewProps {
  settings: SiteSettings;
  onNavigate: (tab: PublicTab) => void;
  articlesCount: number;
}

export const AboutView: React.FC<AboutViewProps> = ({
  settings,
  onNavigate,
  articlesCount,
}) => {
  const isAr = settings.language === 'ar';
  const authorName = settings.authorName || 'استاذ : سيد عوض';

  return (
    <div className="space-y-12 pb-16 animate-in fade-in duration-300">
      {/* Interactive Breadcrumb Navigation: Homepage > About Us */}
      <SubpageBreadcrumb
        isAr={isAr}
        currentPageTitle={isAr ? 'معلومات عنا' : 'About Us'}
        onNavigateHome={() => onNavigate('home')}
        onNavigateArticles={() => onNavigate('articles')}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-black via-zinc-800 to-black text-white p-5 sm:p-14 border border-zinc-700/70 shadow-2xl">
        <div className="absolute -top-24 -end-24 w-96 h-96 bg-zinc-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -start-24 w-96 h-96 bg-stone-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-800/80 border border-zinc-600/50 text-stone-200 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{isAr ? 'عن استوديو الرياض المعماري للتشطيب المتكامل' : 'About Al-Riyadh Architectural Studio'}</span>
          </div>

          <h1 className="text-2xl sm:text-5xl font-black tracking-tight leading-tight">
            {isAr ? (
              <>
                النظام الهندسي المتكامل في <span className="text-transparent bg-clip-text bg-gradient-to-r from-stone-100 via-zinc-300 to-amber-300">إدارة ومواصفات التشطيب الداخلي</span>
              </>
            ) : (
              <>
                The Integrated Hub for <span className="text-transparent bg-clip-text bg-gradient-to-r from-stone-100 via-zinc-300 to-amber-300">Architectural Interior Finishing</span>
              </>
            )}
          </h1>

          <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
            {isAr
              ? `تأسس «استوديو الرياض المعماري» بإشراف المدير الفني «${authorName}» ليكون منصة مواصفات هندسية وإدارة تشطيب داخلي متكامل؛ تبدأ من التأسيس وأعمال المحارة والعزل بالليزر، مروراً بالأسقف المعلقة والإضاءة المعمارية والتكسيات والأرضيات الفاخرة، وصولاً لأنظمة الدهانات المتطورة وقوائم الاستلام الهندسي.`
              : `Al-Riyadh Architectural Studio, led by Technical Director ${authorName}, is a full-scope interior finishing specification system covering MEP base works, ceilings, lighting, cladding, flooring, coatings, and QA handover.`}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate('home')}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-sm shadow-lg shadow-black/40 border border-zinc-600 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4 text-amber-300" />
              <span>{isAr ? 'العودة للصفحة الرئيسية' : 'Return to Home'}</span>
            </button>

            <button
              onClick={() => onNavigate('articles')}
              className="px-6 py-3 rounded-2xl bg-zinc-800/80 hover:bg-zinc-700 text-white font-bold text-sm border border-zinc-600/60 backdrop-blur-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>{isAr ? 'مكتبة ملفات المواصفات' : 'Browse Spec Library'}</span>
            </button>

            <button
              onClick={() => onNavigate('contact')}
              className="px-6 py-3 rounded-2xl bg-zinc-800/80 hover:bg-zinc-700 text-white font-bold text-sm border border-zinc-600/60 backdrop-blur-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>{isAr ? 'طلب معاينة ومقايسة' : 'Contact Studio'}</span>
            </button>
          </div>
        </div>
      </section>


      {/* Founder & Leadership Section */}
      <section className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-5 sm:p-12 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-8 md:gap-12">
          {/* Founder Monogram Visual */}
          <div className="shrink-0 flex flex-col items-center text-center">
            <AuthorBadge
              name={authorName}
              size="xl"
              role={isAr ? 'المدير الفني ومستشار التشطيب المتكامل' : 'Technical Director'}
              showRole={false}
              className="justify-center"
            />
            <div className="mt-4 text-center">
              <h3 className="text-lg font-black text-zinc-900 dark:text-white flex items-center justify-center gap-1.5">
                <span>{authorName}</span>
                <ShieldCheck className="w-4 h-4 text-zinc-800 dark:text-amber-400" />
              </h3>
              <p className="text-xs text-stone-700 dark:text-amber-300 font-bold mt-0.5">
                {isAr ? 'المدير الفني ومستشار التشطيب المعماري المتكامل' : 'Technical Director & Integrated Finishing Consultant'}
              </p>
            </div>
          </div>

          <div className="space-y-4 text-center md:text-start flex-1">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-amber-300">
              {isAr ? 'رسالة المدير الفني للاستوديو' : 'Message from the Technical Director'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
              {isAr ? '«التشطيب المعماري الصحيح يبدأ من دقة التأسيس وينتهي بقائمة استلام هندسية»' : '"True craftsmanship starts in the base structure and ends in certified QA handover"'}
            </h2>
            <p className="text-stone-700 dark:text-stone-300 text-sm sm:text-base leading-relaxed">
              {isAr
                ? `يقود «${authorName}» منظومة استوديو الرياض المعماري لتوحيد مواصفات التنفيذ وحصر الكميات عبر جميع مراحل التشطيب الداخلي: من الليزر والمحارة والعزل، إلى الجبس بورد والإضاءة والأرضيات والتكسيات والدهانات، لخدمة أصحاب المشاريع والمهندسين.`
                : `${authorName} leads Al-Riyadh Architectural Studio to standardize BOQ specs and quality inspection protocols across all interior finishing trades.`}
            </p>
          </div>
        </div>
      </section>

      {/* Core Values Grid */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
            {isAr ? 'ركائز استوديو الرياض المعماري' : 'Our Studio Pillars'}
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm">
            {isAr ? 'المعايير الهندسية التي يُبنى عليها كل ملف مواصفات ودراسة تنفيذية' : 'The engineering principles behind every specification dossier'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-[#F8F2E9] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm space-y-3 hover:border-zinc-700 transition-all">
            <div className="w-12 h-12 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800 text-zinc-900 dark:text-amber-300 flex items-center justify-center">
              <Palette className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-zinc-900 dark:text-white">
              {isAr ? 'تكامل التخصصات الستة' : 'Six-Trade Coordination'}
            </h3>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-400 leading-relaxed">
              {isAr
                ? 'ربط التأسيس والمحارة مع الأسقف والإضاءة والأرضيات والتكسيات والدهانات في جدول زمني ومواصفات موحدة تمنع التكسير والهدر.'
                : 'Coordinating MEP, plastering, ceilings, flooring, cladding, and coatings in a single unified workflow.'}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#F8F2E9] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm space-y-3 hover:border-zinc-700 transition-all">
            <div className="w-12 h-12 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800 text-zinc-900 dark:text-amber-300 flex items-center justify-center">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-zinc-900 dark:text-white">
              {isAr ? 'الاستوديو الذكي للمواصفات' : 'Intelligent Spec Studio'}
            </h3>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-400 leading-relaxed">
              {isAr
                ? 'توظيف أحدث قدرات الذكاء الاصطناعي لصياغة ملفات المواصفات (Atelier Blueprint v2) ومصفوفات مقارنة الخامات وحصر الكميات بدقة.'
                : 'Using AI engineering templates to synthesize comparison tables, BOQ breakdowns, and inspection lists.'}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#F8F2E9] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm space-y-3 hover:border-zinc-700 transition-all">
            <div className="w-12 h-12 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800 text-zinc-900 dark:text-amber-300 flex items-center justify-center">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-zinc-900 dark:text-white">
              {isAr ? 'ضوابط الاستلام والشفافية' : 'Certified Handover QA'}
            </h3>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-400 leading-relaxed">
              {isAr
                ? 'إرفاق قوائم فحص استلام عملية قابلة للتحقق بالميزان الليزري والقدة الألومنيوم قبل تسليم كل مرحلة.'
                : 'Delivering actionable QA checklists verified with laser levels and moisture meters before handover.'}
            </p>
          </div>
        </div>
      </section>

      {/* Studio Key Metrics */}
      <section className="p-5 sm:p-8 rounded-3xl bg-[#EADFD0] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-800">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-2xl sm:text-4xl font-black text-zinc-900 dark:text-amber-300">
              {articlesCount}
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-400 mt-1 font-semibold">
              {isAr ? 'ملفات مواصفات منشورة' : 'Published Spec Dossiers'}
            </p>
          </div>
          <div>
            <div className="text-2xl sm:text-4xl font-black text-zinc-800 dark:text-stone-200">
              6
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-400 mt-1 font-semibold">
              {isAr ? 'تخصصات تشطيب متكاملة' : 'Finishing Disciplines'}
            </p>
          </div>
          <div>
            <div className="text-2xl sm:text-4xl font-black text-zinc-900 dark:text-amber-300">
              100%
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-400 mt-1 font-semibold">
              {isAr ? 'هيكل مواصفات قياسي' : 'Standardized Blueprint'}
            </p>
          </div>
          <div>
            <div className="text-2xl sm:text-4xl font-black text-emerald-700 dark:text-emerald-400">
              QA
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-400 mt-1 font-semibold">
              {isAr ? 'قوائم فحص واستلام هندسي' : 'Engineering QA Checklists'}
            </p>
          </div>
        </div>
      </section>

      {/* Bottom Return To Home Navigation Card */}
      <section className="bg-gradient-to-r from-black via-zinc-800 to-black rounded-3xl p-6 sm:p-8 text-white text-center space-y-4 border border-zinc-700 shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-zinc-800 text-amber-300 flex items-center justify-center mx-auto border border-zinc-600">
          <Home className="w-6 h-6" />
        </div>
        <h3 className="text-xl sm:text-2xl font-black">
          {isAr ? 'جاهز لبدء خطة التشطيب المعماري لمشروعك؟' : 'Ready to Plan Your Project Finish?'}
        </h3>
        <p className="text-xs sm:text-sm text-stone-300 max-w-lg mx-auto leading-relaxed">
          {isAr
            ? 'ارجع إلى واجهة الاستوديو لاستعراض التخصصات الهندسية الستة أو طلب مقايسة تقديرية مباشرة.'
            : 'Visit the studio home to explore all 6 finishing disciplines or request an engineering BOQ estimate.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs sm:text-sm border border-zinc-600 shadow-lg transition-all flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 text-amber-300" />
            <span>{isAr ? 'العودة إلى الصفحة الرئيسية' : 'Back to Home Page'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
