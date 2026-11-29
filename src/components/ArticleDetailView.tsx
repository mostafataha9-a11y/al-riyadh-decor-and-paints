import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  Calendar,
  Share2,
  Facebook,
  Twitter,
  Linkedin,
  MessageCircle,
  Copy,
  Check,
  Heart,
  Volume2,
  VolumeX,
  Sparkles,
  MessageSquare,
  Send,
  User,
  Zap,
  Bookmark,
  Bot,
  ShieldCheck,
  MapPin,
  ExternalLink,
  Home,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Compass,
  Clock3,
  Coins,
  Layers,
  CheckSquare,
  ListChecks
} from 'lucide-react';
import { Article, Comment, SiteSettings, BroadcastHistoryItem } from '../types/blog';
import { AuthorBadge } from './AuthorBadge';
import { SocialBroadcastModal } from './SocialBroadcastModal';
import { SmartAdBanner } from './SmartAdBanner';
import { HadaryCoinFollowWidget } from './HadaryCoinFollowWidget';
import { parseInlineDecorText } from './InteractiveArticleRenderer';
import { SubpageBreadcrumb } from './SubpageBreadcrumb';
import { isJsonResponse } from '../utils/apiAuth';
import {
  ArabicSpeechController,
  createArticleSpeechChunks,
} from '../utils/arabicSpeech';
import { parseAtelierSpec, stripAtelierSpec } from '../utils/atelierBlueprint';


interface ArticleDetailViewProps {
  article: Article;
  settings: SiteSettings;
  onBack: () => void;
  onNavigateArticles?: () => void;
  onSelectArticle: (article: Article) => void;
  allArticles: Article[];
  onAddComment: (articleId: string, comment: Comment) => void;
  onLikeArticle: (articleId: string) => void;
  onBroadcastComplete?: (item: BroadcastHistoryItem) => void;
}

const LIKED_ARTICLES_STORAGE_KEY = 'alpha_decor_liked_article_ids_v1';

