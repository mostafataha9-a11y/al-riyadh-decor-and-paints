import React, { useState, useMemo } from 'react';
import {
  Search,
  Eye,
  Clock,
  MessageSquare,
  Sparkles,
  Calendar,
  Share2,
  ChevronRight,
  ChevronLeft,
  SlidersHorizontal,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Youtube,
  Github,
  MessageCircle,
  Send,
  Zap,
  TrendingUp,
  Tag,
  ArrowRight,
  CheckCircle,
  Bookmark,
  Bot,
  ShieldCheck,
  Radio,
  Newspaper,
  Check,
  Layers,
  FileText
} from 'lucide-react';
import { Article, SiteSettings, ActiveTab, BroadcastHistoryItem } from '../types/blog';
import { AuthorBadge } from './AuthorBadge';
import { SocialBroadcastModal } from './SocialBroadcastModal';
import { SmartAdBanner } from './SmartAdBanner';
import { HadaryCoinFollowWidget } from './HadaryCoinFollowWidget';
import { NewsTickerBar } from './NewsTickerBar';
import { ATELIER_FINISHING_PHASES, parseAtelierSpec } from '../utils/atelierBlueprint';
import heroSymbolImg from '../assets/images/riyadh_interior_paint_symbol_1795981907231.jpg';


interface HomeViewProps {
  articles: Article[];
  settings: SiteSettings;
  setActiveTab: (tab: ActiveTab) => void;
  onSelectArticle: (article: Article) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  onBroadcastComplete?: (item: BroadcastHistoryItem) => void;
  onOpenChatBot?: (mode?: 'general' | 'negotiate') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  articles,
  settings,
  setActiveTab,
  onSelectArticle,
  selectedCategory,
  setSelectedCategory,
  onBroadcastComplete,
  onOpenChatBot,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'magazine'>('grid');
  const [broadcastArticle, setBroadcastArticle] = useState<Article | null>(null);
  const [copiedArticleId, setCopiedArticleId] = useState<string | null>(null);

  const handleQuickShare = (art: Article, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/#article-${encodeURIComponent(art.slug || art.id)}`;
    if (navigator.share) {
      navigator.share({
        title: art.title,
        text: art.excerpt,
        url,
      }).catch(() => {});
      return;
    }
    navigator.clipboard.writeText(url).then(() => {
      setCopiedArticleId(art.id);
      setTimeout(() => setCopiedArticleId(null), 2500);
    }).catch(() => {});
  };

  const isAr = settings.language === 'ar';
  const social = settings.socialLinks;
  const broadcastConfig = settings.socialBroadcast;

  // Enforce the requirement: Articles per page is strictly clamped between 3 and 10
  const articlesPerPage = Math.max(3, Math.min(10, settings.articlesPerPage || 6));

  // Filter articles based on category and search query (sorted by publish date)
  const safeArticles = useMemo(() => Array.isArray(articles) ? articles : [], [articles]);

  const filteredArticles = useMemo(() => {
    return safeArticles
      .filter((art) => {
        if (!art) return false;
        const matchCat =
          selectedCategory === 'الكل' ||
          selectedCategory === 'All' ||
          art.category === selectedCategory;

        const title = (art.title || '').toLowerCase();
        const excerpt = (art.excerpt || '').toLowerCase();
        const tags = Array.isArray(art.tags) ? art.tags : [];
        const query = searchQuery.trim().toLowerCase();

        const matchSearch =
          !query ||
          title.includes(query) ||
          excerpt.includes(query) ||
          tags.some((t) => (t || '').toLowerCase().includes(query));

        return matchCat && matchSearch && (art.status === 'published' || !art.status);
      })
      .sort((a, b) => new Date(b?.publishedAt || 0).getTime() - new Date(a?.publishedAt || 0).getTime());
  }, [safeArticles, selectedCategory, searchQuery]);

  // Featured Hero Article (newest published article or top article)
  const heroArticle = filteredArticles[0] || safeArticles[0] || null;

  // Pagination calculation
  const totalPages = Math.ceil(filteredArticles.length / articlesPerPage) || 1;
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedArticles = useMemo(() => {
    const start = (validCurrentPage - 1) * articlesPerPage;
    return filteredArticles.slice(start, start + articlesPerPage);
  }, [filteredArticles, validCurrentPage, articlesPerPage]);

  const categories = useMemo(() => {
    const set = new Set(safeArticles.map((a) => a?.category).filter(Boolean));
    return ['الكل', ...Array.from(set)];
  }, [safeArticles]);

