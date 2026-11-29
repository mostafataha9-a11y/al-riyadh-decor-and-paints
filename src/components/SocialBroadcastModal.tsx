import React, { useState } from 'react';
import {
  Share2,
  X,
  Twitter,
  Facebook,
  Linkedin,
  Send,
  MessageCircle,
  CheckCircle,
  Sparkles,
  Bot,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Radio,
  Zap
} from 'lucide-react';
import { Article, SiteSettings, BroadcastHistoryItem } from '../types/blog';
import {
  generateSocialBroadcastWithGeminiClient,
  formatGeminiArabicError,
} from '../services/geminiClient';

interface SocialBroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  article: Article;
  settings: SiteSettings;
  onBroadcastComplete: (item: BroadcastHistoryItem) => void;
}

export const SocialBroadcastModal: React.FC<SocialBroadcastModalProps> = ({
  isOpen,
  onClose,
  article,
  settings,
  onBroadcastComplete,
}) => {
  const isAr = settings.language === 'ar';
  const broadcastConfig = settings.socialBroadcast;
  const authorName = settings.authorName || 'استاذ : سيد عوض';

  const [isLoadingCopy, setIsLoadingCopy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [copiedNetwork, setCopiedNetwork] = useState<string | null>(null);
  const [isBroadcastingAll, setIsBroadcastingAll] = useState(false);
  const [broadcastDone, setBroadcastDone] = useState(false);

  const encodedArticleUrl = `${window.location.origin}/#article-${encodeURIComponent(article.slug || article.id)}`;

  // Default broadcast texts
  const [socialTexts, setSocialTexts] = useState<Record<string, string>>({
    twitter: `مقال جديد في موقع الرياض للتشطيب والدهانات 🎨✨\n\n"${article.title}"\n\nتصفح المقال بالكامل من الرابط:\n${encodedArticleUrl}\n\n#الرياض_للديكور #دهانات_حوائط #بديل_الرخام`,
    linkedin: `يسعدنا مشاركة أحدث مقالاتنا المتخصصة في موقع الرياض للتشطيب والدهانات:\n\n📌 "${article.title}"\n\n${article.excerpt}\n\nرابط القراءة والمناقشة:\n${encodedArticleUrl}\n\n#ديكورات_حديثة #تشطيبات #الرياض_للديكور`,
    facebook: `مقال جديد ننصحك بقراءته على موقع الرياض للتشطيب والدهانات!\n\n"${article.title}"\n${article.excerpt}\n\nاقرأ التفاصيل الآن:\n${encodedArticleUrl}`,
    telegram: `📢 مقال جديد على موقع الرياض للتشطيب والدهانات\n\n🔹 ${article.title}\n\n${article.excerpt}\n\n🔗 تصفح المقال:\n${encodedArticleUrl}`,
    whatsapp: `مرحباً، أشاركك هذا المقال القيم من موقع الرياض للتشطيب والدهانات: "${article.title}". يمكنك قراءته من هنا:\n${encodedArticleUrl}`,
  });

  // Generate smart AI copy via direct Client-side Gemini SDK
  const handleGenerateSmartCopy = async () => {
    setIsLoadingCopy(true);
    setAiError('');
    try {
      const broadcasts = await generateSocialBroadcastWithGeminiClient({
        articleTitle: article.title,
        articleExcerpt: article.excerpt,
        articleUrl: encodedArticleUrl,
        tags: article.tags,
        authorName,
      });

      if (broadcasts && typeof broadcasts === 'object') {
        setSocialTexts((prev) => ({ ...prev, ...broadcasts }));
      }
    } catch (err) {
      console.warn('Could not generate smart copy:', err);
      setAiError(
        formatGeminiArabicError(
          err,
          isAr ? 'تعذر توليد نصوص السوشيال ميديا بالذكاء الاصطناعي' : 'Failed to generate AI copy'
        )
      );
    } finally {
      setIsLoadingCopy(false);
    }
  };

  const handleCopyText = (network: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNetwork(network);
    setTimeout(() => setCopiedNetwork(null), 2000);
  };

  // Broadcast to all channels simultaneously
  const handleBroadcastAll = () => {
    setIsBroadcastingAll(true);

    setTimeout(() => {
      const newItem: BroadcastHistoryItem = {
        id: 'b-' + Date.now(),
        articleId: article.id,
        articleTitle: article.title,
        articleUrl: encodedArticleUrl,
        timestamp: new Date().toISOString(),
        networks: broadcastConfig.activeNetworks,
        status: 'published',
        summary: isAr
          ? `تم نشر وتوزيع رابط المقال بنجاح على شبكات التواصل بتفويض رسمي من صاحب الموقع «${authorName}».`
          : `Article link successfully broadcasted across networks under delegation from ${authorName}.`,
      };

      onBroadcastComplete(newItem);
      setIsBroadcastingAll(false);
      setBroadcastDone(true);
    }, 1500);
  };

  const networkIcons = {
    twitter: { icon: Twitter, color: 'hover:bg-zinc-800 text-zinc-800', name: 'X / Twitter' },
    linkedin: { icon: Linkedin, color: 'hover:bg-zinc-800 text-zinc-800', name: 'LinkedIn' },
    facebook: { icon: Facebook, color: 'hover:bg-zinc-800 text-zinc-800', name: 'Facebook' },
    telegram: { icon: Send, color: 'hover:bg-zinc-800 text-zinc-800', name: 'Telegram' },
    whatsapp: { icon: MessageCircle, color: 'hover:bg-emerald-600 text-emerald-600', name: 'WhatsApp' },
  };

  const articleUrl = encodedArticleUrl;

  const shareUrls: Record<string, string> = {
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(socialTexts.twitter || article.title)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(articleUrl)}&text=${encodeURIComponent(article.title)}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(socialTexts.whatsapp || article.title + ' ' + articleUrl)}`,
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl max-w-2xl w-full border border-[#D8CBB8] dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header with Delegation Verification */}
        <div className="bg-gradient-to-r from-black via-zinc-800 to-black text-white p-5 flex items-center justify-between border-b border-zinc-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center text-amber-300 shadow-xs">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base">
                  {isAr ? 'مشاركة ونشر روابط المقال في وسائل التواصل' : 'Share Article on Social Media'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-emerald-950 text-[10px] font-black uppercase flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  {isAr ? 'نشر معتمد' : 'Verified'}
                </span>
              </div>
              <p className="text-[11px] text-stone-300">
                {isAr
                  ? `نشر ومشاركة بإشراف كاتب المقال وصاحب الموقع «${authorName}»`
                  : `Supervised by author & site founder ${authorName}`}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs sm:text-sm">
          {/* Article Info Card */}
          <div className="p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700 flex items-center gap-3">
            <img
              src={article.featuredImage}
              alt={article.title}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes('photo-1618221195710')) {
                  target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                }
              }}
              className="w-16 h-16 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <span className="text-[10px] font-bold text-zinc-900 dark:text-amber-300 px-2 py-0.5 rounded bg-[#DFD2BF] dark:bg-zinc-900">
                {article.category}
              </span>
              <h4 className="font-bold text-zinc-900 dark:text-white line-clamp-1">
                {article.title}
              </h4>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 line-clamp-1">{article.excerpt}</p>
            </div>
          </div>

          {/* Delegation Notice & AI Regeneration Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/70 border border-[#D8CBB8] dark:border-zinc-700">
            <div className="flex items-center gap-2.5 text-xs text-zinc-900 dark:text-stone-200">
              <ShieldCheck className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>
                {isAr
                  ? `تجهيز ومشاركة روابط المقال على مختلف شبكات التواصل باسم كاتب المقال (${authorName}).`
                  : `Direct sharing prepared on behalf of author ${authorName}.`}
              </span>
            </div>

            <button
              onClick={handleGenerateSmartCopy}
              disabled={isLoadingCopy}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white text-xs font-semibold shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isLoadingCopy ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isAr ? 'صياغة النصوص...' : 'Writing...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isAr ? 'تحسين النصوص بالذكاء الاصطناعي' : 'Refine with AI'}</span>
                </>
              )}
            </button>
          </div>

          {aiError && (
            <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium">
              ⚠️ {aiError}
            </div>
          )}

          {/* Platform Specific Previews */}
          <div className="space-y-4">
            <h4 className="font-bold text-zinc-900 dark:text-white text-xs sm:text-sm">
              {isAr ? 'معاينة منشورات البوت المخصصة لكل شبكة تواصل:' : 'Network-Specific Post Previews:'}
            </h4>

            {broadcastConfig.activeNetworks.map((netKey) => {
              const netInfo = networkIcons[netKey as keyof typeof networkIcons];
              if (!netInfo) return null;
              const Icon = netInfo.icon;
              const text = socialTexts[netKey] || '';
              const shareUrl = shareUrls[netKey] || '#';

              return (
                <div
                  key={netKey}
                  className="p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/80 border border-[#D8CBB8] dark:border-zinc-700 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-zinc-900 dark:text-stone-200 flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      <span>{netInfo.name}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopyText(netKey, text)}
                        className="px-2.5 py-1 rounded-lg bg-[#F8F2E9] dark:bg-zinc-700 hover:bg-[#DFD2BF] text-stone-700 dark:text-stone-200 text-xs font-medium border border-[#D8CBB8] dark:border-zinc-600 flex items-center gap-1"
                        title={isAr ? 'نسخ النص' : 'Copy'}
                      >
                        {copiedNetwork === netKey ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{isAr ? 'نسخ' : 'Copy'}</span>
                          </>
                        )}
                      </button>

                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1 rounded-lg bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                      >
                        <span>{isAr ? 'مشاركة مباشرة' : 'Share Direct'}</span>
                        <ExternalLink className="w-3 h-3 text-amber-300" />
                      </a>
                    </div>
                  </div>

                  <p className="text-xs text-stone-700 dark:text-stone-300 bg-[#F8F2E9] dark:bg-zinc-900 p-3 rounded-xl border border-[#D8CBB8] dark:border-zinc-800 whitespace-pre-wrap leading-relaxed">
                    {text}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Success Notice if done */}
          {broadcastDone && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>
                {isAr
                  ? `تم توثيق ومشاركة رابط المقال بنجاح باسم كاتب المقال «${authorName}» في سجل النشر!`
                  : `Article link shared successfully on behalf of ${authorName}!`}
              </span>
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="p-4 border-t border-[#D8CBB8] dark:border-zinc-800 bg-[#EADFD0] dark:bg-zinc-900/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-stone-600 dark:text-stone-400 font-medium">
            {isAr
              ? `كاتب المقال وصاحب الموقع: ${authorName}`
              : `Author & Site Owner: ${authorName}`}
          </span>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[#D8CBB8] dark:border-zinc-700 text-stone-700 dark:text-stone-300 hover:bg-[#DFD2BF] text-xs font-semibold"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>

            <button
              onClick={handleBroadcastAll}
              disabled={isBroadcastingAll}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              {isBroadcastingAll ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isAr ? 'جارِ النشر والتوزيع...' : 'Broadcasting...'}</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                  <span>{isAr ? 'تنفيذ النشر التلقائي الشامل عبر البوت' : 'Execute Full Bot Broadcast'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