export const ArticleDetailView: React.FC<ArticleDetailViewProps> = ({
  article,
  settings,
  onBack,
  onNavigateArticles,
  onSelectArticle,
  allArticles,
  onAddComment,
  onLikeArticle,
  onBroadcastComplete,
}) => {
  const isAr = settings.language === 'ar';
  const social = settings.socialLinks;

  const [copied, setCopied] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [realViews, setRealViews] = useState<number>(article?.views || 0);
  const speechControllerRef = React.useRef<ArabicSpeechController | null>(null);

  // New comment form
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [hasLiked, setHasLiked] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LIKED_ARTICLES_STORAGE_KEY) || '[]');
      return Array.isArray(saved) && saved.includes(article?.id);
    } catch {
      return false;
    }
  });
  const [commentSuccess, setCommentSuccess] = useState(false);

  // Reset liked check, stop ongoing article speech, and track real view on article change
  useEffect(() => {
    setRealViews(article?.views || 0);
    setAudioError(null);
    if (speechControllerRef.current) {
      speechControllerRef.current.stop();
    }
    setIsPlayingAudio(false);
    setIsLoadingAudio(false);

    try {
      const saved = JSON.parse(localStorage.getItem(LIKED_ARTICLES_STORAGE_KEY) || '[]');
      setHasLiked(Array.isArray(saved) && Boolean(article?.id) && saved.includes(article.id));
    } catch {
      setHasLiked(false);
    }

    if (!article?.id) return;
    fetch(`/api/db/articles/${article.id}/view`, { method: 'POST' })
      .then((res) => (res.ok && isJsonResponse(res) ? res.json() : null))
      .then((data) => {
        if (data && typeof data.views === 'number') {
          setRealViews(data.views);
        }
      })
      .catch(() => {});

    return () => {
      speechControllerRef.current?.stop();
    };
  }, [article?.id]);

  if (!article) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-stone-600 dark:text-stone-400">{isAr ? 'المقال غير متوفر أو جاري تحميله...' : 'Article not found or loading...'}</p>
        <button
          onClick={onBack}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-sm shadow-md shadow-black/25"
        >
          {isAr ? 'العودة للرئيسية' : 'Back to Home'}
        </button>
      </div>
    );
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Pure Arabic Text-To-Speech reader (Gemini Arabic TTS + strict Arabic browser voice fallback)
  const handleToggleSpeech = () => {
    setAudioError(null);
    if (!speechControllerRef.current) {
      speechControllerRef.current = new ArabicSpeechController({
        onStateChange: (st) => {
          setIsPlayingAudio(st.isSpeaking);
          setIsLoadingAudio(st.isLoadingAudio);
        },
        onError: (msg) => {
          setAudioError(msg);
          setIsPlayingAudio(false);
          setIsLoadingAudio(false);
        },
        onComplete: () => {
          setIsPlayingAudio(false);
          setIsLoadingAudio(false);
        },
      });
    }

    if (isPlayingAudio) {
      speechControllerRef.current.stop();
      setIsPlayingAudio(false);
      setIsLoadingAudio(false);
      return;
    }

    const chunks = createArticleSpeechChunks(
      article,
      'full',
      article?.author?.name || settings.authorName || 'استاذ : سيد عوض'
    );
    speechControllerRef.current.playChunks(chunks);
  };

  const handleLike = () => {
    if (!hasLiked) {
      onLikeArticle(article.id);
      setHasLiked(true);
      try {
        const saved = JSON.parse(localStorage.getItem(LIKED_ARTICLES_STORAGE_KEY) || '[]');
        const next = Array.isArray(saved) ? Array.from(new Set([...saved, article.id])) : [article.id];
        localStorage.setItem(LIKED_ARTICLES_STORAGE_KEY, JSON.stringify(next));
      } catch {}
    }
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentAuthor.trim() || !commentContent.trim()) return;

    const newComment: Comment = {
      id: 'c-' + Date.now(),
      author: commentAuthor.trim(),
      avatar: '',
      content: commentContent.trim(),
      createdAt: isAr ? 'الآن' : 'Just now',
      likes: 0,
    };

    onAddComment(article.id, newComment);
    setCommentAuthor('');
    setCommentContent('');
    setCommentSuccess(true);
    setTimeout(() => setCommentSuccess(false), 4000);
  };


  // Related articles (same category, different id)
  const relatedArticles = allArticles
    .filter((a) => a.id !== article.id && a.category === article.category)
    .slice(0, 3);

  // Parse optional Atelier Spec Sheet metadata & clean body
  const atelierSpec = React.useMemo(() => parseAtelierSpec(article?.content || ''), [article?.content]);
  const cleanBodyContent = React.useMemo(() => stripAtelierSpec(article?.content || ''), [article?.content]);
  const h2Headings = React.useMemo(() => {
    const matches = cleanBodyContent.match(/^##\s+.+/gm) || [];
    return matches.map((m, i) => ({
      id: `section-${i}`,
      title: m.replace(/^##\s+/, '').trim(),
    }));
  }, [cleanBodyContent]);

  // Render markdown content safely with headings, comparison tables, checklists, engineering callouts, and image figures
  const renderFormattedContent = (rawText: string) => {
    const cleanText = stripAtelierSpec(rawText);
    const lines = cleanText.split('\n');
    const elements: React.ReactNode[] = [];
    let h2Counter = 0;

    let idx = 0;
    while (idx < lines.length) {
      const line = lines[idx];
      const trimmed = line.trim();

      // Multi-line Markdown Table block detection (| col | col |)
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        const tableLines: string[] = [];
        while (idx < lines.length && lines[idx].trim().startsWith('|') && lines[idx].trim().endsWith('|')) {
          tableLines.push(lines[idx].trim());
          idx++;
        }

        if (tableLines.length >= 2) {
          const parseRow = (r: string) =>
            r
              .slice(1, -1)
              .split('|')
              .map((c) => c.trim());

          const headers = parseRow(tableLines[0]);
          const isSeparatorRow = (r: string) => /^[\s|:-]+$/.test(r);
          const bodyStart = isSeparatorRow(tableLines[1]) ? 2 : 1;
          const rows = tableLines.slice(bodyStart).map(parseRow);

          elements.push(
            <div key={`table-${idx}`} className="my-6 overflow-x-auto rounded-2xl border border-[#D8CBB8] dark:border-zinc-700 shadow-sm bg-[#F8F2E9] dark:bg-zinc-900">
              <table className="w-full text-start text-xs sm:text-sm border-collapse">
                <thead className="bg-gradient-to-r from-black via-zinc-800 to-black text-white">
                  <tr>
                    {headers.map((h, hIdx) => (
                      <th key={hIdx} className="px-4 py-3 text-start font-bold border-b border-zinc-700 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8CBB8] dark:divide-zinc-800">
                  {rows.map((cells, rIdx) => (
                    <tr
                      key={rIdx}
                      className={rIdx % 2 === 0 ? 'bg-[#F8F2E9] dark:bg-zinc-900' : 'bg-[#EADFD0]/55 dark:bg-zinc-800/50'}
                    >
                      {cells.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-3 text-zinc-800 dark:text-stone-200 leading-relaxed">
                          {parseInlineDecorText(cell, isAr)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
          continue;
        }
        // Fallback if single pipe line
        idx--;
      }

      // Horizontal rule
      if (/^---+$/.test(trimmed)) {
        elements.push(<hr key={idx} className="my-6 border-[#D8CBB8] dark:border-zinc-800" />);
        idx++;
        continue;
      }

      // Image detection: ![caption](url)
      const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
      if (imgMatch) {
        const caption = imgMatch[1];
        const url = imgMatch[2];
        elements.push(
          <figure key={idx} className="my-8 rounded-2xl overflow-hidden bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-800 shadow-md">
            <img
              src={url}
              alt={caption || article.title}
              loading="lazy"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes('photo-1618221195710')) {
                  target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                }
              }}
              className="w-full max-h-[500px] object-cover"
            />
            {caption && (
              <figcaption className="p-3 text-center text-xs text-stone-600 dark:text-stone-400 bg-[#EADFD0] dark:bg-zinc-900/90 border-t border-[#D8CBB8] dark:border-zinc-800 italic">
                {caption}
              </figcaption>
            )}
          </figure>
        );
        idx++;
        continue;
      }

      // Italic caption standalone: *text*
      if (trimmed.startsWith('*') && trimmed.endsWith('*') && trimmed.length > 2) {
        elements.push(
          <p key={idx} className="text-center text-xs text-stone-600 dark:text-stone-400 italic mb-4">
            {trimmed.slice(1, -1)}
          </p>
        );
        idx++;
        continue;
      }

      // H1 / Title inside content (Charcoal-to-Black Gradient)
      if (trimmed.startsWith('# ')) {
        elements.push(
          <h2 key={idx} className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-black via-zinc-700 to-black dark:from-stone-100 dark:via-zinc-300 dark:to-amber-300 mt-9 mb-4 leading-snug">
            {trimmed.slice(2)}
          </h2>
        );
        idx++;
        continue;
      }

      // H2 Heading (Emerald Forest with Accent Border, Soft Background, and anchor ID)
      if (trimmed.startsWith('## ')) {
        const anchorId = `section-${h2Counter++}`;
        elements.push(
          <h3 id={anchorId} key={idx} className="scroll-mt-24 text-xl sm:text-2xl font-bold text-emerald-900 dark:text-emerald-300 mt-8 mb-3.5 border-s-4 border-emerald-600 dark:border-emerald-500 ps-3.5 bg-emerald-50/70 dark:bg-emerald-950/25 py-2 rounded-e-2xl shadow-xs">
            {trimmed.slice(3)}
          </h3>
        );
        idx++;
        continue;
      }

      // H3 Heading (Warm Amber Accent)
      if (trimmed.startsWith('### ')) {
        elements.push(
          <h4 key={idx} className="text-lg sm:text-xl font-bold text-amber-800 dark:text-amber-300 mt-6 mb-2.5 border-s-2 border-amber-500 ps-2.5">
            {trimmed.slice(4)}
          </h4>
        );
        idx++;
        continue;
      }

      // Engineering Callout Blockquote (> ⚠️ / > ✅ / > 💡 / > ...)
      if (trimmed.startsWith('> ')) {
        const quoteText = trimmed.slice(2);
        const isWarning = quoteText.includes('⚠️');
        const isTip = quoteText.includes('💡') || quoteText.includes('✅');
        const quoteClass = isWarning
          ? 'my-6 p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-950/30 border-s-4 border-amber-500 text-sm sm:text-base text-zinc-900 dark:text-amber-100 font-medium'
          : isTip
          ? 'my-6 p-4 rounded-2xl bg-emerald-500/10 dark:bg-emerald-950/30 border-s-4 border-emerald-600 text-sm sm:text-base text-zinc-900 dark:text-emerald-100 font-medium'
          : 'my-6 p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-900 border-s-4 border-zinc-800 dark:border-zinc-500 text-sm sm:text-base italic text-zinc-800 dark:text-stone-200';
        elements.push(
          <blockquote key={idx} className={quoteClass}>
            {parseInlineDecorText(quoteText, isAr)}
          </blockquote>
        );
        idx++;
        continue;
      }

      // Task Checklist (- [ ] or - [x])
      const checkMatch = trimmed.match(/^-\s+\[([ xX])\]\s+(.*)$/);
      if (checkMatch) {
        const isChecked = checkMatch[1].toLowerCase() === 'x';
        elements.push(
          <div
            key={idx}
            className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#EADFD0]/70 dark:bg-zinc-800/60 border border-[#D8CBB8]/80 dark:border-zinc-700/70 my-2 text-sm sm:text-base text-zinc-800 dark:text-stone-200"
          >
            <CheckSquare
              className={`w-4 h-4 shrink-0 mt-1 ${
                isChecked ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
              }`}
            />
            <span className="leading-relaxed">{parseInlineDecorText(checkMatch[2], isAr)}</span>
          </div>
        );
        idx++;
        continue;
      }

      // Bullet List
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        elements.push(
          <li key={idx} className="ms-6 text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed list-disc my-1.5">
            {parseInlineDecorText(trimmed.slice(2), isAr)}
          </li>
        );
        idx++;
        continue;
      }

      // Numbered List
      const numMatch = trimmed.match(/^\d+\.\s+(.*)$/);
      if (numMatch) {
        elements.push(
          <li key={idx} className="ms-6 text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed list-decimal my-1.5">
            {parseInlineDecorText(numMatch[1], isAr)}
          </li>
        );
        idx++;
        continue;
      }

      // Regular Paragraph with Inline Decor Parsing & Interactive Hover Tooltips
      if (trimmed.length > 0) {
        elements.push(
          <p key={idx} className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed my-3 font-normal">
            {parseInlineDecorText(trimmed, isAr)}
          </p>
        );
      }

      idx++;
    }

    // Ad Slot 4: Mid-Article Smart Ad Banner (الرابع في منتصف المقالات)
    if (elements.length > 3 && settings.ads?.enabled && settings.ads.articleMiddle?.enabled) {
      const midIndex = Math.floor(elements.length / 2);
      elements.splice(
        midIndex,
        0,
        <div key="ad-slot-middle" className="my-6">
          <SmartAdBanner
            config={settings.ads.articleMiddle}
            placement="articleMiddle"
            isAr={isAr}
          />
        </div>
      );
    }

    return elements;
  };

  return (
    <article className="max-w-4xl mx-auto space-y-8 pb-20 min-w-0 w-full">
      {/* 1. Interactive Breadcrumb: Homepage > Category > Article Title */}
      <SubpageBreadcrumb
        isAr={isAr}
        currentPageTitle={article.title}
        categoryTitle={article.category}
        onNavigateHome={onBack}
        onNavigateArticles={onNavigateArticles || onBack}
      />

      {/* 2. Top Navigation Bar with Return to Homepage & Quick Tools */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-2xl bg-[#EADFD0] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-800">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs sm:text-sm shadow-sm shadow-black/25 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{isAr ? 'العودة للصفحة الرئيسية' : 'Back to Home'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Direct Article Audio Player Button */}
            <button
              type="button"
              onClick={handleToggleSpeech}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-xs ${
                isPlayingAudio
                  ? 'bg-rose-600 text-white border-rose-500 hover:bg-rose-500'
                  : 'bg-[#F8F2E9] dark:bg-zinc-800 text-zinc-900 dark:text-stone-200 border-[#D8CBB8] dark:border-zinc-700 hover:bg-[#DFD2BF]'
              }`}
              title={isAr ? 'استمع لقراءة المقال باللغة العربية' : 'Listen to Arabic article audio'}
            >
              {isLoadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlayingAudio ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              <span>
                {isLoadingAudio
                  ? (isAr ? 'جاري تجهيز الصوت...' : 'Loading voice...')
                  : isPlayingAudio
                  ? (isAr ? 'إيقاف الاستماع' : 'Stop Listening')
                  : (isAr ? 'استمع للمقال' : 'Listen to Article')}
              </span>
            </button>

            {/* TTS Screen Reader for the Blind Button (opens & auto-reads current article in Arabic) */}
            <button
              type="button"
              onClick={() => {
                speechControllerRef.current?.stop();
                setIsPlayingAudio(false);
                window.dispatchEvent(
                  new CustomEvent('open-blind-screen-reader', {
                    detail: { autoReadArticle: true, article },
                  })
                );
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-900 dark:text-amber-300 border border-amber-500/40 hover:bg-amber-500/25 transition-all cursor-pointer shadow-xs"
              title={isAr ? 'قارئ الشاشة للمكفوفين مع وصف الصور والألوان' : 'Blind Screen Reader & Visuals'}
            >
              <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
              <span>{isAr ? 'قارئ المكفوفين ووصف الصور' : 'Blind Reader & Visuals'}</span>
            </button>

            {/* Like Button */}
            <button
              type="button"
              onClick={handleLike}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                hasLiked
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 border border-rose-200'
                  : 'bg-[#F8F2E9] dark:bg-zinc-800 text-stone-700 dark:text-stone-300 border border-[#D8CBB8] dark:border-zinc-700 hover:text-rose-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${hasLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span>{article.likes || 0}</span>
            </button>
          </div>
        </div>

        {audioError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{audioError}</span>
          </div>
        )}
      </div>

      {/* Article Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-lg bg-gradient-to-r from-black via-zinc-700 to-black text-white text-xs font-bold shadow-xs">
            {article.category}
          </span>
          {article.isAutoPublished && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 shadow-xs">
              <Zap className="w-3.5 h-3.5" />
              {isAr ? 'نشر آلي 24h' : '24h Auto-Published'}
            </span>
          )}
          {(article.rewrittenByAi || article.seoScore) && (
            <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-black via-zinc-800 to-black text-white text-xs font-bold flex items-center gap-1.5 shadow-xs border border-zinc-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{isAr ? `معايير السيو (SEO ${article.seoScore || 97}%)` : `SEO (${article.seoScore || 97}%)`}</span>
            </span>
          )}
          {article.adSenseCompliant && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
              <span>{isAr ? 'متوافق مع معايير AdSense' : 'AdSense Compliant'}</span>
            </span>
          )}
          {article.focusKeyword && (
            <span className="px-2.5 py-1 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 text-stone-800 dark:text-stone-300 text-xs font-medium border border-[#D8CBB8] dark:border-zinc-700">
              {isAr ? `الكلمة المفتاحية: ${article.focusKeyword}` : `Focus: ${article.focusKeyword}`}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-zinc-900 dark:text-white leading-tight">
          {article.title}
        </h1>

        <p className="text-sm sm:text-lg text-stone-700 dark:text-stone-300 leading-relaxed font-normal border-s-4 border-zinc-800 dark:border-zinc-500 ps-4 italic">
          {article.excerpt}
        </p>

        {/* Author Byline & Meta */}
        <div className="pt-4 border-t border-[#D8CBB8] dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-600 dark:text-stone-400">
          <AuthorBadge
            name={article?.author?.name || (article as any)?.authorName || settings?.authorName || 'استاذ : سيد عوض'}
            avatar={article?.author?.avatar || ''}
            size="md"
            showRole={true}
            showAuthorLabel={true}
            prefix={isAr ? 'كاتب المقال هو:' : 'Article Author:'}
            role={article?.author?.role || (article as any)?.authorRole || 'استشاري الديكور والتشطيبات'}
          />

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(article.publishedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {article.readingTime} {isAr ? 'دقائق قراءة' : 'min read'}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {realViews} {isAr ? 'مشاهدة' : 'views'}
            </span>
          </div>
        </div>
      </header>

      {/* Featured Hero Image */}
      <div className="relative aspect-16/9 rounded-3xl overflow-hidden bg-zinc-900 shadow-xl border border-[#D8CBB8] dark:border-zinc-800">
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
          className="w-full h-full object-cover"
        />
      </div>

      {/* Architectural Spec Sheet Card (بطاقة المواصفات الهندسية للبند) */}
      {(atelierSpec || h2Headings.length > 1) && (
        <section className="rounded-3xl bg-gradient-to-br from-black via-zinc-900 to-black text-white p-5 sm:p-7 border border-zinc-700 shadow-xl space-y-5">
          {atelierSpec && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Compass className="w-5 h-5 text-amber-300" />
                  <h2 className="font-black text-sm sm:text-base text-white">
                    {isAr ? 'بطاقة المواصفات الهندسية للبند' : 'Architectural Specification Card'}
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 border border-zinc-600 text-amber-300 text-[11px] font-bold">
                  {atelierSpec.phase}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-zinc-800/80 border border-zinc-700/70 space-y-1">
                  <span className="text-stone-400 flex items-center gap-1 text-[11px]">
                    <Layers className="w-3.5 h-3.5 text-amber-300" />
                    {isAr ? 'نوع الفراغ' : 'Space Type'}
                  </span>
                  <strong className="text-white block">{atelierSpec.spaceType}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-zinc-800/80 border border-zinc-700/70 space-y-1">
                  <span className="text-stone-400 flex items-center gap-1 text-[11px]">
                    <Coins className="w-3.5 h-3.5 text-amber-300" />
                    {isAr ? 'الفئة والميزانية' : 'Budget Tier'}
                  </span>
                  <strong className="text-white block">{atelierSpec.budgetTier}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-zinc-800/80 border border-zinc-700/70 space-y-1">
                  <span className="text-stone-400 flex items-center gap-1 text-[11px]">
                    <Clock3 className="w-3.5 h-3.5 text-amber-300" />
                    {isAr ? 'المدة القياسية' : 'Duration'}
                  </span>
                  <strong className="text-white block">{atelierSpec.duration}</strong>
                </div>
                <div className="p-3 rounded-2xl bg-zinc-800/80 border border-zinc-700/70 space-y-1">
                  <span className="text-stone-400 flex items-center gap-1 text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    {isAr ? 'التعقيد الفني' : 'Complexity'}
                  </span>
                  <strong className="text-white block">{atelierSpec.complexity}</strong>
                </div>
              </div>

              {atelierSpec.materials && atelierSpec.materials.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-stone-400 font-semibold me-1">
                    {isAr ? 'الخامات المعتمدة:' : 'Approved Materials:'}
                  </span>
                  {atelierSpec.materials.map((mat: string, i: number) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-stone-200 font-medium"
                    >
                      {mat}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}

          {h2Headings.length > 1 && (
            <div className="pt-2 border-t border-zinc-800/80 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-stone-400">
                <ListChecks className="w-3.5 h-3.5 text-amber-300" />
                <span>{isAr ? 'الانتقال السريع لأقسام الملف الهندسي:' : 'Quick Section Navigation:'}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {h2Headings.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(h.id);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700 text-stone-200 hover:text-amber-300 text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    {h.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Article Body Content */}
      <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-4 sm:p-12 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs overflow-hidden">
        {/* Ad Slot 3: Article Top Smart Ad Banner (الثالث في أول المقالات) */}
        {settings.ads?.enabled && settings.ads.articleTop?.enabled && (
          <div className="pb-6">
            <SmartAdBanner
              config={settings.ads.articleTop}
              placement="articleTop"
              isAr={isAr}
            />
          </div>
        )}

        <div className="space-y-4 break-words">
          {renderFormattedContent(article.content)}
        </div>

        {/* Tags */}
        <div className="pt-8 mt-8 border-t border-[#D8CBB8]/60 dark:border-zinc-800 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-stone-500">{isAr ? 'الوسوم:' : 'Tags:'}</span>
          {(Array.isArray(article.tags) ? article.tags : []).map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 text-stone-800 dark:text-stone-300 text-xs font-medium border border-[#D8CBB8]/70 dark:border-zinc-700"
            >
              #{tag}
            </span>
          ))}
        </div>

        {/* Share Bar */}
        <div className="pt-6 mt-6 border-t border-[#D8CBB8]/60 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-bold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
            <Share2 className="w-4 h-4 text-zinc-800 dark:text-stone-200" />
            {isAr ? 'شارك المقال مع أصدقائك:' : 'Share this article:'}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-zinc-900 hover:text-white transition-colors"
              title="Share on X"
            >
              <Twitter className="w-4 h-4" />
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-zinc-900 hover:text-white transition-colors"
              title="Share on Facebook"
            >
              <Facebook className="w-4 h-4" />
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-zinc-900 hover:text-white transition-colors"
              title="Share on LinkedIn"
            >
              <Linkedin className="w-4 h-4" />
            </a>
            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' ' + window.location.href)}`}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-emerald-600 hover:text-white transition-colors"
              title="Share on WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
            <button
              onClick={handleCopyLink}
              className="p-2 rounded-lg bg-[#EADFD0] dark:bg-zinc-800 hover:bg-[#DFD2BF] dark:hover:bg-zinc-700 transition-colors flex items-center gap-1 text-xs"
              title="Copy Link"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </button>

            {/* Dedicated Share Button */}
            <button
              onClick={() => setIsBroadcastModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-black/25 transition-all sm:ms-2"
              title={isAr ? 'مشاركة رابط المقال' : 'Share Article Link'}
            >
              <Share2 className="w-3.5 h-3.5 text-white" />
              <span>{isAr ? 'مشاركة المقال' : 'Share Article'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Ad Slot 5: Article Bottom Smart Ad Banner (الخامس أسفل المقال أو الصفحات) */}
      {settings.ads?.enabled && settings.ads.articleBottom?.enabled && (
        <div className="py-2">
          <SmartAdBanner
            config={settings.ads.articleBottom}
            placement="articleBottom"
            isAr={isAr}
          />
        </div>
      )}

      {/* Google Maps Location Context (E-E-A-T & Geographic Consultation Card) */}
      {article.googleMapsLocation && (
        <div className="bg-[#EADFD0] dark:bg-zinc-900 rounded-3xl p-6 sm:p-7 border border-[#D8CBB8] dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  {isAr ? 'نطاق المعاينة والموقع الجغرافي المعتمد' : 'Field Inspection & Map Location'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-900 dark:bg-zinc-800 text-white text-[10px] font-semibold">
                  Google Maps
                </span>
              </div>
              <h4 className="font-bold text-sm sm:text-base text-zinc-900 dark:text-white">
                {article.googleMapsLocation.fullAddress || article.googleMapsLocation.area || article.googleMapsLocation.city}
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400 max-w-xl">
                {isAr
                  ? 'موقع تنفيذ وتطبيق تشطيبات الديكور والدهانات المذكورة في هذا المقال، ومتاح طلب معاينة هندسية ميدانية مع استاذ : سيد عوض.'
                  : 'Site location for decor consultations and engineering inspections.'}
              </p>
            </div>
          </div>

          {article.googleMapsLocation.mapUrl && (
            <a
              href={article.googleMapsLocation.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-black/25 shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isAr ? 'عرض الموقع على خرائط Google' : 'View on Google Maps'}</span>
            </a>
          )}
        </div>
      )}

      {/* Author Bio Box */}
      <div className="bg-[#EADFD0] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-[#D8CBB8] dark:border-zinc-800 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <AuthorBadge
          name={settings.authorName}
          avatar=""
          size="xl"
          showRole={false}
        />
        <div className="space-y-2 text-center sm:text-start flex-1">
          <span className="text-xs text-amber-800 dark:text-amber-400 font-bold uppercase tracking-wider">
            {isAr ? 'عن المدير الفني ومستشار التشطيب المعماري' : 'About the Technical Director & Architectural Consultant'}
          </span>
          <h3 className="text-base font-bold text-zinc-900 dark:text-white">
            {settings.authorName}
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed max-w-xl">
            {settings.authorBio}
          </p>
        </div>
      </div>

      {/* Official Animated Coin & Follow Blog Widget */}
      <HadaryCoinFollowWidget variant="hero" ownerName={settings.authorName} isAr={isAr} />

      {/* Interactive Comments Section */}
      <section className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-4 sm:p-10 border border-[#D8CBB8] dark:border-zinc-800 shadow-xs space-y-8">
        <div className="flex items-center justify-between border-b border-[#D8CBB8]/60 dark:border-zinc-800 pb-4">
          <h3 className="font-bold text-lg text-zinc-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-zinc-800 dark:text-amber-400" />
            <span>{isAr ? 'التعليقات والمناقشات' : 'Comments & Discussion'}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#EADFD0] dark:bg-zinc-800 text-stone-700 dark:text-stone-300">
              {Array.isArray(article.comments) ? article.comments.length : 0}
            </span>
          </h3>
        </div>

        {/* Existing Comments List */}
        {!Array.isArray(article.comments) || article.comments.length === 0 ? (
          <div className="text-center py-8 text-xs text-stone-500">
            {isAr ? 'كن أول من يعلق على هذا المقال ويشارك برأيه!' : 'Be the first to share your feedback!'}
          </div>
        ) : (
          <div className="space-y-4">
            {article.comments.map((comment) => (
              <div
                key={comment.id}
                className="p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700/60 flex items-start gap-3"
              >
                {comment.avatar ? (
                  <img
                    src={comment.avatar}
                    alt={comment.author}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-black via-zinc-700 to-black text-white font-black text-xs flex items-center justify-center shrink-0 border border-zinc-600">
                    {(comment.author || 'ز').trim().charAt(0)}
                  </div>
                )}
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-zinc-900 dark:text-white">
                      {comment.author}
                    </span>
                    <span className="text-[11px] text-stone-500">{comment.createdAt}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                    {comment.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add New Comment Form */}
        <form onSubmit={handleSubmitComment} className="pt-4 border-t border-[#D8CBB8]/60 dark:border-zinc-800 space-y-4">
          <h4 className="font-bold text-sm text-zinc-900 dark:text-white">
            {isAr ? 'أضف تعليقك الآن' : 'Leave a Comment'}
          </h4>

          {commentSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{isAr ? 'تم حفظ وإضافة تعليقك بنجاح! شكراً لمشاركتك القيّمة في النقاش.' : 'Comment saved and published successfully!'}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={commentAuthor}
              onChange={(e) => setCommentAuthor(e.target.value)}
              placeholder={isAr ? 'اسمك الكريم...' : 'Your name...'}
              className="text-xs sm:text-sm p-3 rounded-xl bg-[#EADFD0] dark:bg-zinc-800 border border-[#D8CBB8] dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-zinc-700"
            />
          </div>

          <textarea
            required
            rows={3}
            value={commentContent}
            onChange={(e) => setCommentContent(e.target.value)}
            placeholder={isAr ? 'اكتب رأيك أو استفسارك حول المقال...' : 'Write your comment or thoughts...'}
            className="w-full text-xs sm:text-sm p-3 rounded-xl bg-[#EADFD0] dark:bg-zinc-800 border border-[#D8CBB8] dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-stone-500 focus:outline-none focus:ring-2 focus:ring-zinc-700"
          />

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs shadow-md shadow-black/25 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isAr ? 'إرسال وحفظ التعليق' : 'Post & Save Comment'}</span>
          </button>
        </form>
      </section>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="space-y-4 pt-6">
          <h3 className="font-bold text-lg text-zinc-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            {isAr ? 'مقالات ذات صلة قد تهمك' : 'Related Articles'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {relatedArticles.map((rel) => (
              <div
                key={rel.id}
                onClick={() => onSelectArticle(rel)}
                className="group bg-[#F8F2E9] dark:bg-zinc-900 rounded-2xl p-4 border border-[#D8CBB8] dark:border-zinc-800 hover:border-zinc-700 dark:hover:border-zinc-500 shadow-xs cursor-pointer space-y-3 transition-all"
              >
                <div className="aspect-16/10 rounded-xl overflow-hidden bg-zinc-900">
                  <img
                    src={rel.featuredImage}
                    alt={rel.title}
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
                <h4 className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-white group-hover:text-stone-700 dark:group-hover:text-amber-300 line-clamp-2 leading-snug">
                  {rel.title}
                </h4>
                <span className="text-[10px] text-stone-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {rel.readingTime} {isAr ? 'دقائق' : 'mins'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Return To Home Navigation Card */}
      <section className="bg-gradient-to-br from-black via-zinc-800 to-black rounded-3xl p-6 sm:p-8 text-white text-center space-y-4 border border-zinc-700/70 shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-zinc-800/90 text-amber-300 flex items-center justify-center mx-auto border border-zinc-600/60">
          <Home className="w-6 h-6" />
        </div>
        <h3 className="text-xl sm:text-2xl font-black">
          {isAr ? 'استكشف المزيد من ملفات المواصفات والأدلة الهندسية' : 'Explore More Architectural Finishing Dossiers'}
        </h3>
        <p className="text-xs sm:text-sm text-stone-300 max-w-lg mx-auto leading-relaxed">
          {isAr
            ? `تفضل بالرجوع إلى واجهة استوديو الرياض المعماري لاستعراض كافة بنود التشطيب المتكامل بإشراف «${settings.authorName || 'استاذ : سيد عوض'}».`
            : 'Return to Al-Riyadh Architectural Studio to browse all interior finishing technical specifications.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-black/30 border border-zinc-600/50 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{isAr ? 'العودة إلى واجهة الاستوديو الرئيسية' : 'Back to Studio Home'}</span>
          </button>
        </div>
      </section>


      {/* Social Broadcast Modal under delegation */}
      {isBroadcastModalOpen && (
        <SocialBroadcastModal
          isOpen={isBroadcastModalOpen}
          onClose={() => setIsBroadcastModalOpen(false)}
          article={article}
          settings={settings}
          onBroadcastComplete={(item) => {
            if (onBroadcastComplete) {
              onBroadcastComplete(item);
            }
          }}
        />
      )}
    </article>
  );
};