  const allTags = useMemo(() => {
    const map = new Map<string, number>();
    safeArticles.forEach((a) => {
      if (Array.isArray(a?.tags)) {
        a.tags.forEach((t) => {
          if (t) map.set(t, (map.get(t) || 0) + 1);
        });
      }
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [safeArticles]);

  const trendingArticles = useMemo(() => {
    return [...safeArticles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 4);
  }, [safeArticles]);

  const newsArticles = useMemo(() => {
    return safeArticles
      .filter((a) => {
        if (!a) return false;
        const spec = parseAtelierSpec(a.content);
        const catMatch =
          a.category === 'دراسات مشاريع متكاملة' ||
          a.category === 'الاستلام الهندسي وحصر الكميات' ||
          a.category === 'أحدث الأخبار والمستجدات' ||
          a.category === 'أخبار الديكور والدهانات';
        const formatMatch = spec?.formatId === 'SPACE_TRANSFORMATION' || spec?.formatId === 'COST_BOQ_GUIDE';
        const tagsMatch =
          Array.isArray(a.tags) &&
          a.tags.some((t) => typeof t === 'string' && (t.includes('دراسة') || t.includes('مواصفات') || t.includes('2026')));
        return catMatch || formatMatch || tagsMatch;
      })
      .sort((a, b) => new Date(b?.publishedAt || 0).getTime() - new Date(a?.publishedAt || 0).getTime());
  }, [safeArticles]);

  return (
    <div className="space-y-8 pb-16">
      {/* Breaking News Ticker (الأخبار ومستجدات الديكور والدهانات) */}
      <NewsTickerBar
        articles={articles}
        isAr={isAr}
        onSelectArticle={onSelectArticle}
      />

      {/* Hero Section with Blog Description and Social Links */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-black via-zinc-800 to-black text-white p-4 sm:p-10 shadow-2xl border border-zinc-700/80">

        <div className="absolute top-0 end-0 -mt-16 -me-16 w-80 h-80 bg-zinc-400/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 start-0 -mb-16 -ms-16 w-80 h-80 bg-stone-400/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          {/* Hero Content */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-700/40 text-stone-200 text-xs font-semibold border border-zinc-500/40 max-w-full">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate sm:whitespace-normal">{isAr ? 'نظام المواصفات الهندسية وإدارة التشطيب الداخلي المتكامل' : 'Integrated Interior Finishing Engineering & Specs System'}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              {isAr ? (
                <>
                  استوديو <span className="text-transparent bg-clip-text bg-gradient-to-r from-stone-100 via-zinc-300 to-amber-300">الرياض المعماري</span> للتشطيب المتكامل | {settings.authorName || 'استاذ : سيد عوض'}
                </>
              ) : (
                <>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-stone-100 via-zinc-300 to-amber-300">Al-Riyadh Architectural Studio</span> | Integrated Finishing
                </>
              )}
            </h1>

            <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-2xl">
              {isAr ? settings.tagline : settings.taglineEn}
            </p>

            {/* Social Media Links Widget on the Homepage */}
            <div className="pt-2">
              <span className="text-xs uppercase tracking-wider text-stone-400 font-semibold block mb-2.5">
                {isAr ? 'تواصل معنا وتابع قنوات الاستوديو الهندسية:' : 'Connect with the Studio:'}
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                {social.facebook && (
                  <a
                    href={social.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-600 text-white text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    <Facebook className="w-3.5 h-3.5" />
                    <span>Facebook</span>
                  </a>
                )}
                {social.twitter && (
                  <a
                    href={social.twitter}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-600 text-white text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    <Twitter className="w-3.5 h-3.5" />
                    <span>X</span>
                  </a>
                )}
                {social.instagram && (
                  <a
                    href={social.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-600 text-white text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    <span>Instagram</span>
                  </a>
                )}
                {social.linkedin && (
                  <a
                    href={social.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-600 text-white text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {social.youtube && (
                  <a
                    href={social.youtube}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-600 text-white text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    <Youtube className="w-3.5 h-3.5" />
                    <span>YouTube</span>
                  </a>
                )}
                {social.github && (
                  <a
                    href={social.github}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-600 text-white text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                  </a>
                )}
              </div>
            </div>

            {/* Quick action badges for visitors */}
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => (onOpenChatBot ? onOpenChatBot('negotiate') : setActiveTab('contact'))}
                className="flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-2xl bg-gradient-to-r from-black via-zinc-700 to-black hover:from-neutral-950 hover:via-zinc-600 hover:to-black text-white font-bold text-xs sm:text-sm shadow-xl shadow-black/40 transition-all hover:scale-105 active:scale-95 cursor-pointer ring-1 ring-amber-400/50 text-center max-w-full"
              >
                <Bot className="w-4 h-4 animate-bounce text-amber-300 shrink-0" />
                <span>{isAr ? '📐 اطلب مقايسة ومعاينة هندسية مع المستشار الذكي' : 'Request BOQ & Engineering Consultation'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('articles')}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-zinc-800/80 hover:bg-zinc-700 text-stone-100 font-semibold text-xs sm:text-sm border border-zinc-600/60 backdrop-blur-md transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4 text-amber-300" />
                <span>{isAr ? 'تصفح قسم المقالات' : 'Browse Articles Section'}</span>
              </button>
            </div>

            {/* Official Animated Coin & Follow Banner */}
            <div className="pt-2">
              <HadaryCoinFollowWidget variant="hero" ownerName={settings.authorName} isAr={isAr} />
            </div>
          </div>

          {/* Integrated Interior Finishing Showcase Card in Hero */}
          <div
            onClick={() => (heroArticle ? onSelectArticle(heroArticle) : setActiveTab('articles'))}
            className="lg:col-span-5 min-w-0 bg-gradient-to-b from-zinc-800/80 via-zinc-900/90 to-black/95 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 border border-zinc-600/60 hover:border-amber-400/60 transition-all cursor-pointer group shadow-2xl"
          >
            <div className="relative aspect-16/10 rounded-xl overflow-hidden mb-4 bg-black">
              <img
                src={heroSymbolImg}
                alt={isAr ? 'استوديو الرياض المعماري للتشطيب الداخلي المتكامل' : 'Al-Riyadh Architectural Studio'}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute top-3 start-3 px-2.5 py-1 rounded-md bg-gradient-to-r from-black via-zinc-700 to-black text-amber-200 text-xs font-bold border border-zinc-500/50 backdrop-blur-xs shadow-md">
                {isAr ? 'استوديو المواصفات الهندسية' : 'Architectural Specs Studio'}
              </span>
              {heroArticle && (
                <span className="absolute bottom-3 end-3 px-2.5 py-1 rounded-md bg-black/80 text-stone-200 text-xs flex items-center gap-1 backdrop-blur-xs border border-zinc-700/70">
                  <Clock className="w-3 h-3" />
                  {heroArticle.readingTime} {isAr ? 'دقائق' : 'mins'}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-300">
                <span className="font-bold text-white bg-gradient-to-r from-black via-zinc-700 to-black px-2.5 py-0.5 rounded-md border border-zinc-600">
                  {isAr ? `المدير الفني: ${settings.authorName || 'استاذ : سيد عوض'}` : `Technical Director: ${settings.authorName || 'Sayed Awad'}`}
                </span>
                {heroArticle && (
                  <>
                    <span>•</span>
                    <span>{new Date(heroArticle.publishedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}</span>
                  </>
                )}
              </div>
              <h3 className="font-bold text-base sm:text-lg text-white group-hover:text-amber-300 transition-colors line-clamp-2">
                {heroArticle ? heroArticle.title : (isAr ? 'منظومة التشطيب الداخلي المتكامل — من التأسيس حتى التسليم الهندسي' : 'Integrated Interior Finishing — From Base MEP to Final QA')}
              </h3>
              <p className="text-xs text-stone-300 line-clamp-2">
                {heroArticle ? heroArticle.excerpt : (isAr ? 'مواصفات هندسية معتمدة تشمل التأسيس والمحارة، الأسقف والإضاءة المعمارية، التكسيات، الأرضيات، والدهانات المتطورة.' : 'Certified specs across plastering, gypsum ceilings, lighting, cladding, flooring, and coatings.')}
              </p>
              <div className="pt-2 flex items-center justify-between text-xs text-stone-400">
                <span className="flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  {heroArticle ? `${heroArticle.views} ${isAr ? 'مشاهدة' : 'views'}` : (isAr ? '6 مراحل هندسية متكاملة' : '6 Integrated Finishing Phases')}
                </span>
                <span className="text-amber-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 flex items-center gap-1 font-semibold transition-transform">
                  {isAr ? (heroArticle ? 'افتح ملف المواصفات' : 'مكتبة المواصفات') : 'Open Spec Dossier'}
                  <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Phase Integrated Interior Finishing Discipline Matrix */}
      <section className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-4 sm:p-6 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-800 dark:text-amber-400" />
              <span>{isAr ? 'منظومة التشطيب الداخلي المتكامل (6 تخصصات هندسية)' : 'Integrated Finishing Matrix (6 Disciplines)'}</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-stone-600 dark:text-stone-400">
              {isAr ? 'اختر مرحلة التشطيب لاستعراض ملفات المواصفات والمقايسات وبروتوكولات الاستلام الخاصة بها' : 'Select any phase to filter specifications and QA protocols'}
            </p>
          </div>

          {selectedCategory !== 'الكل' && selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('الكل');
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black text-white text-xs font-bold cursor-pointer hover:via-zinc-600 transition-colors"
            >
              {isAr ? 'عرض جميع المراحل' : 'Show All Phases'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {ATELIER_FINISHING_PHASES.map((phase) => {
            const isSelected = selectedCategory === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(isSelected ? 'الكل' : phase.id);
                  setCurrentPage(1);
                }}
                className={`p-3 rounded-2xl border text-start transition-all cursor-pointer flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-gradient-to-br from-black via-zinc-800 to-black text-white border-amber-400/60 shadow-md'
                    : 'bg-[#EADFD0]/75 dark:bg-zinc-800/70 text-zinc-900 dark:text-stone-200 border-[#D8CBB8] dark:border-zinc-700 hover:border-zinc-700 dark:hover:border-amber-400/40'
                }`}
              >
                <span className="text-lg leading-none">{phase.icon}</span>
                <span className="text-[11px] sm:text-xs font-bold leading-snug">{phase.labelAr}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Integrated Project Case Studies & Specs Reports Section */}
      {newsArticles.length > 0 && (
        <section className="bg-gradient-to-b from-black via-zinc-900 to-black rounded-3xl p-4 sm:p-8 border border-zinc-700/80 shadow-2xl relative overflow-hidden">
          {/* Subtle Ambient Light */}
          <div className="absolute top-0 end-1/4 w-72 h-72 bg-zinc-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-700/60 relative z-10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                </span>
                <span className="text-xs uppercase tracking-widest font-black text-amber-400">
                  {isAr ? 'ملفات المشاريع والمواصفات المعتمدة' : 'Certified Engineering Dossiers'}
                </span>
              </div>
              <h2 className="text-xl sm:text-3xl font-black text-white flex items-center gap-2.5">
                <Newspaper className="w-6 h-6 text-amber-400 shrink-0" />
                <span>{isAr ? 'دراسات المشاريع المتكاملة وتقارير المواصفات' : 'Integrated Project Case Studies'}</span>
              </h2>
              <p className="text-xs sm:text-sm text-stone-300">
                {isAr
                  ? 'مقايسات تنفيذية حقيقية، جداول مقارنة خامات التشطيب، وقوائم فحص الاستلام الهندسي في المشاريع السكنية والتجارية'
                  : 'Real project BOQ breakdowns, material matrices, and QA handover checklists.'}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('دراسات مشاريع متكاملة');
                  setActiveTab('articles');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white text-xs font-bold border border-zinc-600 transition-all hover:scale-105 cursor-pointer backdrop-blur-xs"
              >
                <span>{isAr ? 'عرض كل الدراسات' : 'All Studies'}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          {/* Case Study Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
            {newsArticles.slice(0, 4).map((news) => (
              <div
                key={news.id}
                onClick={() => onSelectArticle(news)}
                className="group bg-zinc-900/90 hover:bg-zinc-800/90 backdrop-blur-md rounded-2xl p-3.5 border border-zinc-700/70 hover:border-amber-400/60 transition-all flex flex-col justify-between cursor-pointer space-y-3 shadow-lg"
              >
                <div className="space-y-3">
                  {/* Thumbnail with overlay tags */}
                  <div className="relative aspect-16/10 rounded-xl overflow-hidden bg-zinc-800">
                    <img
                      src={news.featuredImage}
                      alt={news.title}
                      loading="lazy"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.src.includes('photo-1618221195710')) {
                          target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-gradient-to-r from-black via-zinc-700 to-black text-amber-200 text-[10px] font-black tracking-wide shadow-xs border border-zinc-600">
                      {isAr ? 'ملف مواصفات' : 'Specs Dossier'}
                    </span>
                    <span className="absolute bottom-2 end-2 px-2 py-0.5 rounded-md bg-black/80 text-stone-200 text-[10px] flex items-center gap-1 backdrop-blur-xs">
                      <Clock className="w-2.5 h-2.5" />
                      {news.readingTime} {isAr ? 'د' : 'min'}
                    </span>
                  </div>

                  {/* Date & Author */}
                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-stone-500" />
                      {new Date(news.publishedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                    </span>
                    <span className="text-amber-300 font-semibold text-[10px]">
                      {settings.authorName || 'استاذ : سيد عوض'}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="font-bold text-sm text-white group-hover:text-amber-300 transition-colors line-clamp-2 leading-snug">
                    {news.title}
                  </h3>

                  {/* Excerpt */}
                  <p className="text-xs text-stone-300 line-clamp-2 leading-relaxed">
                    {news.excerpt}
                  </p>
                </div>

                {/* Actions: Read & Quick Share */}
                <div className="pt-2 border-t border-zinc-700/60 flex items-center justify-between gap-2 text-xs">
                  <span className="text-stone-200 group-hover:text-amber-300 font-bold flex items-center gap-1">
                    <span>{isAr ? 'فتح الملف الهندسي' : 'Open Dossier'}</span>
                    <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </span>

                  <button
                    type="button"
                    onClick={(e) => handleQuickShare(news, e)}
                    className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-600 text-stone-200 hover:text-white transition-colors cursor-pointer"
                    title={isAr ? 'مشاركة رابط الملف' : 'Share dossier'}
                  >
                    {copiedArticleId === news.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Content Layout (Articles Grid + WordPress Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Feed Column — Explicit قسم المقالات */}
        <main className="lg:col-span-8 space-y-6 min-w-0">
          {/* Explicit Articles Section Header */}
          <div className="bg-gradient-to-r from-black via-zinc-900 to-black text-white rounded-2xl p-4 sm:p-6 border border-zinc-700/80 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[11px] font-bold">
                  <Sparkles className="w-3 h-3" />
                  <span>{isAr ? 'قسم المقالات' : 'Articles Section'}</span>
                </span>
                <span className="text-[11px] font-semibold text-stone-300">
                  {isAr ? `(${filteredArticles.length} مقال للمعاينة)` : `(${filteredArticles.length} preview articles)`}
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400 shrink-0" />
                <span>{isAr ? 'قسم المقالات الهندسية للتشطيب المتكامل' : 'Engineering & Interior Finishing Articles'}</span>
              </h2>
              <p className="text-xs text-stone-300">
                {isAr
                  ? 'مقالات وأدلة تنفيذية معتمدة للمعاينة عبر مراحل التأسيس، الأسقف والإضاءة، التكسيات، الأرضيات، الدهانات، والاستلام الهندسي.'
                  : 'Curated architectural finishing articles covering MEP base, ceilings, cladding, flooring, coatings, and QA.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('articles')}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs shadow-md transition-all cursor-pointer"
            >
              <span>{isAr ? 'عرض قسم المقالات بالكامل' : 'Open Full Articles Section'}</span>
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>

          {/* Filter Bar: Categories, Search, Layout & Articles per page indicator */}
          <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={isAr ? 'ابحث في ملفات المواصفات (التأسيس، الجبس بورد، البورسلين، التكسيات، الدهانات، المقايسات)...' : 'Search architectural specs & finishing dossiers...'}
                className="w-full text-sm ps-10 pe-4 py-2.5 rounded-xl bg-[#EADFD0] dark:bg-zinc-800 border border-[#D8CBB8] dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-zinc-700/25 focus:border-zinc-700 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-xs text-stone-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  {isAr ? 'مسح' : 'Clear'}
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                      isSelected
                        ? 'bg-gradient-to-r from-black via-zinc-700 to-black text-white shadow-xs'
                        : 'bg-[#EADFD0] dark:bg-zinc-800 text-zinc-800 dark:text-stone-300 hover:bg-[#DFD2BF] dark:hover:bg-zinc-700 border border-[#D8CBB8]/60 dark:border-zinc-700'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Header Feed Info with Article per Page Rule */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D8CBB8]/70 dark:border-zinc-800 text-xs text-stone-600 dark:text-stone-400">
              <div className="flex items-center gap-2">
                <span>
                  {isAr
                    ? `عرض صفحة ${validCurrentPage} من ${totalPages} (${filteredArticles.length} ملف مواصفات)`
                    : `Page ${validCurrentPage} of ${totalPages} (${filteredArticles.length} spec dossiers)`}
                </span>
                <span className="w-1 h-1 rounded-full bg-stone-400"></span>
                <span className="text-zinc-900 dark:text-amber-300 font-semibold">
                  {isAr
                    ? `${articlesPerPage} ملفات بالصفحة`
                    : `${articlesPerPage} dossiers/page`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('settings')}
                  className="flex items-center gap-1 text-stone-700 dark:text-stone-300 hover:text-black dark:hover:text-amber-300 transition-colors"
                  title={isAr ? 'تغيير عدد الملفات بالصفحة من الإعدادات' : 'Configure items per page'}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعديل الإعدادات' : 'Settings'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Articles / Architectural Dossiers Feed */}
          {safeArticles.length === 0 ? (
            <div className="bg-gradient-to-br from-[#F8F2E9] via-[#EADFD0]/60 to-[#F8F2E9] dark:from-zinc-900 dark:via-zinc-900 dark:to-black rounded-3xl border border-[#D8CBB8] dark:border-zinc-800 p-8 sm:p-10 text-center space-y-4 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-black via-zinc-700 to-black text-amber-300 flex items-center justify-center mx-auto shadow-lg border border-zinc-600">
                <FileText className="w-7 h-7" />
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 text-amber-300 text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAr ? 'النسق الهندسي الجديد — Atelier Blueprint v2' : 'Atelier Blueprint v2 Active'}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-white">
                {isAr
                  ? 'انطلاق استوديو الرياض المعماري للتشطيب الداخلي المتكامل'
                  : 'Al-Riyadh Architectural Studio — Ready for New Specifications'}
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 max-w-xl mx-auto leading-relaxed">
                {isAr
                  ? `تمت إزالة كافة المقالات والأرشيف السابق بالكامل وإعادة تهيئة المنصة بنسق هندسي جديد بإشراف المدير الفني «${settings.authorName || 'استاذ : سيد عوض'}». بانتظار نشر أول ملف مواصفات معتمد (يشمل نطاق البند، جدول المقارنة، وقائمة فحص الاستلام الهندسي).`
                  : 'All previous articles have been purged. The studio is freshly initialized with the Atelier Blueprint v2 architectural dossier format.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => (onOpenChatBot ? onOpenChatBot('negotiate') : setActiveTab('contact'))}
                  className="px-5 py-2.5 bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-amber-300" />
                  <span>{isAr ? 'احسب مقايسة مشروعك مع المستشار الهندسي' : 'Estimate Project BOQ'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('about')}
                  className="px-5 py-2.5 bg-[#EADFD0] dark:bg-zinc-800 hover:bg-[#DFD2BF] text-zinc-900 dark:text-stone-200 border border-[#D8CBB8] dark:border-zinc-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'تعرف على منهجية الاستوديو' : 'Explore Studio Methodology'}
                </button>
              </div>
            </div>
          ) : paginatedArticles.length === 0 ? (
            <div className="text-center py-16 bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl border border-[#D8CBB8] dark:border-zinc-800 p-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#EADFD0] dark:bg-zinc-800 text-zinc-900 dark:text-amber-300 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                {isAr ? 'لا توجد ملفات مواصفات مطابقة لبحثك' : 'No spec dossiers match your search'}
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 max-w-md mx-auto">
                {isAr
                  ? 'جرب البحث بكلمات أخرى أو اختر تخصصاً آخر من مراحل التشطيب المتكامل.'
                  : 'Try adjusting your search query or selecting another finishing phase.'}
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('الكل');
                }}
                className="px-4 py-2 bg-gradient-to-r from-black via-zinc-700 to-black text-white rounded-lg text-xs font-medium hover:via-zinc-600 transition-colors cursor-pointer"
              >
                {isAr ? 'عرض جميع ملفات المواصفات' : 'View all dossiers'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {paginatedArticles.map((article) => {
                const spec = parseAtelierSpec(article.content);
                return (
                  <article
                    key={article.id}
                    onClick={() => onSelectArticle(article)}
                    className="group bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl border border-[#D8CBB8] dark:border-zinc-800 hover:border-zinc-700 dark:hover:border-amber-400/50 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col overflow-hidden cursor-pointer"
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-16/10 overflow-hidden bg-[#EADFD0] dark:bg-zinc-800">
                      <img
                        src={article.featuredImage}
                        alt={article.title}
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.includes('photo-1618221195710')) {
                            target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                          }
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 start-3 flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-md bg-[#F8F2E9]/95 dark:bg-zinc-900/90 text-zinc-900 dark:text-white text-xs font-semibold backdrop-blur-xs shadow-xs border border-[#D8CBB8]/60 dark:border-zinc-700">
                          {article.category}
                        </span>
                        {article.isAutoPublished && (
                          <span className="px-2 py-0.8 rounded-md bg-gradient-to-r from-black via-zinc-700 to-black text-amber-300 text-[10px] font-bold flex items-center gap-1 shadow-xs">
                            <Zap className="w-3 h-3" />
                            24h
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-3 end-3 px-2 py-1 rounded bg-black/80 text-white text-[11px] font-medium backdrop-blur-xs flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{article.readingTime} {isAr ? 'دقيقة' : 'min'}</span>
                      </div>
                    </div>

                    {/* Body Info */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{new Date(article.publishedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}</span>
                          </span>
                          {spec && (
                            <span className="px-2 py-0.5 rounded-md bg-[#EADFD0] dark:bg-zinc-800 text-zinc-800 dark:text-amber-300 text-[10px] font-bold border border-[#D8CBB8] dark:border-zinc-700">
                              {spec.formatLabel}
                            </span>
                          )}
                        </div>

                        <h2 className="font-bold text-base text-zinc-900 dark:text-white group-hover:text-zinc-700 dark:group-hover:text-amber-300 transition-colors line-clamp-2 leading-snug">
                          {article.title}
                        </h2>

                        <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-3 leading-relaxed">
                          {article.excerpt}
                        </p>

                        {spec && (
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] text-stone-700 dark:text-stone-300">
                            <span className="px-2 py-0.5 rounded-md bg-[#EADFD0]/70 dark:bg-zinc-800/80 border border-[#D8CBB8]/60 dark:border-zinc-700">
                              {spec.spaceType}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#EADFD0]/70 dark:bg-zinc-800/80 border border-[#D8CBB8]/60 dark:border-zinc-700">
                              {spec.budgetTier}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#EADFD0]/70 dark:bg-zinc-800/80 border border-[#D8CBB8]/60 dark:border-zinc-700">
                              {spec.duration}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Footer / Author & Meta & Share */}
                      <div className="pt-3 border-t border-[#D8CBB8]/70 dark:border-zinc-800 flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                        <AuthorBadge
                          name={article.author?.name || settings.authorName || 'استاذ : سيد عوض'}
                          avatar={article.author?.avatar}
                          size="sm"
                          showAuthorLabel={true}
                          prefix={isAr ? 'إشراف وكتابة:' : 'Technical Lead:'}
                        />

                        <div className="flex items-center gap-2">
                          {/* Social Share Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBroadcastArticle(article);
                            }}
                            className="px-2 py-1 rounded-md bg-[#EADFD0] dark:bg-zinc-800 hover:bg-zinc-800 hover:text-white text-zinc-800 dark:text-stone-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                            title={isAr ? 'مشاركة رابط الملف' : 'Share Dossier Link'}
                          >
                            <Share2 className="w-3 h-3" />
                            <span className="hidden sm:inline">{isAr ? 'مشاركة' : 'Share'}</span>
                          </button>

                          <div className="flex items-center gap-2 ms-1">
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3 text-stone-500" />
                              {article.views || 0}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3 h-3 text-stone-500" />
                              {Array.isArray(article.comments) ? article.comments.length : 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination (Strictly bounded by settings 3 to 10 articles) */}
          {totalPages > 1 && (
            <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl p-4 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-stone-600 dark:text-stone-400">
                {isAr
                  ? `عرض المقالات ${((validCurrentPage - 1) * articlesPerPage) + 1} - ${Math.min(validCurrentPage * articlesPerPage, filteredArticles.length)} من أصل ${filteredArticles.length}`
                  : `Showing ${((validCurrentPage - 1) * articlesPerPage) + 1} - ${Math.min(validCurrentPage * articlesPerPage, filteredArticles.length)} of ${filteredArticles.length} posts`}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={validCurrentPage === 1}
                  className="px-3 py-1.5 rounded-lg border border-[#D8CBB8] dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-stone-300 hover:bg-[#EADFD0] dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                  <span>{isAr ? 'السابق' : 'Prev'}</span>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => {
                  const isCurrent = num === validCurrentPage;
                  return (
                    <button
                      key={num}
                      onClick={() => setCurrentPage(num)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                        isCurrent
                          ? 'bg-gradient-to-r from-black via-zinc-700 to-black text-white shadow-xs'
                          : 'border border-[#D8CBB8] dark:border-zinc-700 text-zinc-800 dark:text-stone-300 hover:bg-[#EADFD0] dark:hover:bg-zinc-800'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={validCurrentPage === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-[#D8CBB8] dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-stone-300 hover:bg-[#EADFD0] dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <span>{isAr ? 'التالي' : 'Next'}</span>
                  <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6 min-w-0">
          {/* Animated 3D Coin Badge & Follow Widget */}
          <HadaryCoinFollowWidget variant="card" ownerName={settings.authorName} isAr={isAr} />

          {/* 1. Blog Owner / Author Card with Social Links */}
          <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl p-6 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs text-center space-y-4">
            <div className="flex justify-center">
              <AuthorBadge
                name={settings.authorName}
                avatar=""
                size="xl"
                showRole={false}
              />
            </div>

            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                {settings.authorName}
              </h3>
              <p className="text-xs text-stone-700 dark:text-amber-300 font-semibold">
                {isAr ? 'المدير الفني ومستشار التشطيب المعماري المتكامل' : 'Technical Director & Integrated Finishing Consultant'}
              </p>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              {settings.authorBio}
            </p>

            {/* Owner Author Verification Badge */}
            <div className="p-3.5 rounded-xl bg-[#EADFD0] dark:bg-zinc-800/80 border border-[#D8CBB8] dark:border-zinc-700 text-start space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-stone-200">
                  <CheckCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>{isAr ? 'مؤسس الاستوديو والمشرف الفني:' : 'Studio Founder & Technical Lead:'}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[10px] font-black flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  {isAr ? 'معتمد هندسياً' : 'Certified'}
                </span>
              </div>
              <p className="text-[11px] text-stone-700 dark:text-stone-300 leading-relaxed">
                {isAr
                  ? `جميع ملفات المواصفات والدراسات الهندسية تُعد وتُعتمد بإشراف مباشر من «${settings.authorName || 'استاذ : سيد عوض'}» لضمان جودة التنفيذ من المحارة حتى التسليم.`
                  : `All architectural specification dossiers are prepared and certified under ${settings.authorName || 'Sayed Awad'}.`}
              </p>
            </div>

            {/* Social Media Links Widget on the Homepage Sidebar */}
            <div className="pt-2 border-t border-[#D8CBB8]/70 dark:border-zinc-800">
              <span className="text-[11px] font-semibold text-stone-500 block mb-2">
                {isAr ? 'تابع حساباتي الشخصية والرسمية:' : 'Follow My Channels:'}
              </span>
              <div className="flex flex-wrap justify-center gap-1.5">
                {social.facebook && (
                  <a
                    href={social.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                    title="Facebook"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
                {social.twitter && (
                  <a
                    href={social.twitter}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                    title="X (Twitter)"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                )}
                {social.instagram && (
                  <a
                    href={social.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                    title="Instagram"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
                {social.linkedin && (
                  <a
                    href={social.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                    title="LinkedIn"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
                {social.youtube && (
                  <a
                    href={social.youtube}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                    title="YouTube"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>
                )}
                {social.github && (
                  <a
                    href={social.github}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-200 hover:text-white flex items-center justify-center transition-colors"
                    title="GitHub"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                )}
                {social.whatsapp && (
                  <a
                    href={social.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-emerald-500/15 dark:bg-zinc-800 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-400 hover:text-white flex items-center justify-center transition-colors"
                    title="WhatsApp"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
                {social.telegram && (
                  <a
                    href={social.telegram}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                    title="Telegram"
                  >
                    <Send className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 2. Studio Services & Engineering Consultations Card */}
          <div className="bg-gradient-to-br from-black via-zinc-800 to-black rounded-2xl p-5 text-white shadow-md border border-zinc-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-stone-200">
                <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400" />
                {isAr ? 'استشارات المقايسات والتشطيب المتكامل' : 'BOQ & Integrated Finishing Consultations'}
              </span>
              <span className="text-[10px] bg-zinc-700/70 text-amber-200 px-2 py-0.5 rounded-full border border-zinc-500/50">
                {isAr ? 'إشراف هندسي' : 'Director'}
              </span>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              {isAr
                ? `يقدم «${settings.authorName || 'استاذ : سيد عوض'}» إشرافاً هندسياً واستشارات متكاملة للتأسيس والمحارة، الأسقف والإضاءة، الأرضيات، التكسيات، والدهانات.`
                : `Full-scope architectural finishing supervision and BOQ planning led by ${settings.authorName || 'Sayed Awad'}.`}
            </p>

            <div className="pt-2 flex items-center justify-between">
              <button
                onClick={() => setActiveTab('contact')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white text-xs font-semibold border border-zinc-600 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{isAr ? `حجز معاينة مع (${settings.authorName || 'استاذ : سيد عوض'})` : 'Book Inspection'}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>

          {/* Ad Slot 2: Sidebar Smart Ad Banner */}
          {settings.ads?.enabled && settings.ads.sidebar?.enabled && (
            <SmartAdBanner
              config={settings.ads.sidebar}
              placement="sidebar"
              isAr={isAr}
            />
          )}

          {/* 3. Trending Articles List */}
          {trendingArticles.length > 0 && (
            <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl p-5 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-zinc-900 dark:text-white flex items-center gap-2 border-b border-[#D8CBB8]/70 dark:border-zinc-800 pb-3">
                <TrendingUp className="w-4 h-4 text-zinc-800 dark:text-amber-400" />
                {isAr ? 'ملفات المواصفات الأكثر تفاعلاً' : 'Trending Spec Dossiers'}
              </h3>

              <div className="space-y-3">
                {trendingArticles.map((art, index) => (
                  <div
                    key={art.id}
                    onClick={() => onSelectArticle(art)}
                    className="flex items-center gap-3 group cursor-pointer"
                  >
                    <span className="font-black text-xl text-stone-400 dark:text-zinc-600 group-hover:text-zinc-900 dark:group-hover:text-amber-300 w-5 text-center">
                      0{index + 1}
                    </span>
                    <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-[#EADFD0] dark:bg-zinc-800">
                      <img
                        src={art.featuredImage}
                        alt={art.title}
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.includes('photo-1618221195710')) {
                            target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                          }
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-zinc-700 dark:group-hover:text-amber-300 line-clamp-2 leading-snug">
                        {art.title}
                      </h4>
                      <span className="text-[10px] text-stone-500 flex items-center gap-1 mt-1">
                        <Eye className="w-3 h-3" />
                        {art.views} {isAr ? 'مشاهدة' : 'views'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Tag Cloud */}
          {allTags.length > 0 && (
            <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl p-5 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-zinc-900 dark:text-white flex items-center gap-2 border-b border-[#D8CBB8]/70 dark:border-zinc-800 pb-3">
                <Tag className="w-4 h-4 text-zinc-800 dark:text-amber-400" />
                {isAr ? 'وسوم التخصصات والمواصفات' : 'Technical Tags'}
              </h3>

              <div className="flex flex-wrap gap-1.5">
                {allTags.map(([tag, count]) => (
                  <button
                    key={tag}
                    onClick={() => {
                      setSearchQuery(tag);
                      setCurrentPage(1);
                    }}
                    className="px-2.5 py-1 rounded-md bg-[#EADFD0] dark:bg-zinc-800 hover:bg-gradient-to-r hover:from-black hover:via-zinc-700 hover:to-black text-zinc-800 dark:text-stone-300 hover:text-white text-xs transition-colors flex items-center gap-1 border border-[#D8CBB8]/60 dark:border-zinc-700"
                  >
                    <span>#{tag}</span>
                    <span className="text-[10px] opacity-70">({count})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Ad Slot 5: Page Bottom Smart Ad Banner (الخامس أسفل المقال أو الصفحات) */}
      {settings.ads?.enabled && settings.ads.articleBottom?.enabled && (
        <div className="pt-4">
          <SmartAdBanner
            config={settings.ads.articleBottom}
            placement="articleBottom"
            isAr={isAr}
          />
        </div>
      )}

      {/* Social Broadcast Modal (Triggered by Bot or User on any article) */}
      {broadcastArticle && (
        <SocialBroadcastModal
          isOpen={Boolean(broadcastArticle)}
          onClose={() => setBroadcastArticle(null)}
          article={broadcastArticle}
          settings={settings}
          onBroadcastComplete={(item) => {
            if (onBroadcastComplete) {
              onBroadcastComplete(item);
            }
          }}
        />
      )}
    </div>
  );
};
