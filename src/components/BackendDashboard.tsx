import React, { useState, useEffect } from 'react';
import {
  Settings,
  Sparkles,
  Edit3,
  Clock,
  Share2,
  FileText,
  Users,
  ShieldCheck,
  LogOut,
  ArrowRight,
  ArrowLeft,
  Eye,
  Trash2,
  Plus,
  CheckCircle2,
  LayoutDashboard,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Bot,
  Calculator,
  Tv,
  AlertTriangle,
  X,
  Check,
  BarChart3,
  KeyRound,
  Mail,
  Lock,
  Power,
  Zap
} from 'lucide-react';
import { Article, SiteSettings, BackendSubTab, AdminUser, BroadcastHistoryItem } from '../types/blog';
import { AuthorBadge } from './AuthorBadge';
import { SettingsView } from './SettingsView';
import { SmartArticleCreator } from './SmartArticleCreator';
import { ManualArticleCreator } from './ManualArticleCreator';
import { AutoPublishDashboard } from './AutoPublishDashboard';
import { SocialBroadcastModal } from './SocialBroadcastModal';
import { ContractorNotebook } from './ContractorNotebook';
import { SocialPublishingBotDashboard } from './SocialPublishingBotDashboard';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { AdminSecurityView } from './AdminSecurityView';
import { fetchWithAuth, isJsonResponse } from '../utils/apiAuth';

interface BackendDashboardProps {
  settings: SiteSettings;
  onUpdateSettings: (newSettings: SiteSettings) => void;
  articles: Article[];
  onPublishArticle: (article: Article) => Promise<any> | void;
  onDeleteArticle: (articleId: string) => void;
  onPurgeAllArticles?: () => Promise<void> | void;
  onViewArticle: (article: Article) => void;
  onResetData: () => void;
  onImportArticles: (articles: Article[]) => void;
  currentUser: AdminUser;
  onLogout: () => void;
  onExitToFrontend: () => void;
  onBroadcastComplete: (item: BroadcastHistoryItem) => void;
}

export const BackendDashboard: React.FC<BackendDashboardProps> = ({
  settings,
  onUpdateSettings,
  articles,
  onPublishArticle,
  onDeleteArticle,
  onPurgeAllArticles,
  onViewArticle,
  onResetData,
  onImportArticles,
  currentUser,
  onLogout,
  onExitToFrontend,
  onBroadcastComplete,
}) => {
  const isAr = settings.language === 'ar';
  const ownerName = settings.authorName || 'استاذ : سيد عوض';

  const [activeSubTab, setActiveSubTab] = useState<BackendSubTab>('settings');
  const [selectedArticleForBroadcast, setSelectedArticleForBroadcast] = useState<Article | null>(null);

  // In-app deletion dialog states (safe inside iframes, zero reliance on window.confirm)
  const [articleToDelete, setArticleToDelete] = useState<Article | null>(null);
  const [isPurgeAllModalOpen, setIsPurgeAllModalOpen] = useState(false);
  const [isPurgingAll, setIsPurgingAll] = useState(false);
  const [supervisorToDelete, setSupervisorToDelete] = useState<any | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleConfirmDeleteArticle = () => {
    if (!articleToDelete) return;
    const title = articleToDelete.title;
    onDeleteArticle(articleToDelete.id);
    setArticleToDelete(null);
    triggerToast(isAr ? `تم حذف ملف «${title}» بنجاح من الاستوديو!` : `Spec dossier deleted successfully!`);
  };

  const handleConfirmPurgeAll = async () => {
    if (!onPurgeAllArticles) {
      setIsPurgeAllModalOpen(false);
      return;
    }
    setIsPurgingAll(true);
    try {
      await onPurgeAllArticles();
      setIsPurgeAllModalOpen(false);
      triggerToast(isAr ? 'تم حذف جميع المقالات والملفات السابقة نهائياً من الموقع وقاعدة البيانات!' : 'All articles permanently purged!');
    } catch {
      triggerToast(isAr ? 'حدث خطأ أثناء حذف المقالات.' : 'Failed to purge articles.');
    } finally {
      setIsPurgingAll(false);
    }
  };

  const handleToggleAutoPublish = async () => {
    const newEnabled = !settings.autoPublish?.enabled;
    const updatedSettings = {
      ...settings,
      autoPublish: {
        ...settings.autoPublish,
        enabled: newEnabled,
      },
    };
    onUpdateSettings(updatedSettings);
    try {
      await fetchWithAuth('/api/db/settings', {
        method: 'POST',
        body: JSON.stringify(updatedSettings),
      });
      triggerToast(
        newEnabled
          ? (isAr ? 'تم تفعيل النشر التلقائي كل 24 ساعة بنجاح!' : '24h Auto-Publish Enabled!')
          : (isAr ? 'تم تعطيل النشر التلقائي كل 24 ساعة بنجاح!' : '24h Auto-Publish Disabled!')
      );
    } catch (e) {
      console.warn('Failed to toggle autoPublish:', e);
    }
  };

  const handleConfirmDeleteSupervisor = async () => {
    if (!supervisorToDelete) return;
    const name = supervisorToDelete.name;
    const updated = supervisors.filter((s) => s.id !== supervisorToDelete.id);
    setSupervisors(updated);
    try {
      localStorage.setItem('alpha_decor_supervisors_v2', JSON.stringify(updated));
      await fetchWithAuth('/api/admin/supervisors', {
        method: 'POST',
        body: JSON.stringify({ supervisors: updated }),
      });
    } catch {}
    setSupervisorToDelete(null);
    triggerToast(isAr ? `تم حذف المشرف «${name}» بنجاح!` : `Supervisor deleted successfully!`);
  };

  // Supervisors state: strictly only owner Sayed Awad + authorized supervisors
  const [supervisors, setSupervisors] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('alpha_decor_supervisors_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        const filtered = parsed.filter(
          (s: any) => s.isOwner || (s.name !== 'مهندس أحمد كمال' && s.name !== 'Ahmed Kamal' && s.name !== 'سارة المنصوري' && s.name !== 'Sarah Mansour')
        );
        if (filtered.length > 0) return filtered;
      }
    } catch (e) {
      console.warn('Failed to parse supervisors:', e);
    }
    return [
      {
        id: 'sup-1',
        name: ownerName,
        role: isAr ? 'صاحب الموقع والمدير العام' : 'Site Owner & General Lead',
        email: 'mahmoudahmedhessien032@gmail.com',
        googleEmail: 'mahmoudahmedhessien032@gmail.com',
        isOwner: true,
        permissions: isAr ? 'كافة الصلاحيات (تحكم كامل)' : 'Full Admin Privileges',
      },
    ];
  });

  // Sync supervisors from database
  useEffect(() => {
    fetchWithAuth('/api/admin/supervisors')
      .then((res) => (res.ok && isJsonResponse(res) ? res.json() : null))
      .then((data) => {
        if (data?.supervisors && Array.isArray(data.supervisors) && data.supervisors.length > 0) {
          setSupervisors(data.supervisors);
        }
      })
      .catch((err) => console.warn('Could not sync supervisors from DB:', err));
  }, []);

  const [newSupervisorName, setNewSupervisorName] = useState('');
  const [newSupervisorRole, setNewSupervisorRole] = useState('');
  const [newSupervisorGoogleEmail, setNewSupervisorGoogleEmail] = useState('');
  const [showAddSupervisor, setShowAddSupervisor] = useState(false);

  const handleDeleteSupervisor = (supId: string) => {
    const target = supervisors.find((s) => s.id === supId);
    if (target) {
      setSupervisorToDelete(target);
    }
  };

  const handleAddSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupervisorName.trim()) return;

    const email = newSupervisorGoogleEmail.trim() || `${newSupervisorName.trim().toLowerCase().replace(/\s+/g, '')}@gmail.com`;

    const newSup = {
      id: 'sup-' + Date.now(),
      name: newSupervisorName.trim(),
      role: newSupervisorRole.trim() || (isAr ? 'مشرف معتمد' : 'Authorized Supervisor'),
      email: email,
      googleEmail: email,
      isOwner: false,
      permissions: isAr ? 'تحرير ونشر المقالات' : 'Edit & Publish Articles',
    };

    const updated = [...supervisors, newSup];
    setSupervisors(updated);
    try {
      localStorage.setItem('alpha_decor_supervisors_v2', JSON.stringify(updated));
      await fetchWithAuth('/api/admin/supervisors', {
        method: 'POST',
        body: JSON.stringify({ supervisors: updated }),
      });
    } catch (err) {
      console.warn('Failed to sync supervisor with server:', err);
    }
    setNewSupervisorName('');
    setNewSupervisorRole('');
    setNewSupervisorGoogleEmail('');
    setShowAddSupervisor(false);
    triggerToast(isAr ? `تمت إضافة المشرف «${newSupervisorName}» مع تفعيل تسجيل الدخول بحساب Google!` : 'Supervisor added with Google Sign-In!');
  };

  const isOwner = currentUser?.role === 'owner' || currentUser?.email === 'mahmoudahmedhessien032@gmail.com';

  // Supervisor security permission: strictly restricted to owner unless explicitly authorized
  const currentSup = supervisors.find(
    (s) => s.email === currentUser?.email || s.googleEmail === currentUser?.email || s.name === currentUser?.name
  );
  const hasSecurityPermission = isOwner || !!currentSup?.canManageAdminSecurity;

  const handleToggleSupervisorSecurityPermission = async (supId: string) => {
    if (!isOwner) return;
    const updated = supervisors.map((s) => {
      if (s.id === supId) {
        return { ...s, canManageAdminSecurity: !s.canManageAdminSecurity };
      }
      return s;
    });
    setSupervisors(updated);
    try {
      localStorage.setItem('alpha_decor_supervisors_v2', JSON.stringify(updated));
      await fetchWithAuth('/api/admin/supervisors', {
        method: 'POST',
        body: JSON.stringify({ supervisors: updated }),
      });
    } catch (e) {
      console.warn('Failed to update supervisor permission:', e);
    }
    triggerToast(isAr ? 'تم تحديث إذن الوصول لقسم الأدمن بنجاح!' : 'Permission updated!');
  };

  const baseNavItems: { id: BackendSubTab; labelAr: string; labelEn: string; icon: React.FC<{ className?: string }>; highlight?: boolean }[] = [
    { id: 'analytics' as BackendSubTab, labelAr: 'إحصائيات وزيارات الموقع والإعلانات', labelEn: 'Visits & Ads Analytics', icon: BarChart3, highlight: true },
    ...(hasSecurityPermission
      ? [{ id: 'admin-security' as BackendSubTab, labelAr: 'إعدادات الأدمن والمصادقة (Google & 2FA)', labelEn: 'Admin Profile & 2FA', icon: KeyRound, highlight: true }]
      : []),
    { id: 'settings', labelAr: 'إعدادات الموقع وتخصيص العرض', labelEn: 'General Settings', icon: Settings },
    { id: 'ads' as BackendSubTab, labelAr: 'الأكواد الإعلانية (5 مواضع ذكية)', labelEn: 'Smart Ad Codes (5 Slots)', icon: Tv, highlight: true },
    { id: 'manage-articles', labelAr: 'إدارة ملفات المواصفات والأدلة', labelEn: 'Manage Spec Dossiers', icon: FileText, highlight: true },
    { id: 'supervisors', labelAr: 'المشرفين وفريق العمل (حذف وإضافة)', labelEn: 'Supervisors & Team', icon: Users, highlight: true },
    { id: 'smart-creator', labelAr: 'استوديو المواصفات الذكي (AI)', labelEn: 'Atelier AI Studio', icon: Sparkles },
    { id: 'manual-creator', labelAr: 'بناء ملف مواصفات يدوي', labelEn: 'Modular Blueprint Builder', icon: Edit3 },
    { id: 'auto-publish', labelAr: 'محرك النشر التلقائي (24h)', labelEn: '24h Auto-Publisher', icon: Clock },
    { id: 'social-bot', labelAr: 'بوت نشر الروابط (كل 30 دقيقة)', labelEn: 'Social Link Bot (30m)', icon: Bot, highlight: true },
    { id: 'social-broadcast', labelAr: 'تفويض ونشر السوشيال ميديا', labelEn: 'Social Broadcast', icon: Share2 },
  ];

  // Directly insert "المفكرة والحسابات" into the dashboard navigation for the owner
  const navItems = isOwner
    ? [
        baseNavItems[0], // analytics
        baseNavItems[1], // admin-security (present for owner)
        baseNavItems[2], // settings
        baseNavItems[3], // ads
        { id: 'contractor-notebook' as BackendSubTab, labelAr: 'المفكرة والحسابات', labelEn: 'Notebook & Accounts', icon: Calculator, highlight: true },
        ...baseNavItems.slice(4),
      ]
    : baseNavItems;

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* Top Admin Banner */}
      <div className="bg-gradient-to-r from-black via-zinc-900 to-black text-white rounded-3xl p-4 sm:p-6 border border-zinc-800 shadow-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <AuthorBadge name={ownerName} size="md" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">
                {isAr ? 'مركز إدارة استوديو الرياض المعماري (الباك إند)' : 'Al-Riyadh Architectural Studio Backend'}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-stone-200 text-[10px] font-bold border border-zinc-700 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                {isAr ? 'منطقة المشرفين' : 'Admin Area'}
              </span>
            </div>
            <p className="text-xs text-stone-300">
              {isAr
                ? `مرحباً، ${currentUser?.name || ownerName} (${currentUser?.role === 'owner' ? 'صاحب الموقع' : 'مشرف معتمد'}) | صفحات الإدارة محجوبة عن الزوار`
                : `Logged in as ${currentUser?.name || ownerName} | Confidential back-office view`}
            </p>
          </div>
        </div>

        {/* Exit, 24h Auto-Publish Toggle & Logout Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Quick 24h Auto-Publish Toggle Button */}
          <button
            type="button"
            onClick={handleToggleAutoPublish}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-md ${
              settings.autoPublish?.enabled
                ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-900/40 border border-rose-400/40'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-900/40 border border-emerald-400/40'
            }`}
            title={settings.autoPublish?.enabled ? (isAr ? 'تعطيل النشر التلقائي الآلي' : 'Disable Auto-Publish') : (isAr ? 'تفعيل النشر التلقائي كل 24 ساعة' : 'Enable Auto-Publish')}
          >
            <Power className="w-3.5 h-3.5" />
            <span>
              {settings.autoPublish?.enabled
                ? isAr
                  ? 'تعطيل النشر التلقائي (24h)'
                  : 'Disable 24h Auto-Publish'
                : isAr
                ? 'تفعيل النشر التلقائي (24h)'
                : 'Enable 24h Auto-Publish'}
            </span>
          </button>

          <button
            onClick={onExitToFrontend}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs shadow-md shadow-black/25 border border-zinc-600 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isAr ? 'العودة لواجهة الزوار (الفرونت إند)' : 'Back to Public Frontend'}</span>
            {isAr ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onLogout}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-red-950/40 text-stone-300 hover:text-red-400 border border-zinc-700 transition-colors cursor-pointer"
            title={isAr ? 'تسجيل الخروج من الباك إند' : 'Logout'}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Backend Area: Sub-navigation Tabs + Active Module */}
      <div className="space-y-6">
        {/* Navigation Tabs Bar */}
        <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-2.5 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSubTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSubTab(item.id)}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-black via-zinc-700 to-black text-white shadow-md shadow-black/25'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-[#EADFD0] dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{isAr ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Tab: Analytics & Visits Dashboard (Visits, Per-Article Stats & Per-Ad Stats) */}
        {activeSubTab === 'analytics' && (
          <AnalyticsDashboard
            settings={settings}
            articles={articles}
            onNavigateToTab={(tab) => setActiveSubTab(tab)}
            onViewArticle={onViewArticle}
          />
        )}

        {/* Tab: Admin Profile, Google Sign-In & 2FA Configuration */}
        {activeSubTab === 'admin-security' && (
          hasSecurityPermission ? (
            <AdminSecurityView
              currentUser={currentUser}
              settings={settings}
              onUpdateAdminUser={(updatedUser) => {
                triggerToast(isAr ? 'تم تحديث بيانات حساب الأدمن بنجاح' : 'Admin profile updated successfully');
              }}
              onNavigateToSupervisors={() => setActiveSubTab('supervisors')}
            />
          ) : (
            <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-8 border border-[#D8CBB8] dark:border-zinc-800 text-center space-y-4 animate-in fade-in">
              <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 mx-auto flex items-center justify-center">
                <Lock className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-zinc-900 dark:text-white">
                {isAr ? 'قسم محجوب: يتطلب إذنًا صريحًا من صاحب الموقع' : 'Restricted: Permission Required'}
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 max-w-md mx-auto leading-relaxed">
                {isAr
                  ? `إعدادات الأدمن والبريد وتطبيقات المصادقة الثنائية (2FA) مخصصة حصرياً لصاحب الموقع «${ownerName}». المشرفون لا يمكنهم الاطلاع على هذا القسم إلا بإذن مباشر منه.`
                  : 'Access restricted to owner unless granted explicit permissions.'}
              </p>
              <button
                type="button"
                onClick={() => setActiveSubTab('analytics')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs cursor-pointer transition-colors"
              >
                {isAr ? 'العودة لصفحة الإحصائيات' : 'Back to Analytics'}
              </button>
            </div>
          )
        )}

        {/* Tab 1: General Settings (includes strict 3-10 articles pagination controller) */}
        {activeSubTab === 'settings' && (
          <SettingsView
            settings={settings}
            onSaveSettings={onUpdateSettings}
            articles={articles}
            onResetData={onResetData}
            onImportArticles={onImportArticles}
            currentUser={currentUser}
            initialTab="reading"
          />
        )}

        {/* Tab: Smart Ad Codes (5 Strategic Slots with AI Auto-Fitting) */}
        {activeSubTab === 'ads' && (
          <SettingsView
            settings={settings}
            onSaveSettings={onUpdateSettings}
            articles={articles}
            onResetData={onResetData}
            onImportArticles={onImportArticles}
            currentUser={currentUser}
            initialTab="ads"
          />
        )}

        {/* Tab: Contractor Accounts Notebook (Owner Only) */}
        {activeSubTab === 'contractor-notebook' && isOwner && (
          <ContractorNotebook currentUser={currentUser} settings={settings} />
        )}

        {/* Tab 2: Smart Article Creator (Images + captions + AI formatting) */}
        {activeSubTab === 'smart-creator' && (
          <SmartArticleCreator
            settings={settings}
            onPublishArticle={async (newArt) => {
              const res = await onPublishArticle(newArt);
              triggerToast(isAr ? `تم حفظ ونشر مقال «${newArt.title}» في صفحات المدونة بنجاح!` : `Article published to blog successfully!`);
              return res;
            }}
            onViewArticle={onViewArticle}
            onBroadcastComplete={onBroadcastComplete}
          />
        )}

        {/* Tab 3: Manual Article Creator */}
        {activeSubTab === 'manual-creator' && (
          <ManualArticleCreator
            settings={settings}
            onPublishArticle={async (newArt) => {
              const res = await onPublishArticle(newArt);
              const isDraft = newArt.status === 'draft';
              triggerToast(
                isDraft
                  ? (isAr ? `تم حفظ مسودة «${newArt.title}» في قاعدة البيانات بنجاح!` : `Draft "${newArt.title}" saved successfully!`)
                  : (isAr ? `تم حفظ ونشر مقال «${newArt.title}» في صفحات المدونة بنجاح!` : `Article published to blog successfully!`)
              );
              return res;
            }}
            onViewArticle={onViewArticle}
          />
        )}

        {/* Tab 4: 24h Auto-Publish Dashboard */}
        {activeSubTab === 'auto-publish' && (
          <AutoPublishDashboard
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            articles={articles}
            onPublishArticle={onPublishArticle}
            onViewArticle={onViewArticle}
          />
        )}

        {/* Tab: Social Publishing Bot (30-Minute Cycle, 24-Hour Strict Freshness Rule, Specialized Decor Channels) */}
        {activeSubTab === 'social-bot' && (
          <SocialPublishingBotDashboard
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            articles={articles}
            onViewArticle={onViewArticle}
          />
        )}

        {/* Tab 5: Social Media Broadcast & Bot Delegation */}
        {activeSubTab === 'social-broadcast' && (
          <div className="space-y-6">
            <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <Share2 className="w-5 h-5 text-zinc-800 dark:text-amber-400" />
                    <span>{isAr ? 'تفويض ونشر روابط المقالات عبر بوت الرياض' : 'Social Media Bot Broadcast'}</span>
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                    {isAr
                      ? `تفويض معتمد من صاحب الموقع «${ownerName}» لنشر المقالات على شبكات التواصل.`
                      : `Bot authorized by ${ownerName} to distribute articles across social networks.`}
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>{isAr ? 'التفويض نشط وساري المفعول' : 'Delegation Active'}</span>
                </div>
              </div>

              {/* Broadcast Cards for All Articles */}
              <div className="space-y-3 pt-4 border-t border-[#D8CBB8] dark:border-zinc-800">
                <h4 className="text-xs font-bold text-stone-700 dark:text-stone-300">
                  {isAr ? 'اختر مقالاً لنشر وتوزيع رابطه عبر البوت المعتمد:' : 'Select an article to broadcast via bot:'}
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {articles.slice(0, 8).map((art) => (
                    <div
                      key={art.id}
                      className="p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700 flex items-center justify-between gap-3 hover:border-zinc-600 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={art.featuredImage}
                          alt={art.title}
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.src.includes('photo-1618221195710')) {
                              target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                            }
                          }}
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-stone-700 dark:text-amber-300 block truncate">
                            {art.category}
                          </span>
                          <h5 className="font-bold text-xs text-zinc-900 dark:text-white truncate">
                            {art.title}
                          </h5>
                          <span className="text-[10px] text-stone-500 dark:text-stone-400 block">
                            {new Date(art.publishedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedArticleForBroadcast(art)}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>{isAr ? 'نشر الرابط' : 'Broadcast'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Broadcast History */}
              {settings.socialBroadcast?.history && settings.socialBroadcast.history.length > 0 && (
                <div className="pt-6 border-t border-[#D8CBB8] dark:border-zinc-800 space-y-3">
                  <h4 className="text-xs font-bold text-stone-700 dark:text-stone-300">
                    {isAr ? 'سجل المنشورات التي تم بثها:' : 'Recent Broadcast Logs:'}
                  </h4>
                  <div className="space-y-2">
                    {settings.socialBroadcast.history.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span className="font-bold text-zinc-900 dark:text-white">
                            {item.articleTitle}
                          </span>
                        </div>
                        <span className="text-stone-500 dark:text-stone-400 text-[11px]">
                          {new Date(item.timestamp).toLocaleTimeString(isAr ? 'ar-EG' : 'en-US')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 6: Manage Articles */}
        {activeSubTab === 'manage-articles' && (
          <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-zinc-800 dark:text-amber-400" />
                  <span>{isAr ? 'إدارة ملفات المواصفات والأدلة الهندسية' : 'Studio Spec Dossiers Management'}</span>
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                  {isAr ? `إجمالي الملفات المنشورة والمسودات: ${articles.length} ملف` : `Total published dossiers: ${articles.length}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {articles.length > 0 && onPurgeAllArticles && (
                  <button
                    type="button"
                    onClick={() => setIsPurgeAllModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-rose-600/20"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حذف جميع المقالات نهائياً' : 'Purge All Articles'}</span>
                  </button>
                )}
                <button
                  onClick={() => setActiveSubTab('smart-creator')}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-black/20"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isAr ? 'ملف مواصفات ذكي (AI)' : 'New AI Blueprint'}</span>
                </button>
                <button
                  onClick={() => setActiveSubTab('manual-creator')}
                  className="px-3.5 py-2 rounded-xl bg-[#EADFD0] dark:bg-zinc-800 hover:bg-[#DFD2BF] text-zinc-800 dark:text-stone-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-[#D8CBB8] dark:border-zinc-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'بناء ملف يدوي' : 'Manual Blueprint'}</span>
                </button>
              </div>
            </div>

            {articles.length === 0 ? (
              <div className="p-8 sm:p-12 rounded-2xl bg-[#EADFD0]/70 dark:bg-zinc-800/50 border-2 border-dashed border-[#D8CBB8] dark:border-zinc-700 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900 text-amber-300 flex items-center justify-center mx-auto shadow-md">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-base sm:text-lg font-black text-zinc-900 dark:text-white">
                    {isAr ? 'الاستوديو جاهز — لا توجد مقالات قديمة حالياً' : 'Studio Ready — Zero Legacy Articles'}
                  </h4>
                  <p className="text-xs text-stone-600 dark:text-stone-400 max-w-lg mx-auto leading-relaxed">
                    {isAr
                      ? 'تم تنظيف أرشيف المقالات بالكامل لتبدأ بنشر ملفات المواصفات الهندسية بالنسق المعماري الجديد (Atelier Blueprint v2).'
                      : 'All previous articles have been cleared. Start publishing your first Architectural Blueprint v2 dossier.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('smart-creator')}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>{isAr ? 'ابدأ باستوديو المواصفات الذكي' : 'Open Atelier AI Studio'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('manual-creator')}
                    className="px-5 py-2.5 rounded-xl bg-[#F8F2E9] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-700 text-zinc-900 dark:text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>{isAr ? 'افتح المنشئ المعماري اليدوي' : 'Open Manual Blueprint Builder'}</span>
                  </button>
                </div>
              </div>
            ) : (
            <>
            {/* Articles Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="border-b border-[#D8CBB8] dark:border-zinc-800 text-stone-600 dark:text-stone-400">
                    <th className="pb-3 text-start font-semibold">{isAr ? 'المقال' : 'Article'}</th>
                    <th className="pb-3 text-start font-semibold">{isAr ? 'التصنيف' : 'Category'}</th>
                    <th className="pb-3 text-start font-semibold">{isAr ? 'الكاتب' : 'Author'}</th>
                    <th className="pb-3 text-start font-semibold">{isAr ? 'المشاهدات' : 'Views'}</th>
                    <th className="pb-3 text-start font-semibold">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="pb-3 text-end font-semibold">{isAr ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8CBB8] dark:divide-zinc-800">
                  {articles.map((art) => (
                    <tr key={art.id} className="hover:bg-[#EADFD0]/60 dark:hover:bg-zinc-800/50 transition-colors">
                      <td className="py-3.5 pe-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={art.featuredImage}
                            alt={art.title}
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (!target.src.includes('photo-1618221195710')) {
                                target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                              }
                            }}
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0 max-w-xs">
                            <span className="font-bold text-zinc-900 dark:text-white block truncate">
                              {art.title}
                            </span>
                            <div className="flex items-center gap-1 mt-0.5">
                              {art.status === 'draft' && (
                                <span className="inline-block text-[9px] text-amber-700 dark:text-amber-300 font-bold bg-amber-100 dark:bg-amber-950/60 px-1.5 rounded">
                                  {isAr ? 'مسودة' : 'Draft'}
                                </span>
                              )}
                              {art.isAutoPublished && (
                                <span className="inline-block text-[9px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-1.5 rounded">
                                  نشر آلي 24h
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pe-4 text-stone-700 dark:text-stone-400 font-medium">
                        {art.category}
                      </td>
                      <td className="py-3.5 pe-4 text-stone-700 dark:text-stone-400 font-medium">
                        {art.author?.name || ownerName}
                      </td>
                      <td className="py-3.5 pe-4 text-stone-700 dark:text-stone-400 font-medium">
                        {art.views}
                      </td>
                      <td className="py-3.5 pe-4 text-stone-500">
                        {new Date(art.publishedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                      </td>
                      <td className="py-3.5 text-end">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onViewArticle(art)}
                            className="p-1.5 rounded-lg text-stone-600 hover:text-zinc-900 hover:bg-[#EADFD0] dark:hover:bg-zinc-800 dark:hover:text-amber-300 transition-colors cursor-pointer"
                            title={isAr ? 'معاينة المقال' : 'Preview'}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedArticleForBroadcast(art)}
                            className="p-1.5 rounded-lg text-stone-600 hover:text-zinc-900 hover:bg-[#EADFD0] dark:hover:bg-zinc-800 dark:hover:text-amber-300 transition-colors cursor-pointer"
                            title={isAr ? 'نشر الرابط عبر البوت' : 'Broadcast'}
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                          {/* Explicit Red Delete Button for Every Article */}
                          <button
                            type="button"
                            onClick={() => setArticleToDelete(art)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white dark:bg-rose-950/40 dark:hover:bg-rose-600 dark:text-rose-300 dark:hover:text-white border border-rose-200 dark:border-rose-800 transition-all font-bold text-xs flex items-center gap-1 cursor-pointer shadow-2xs hover:shadow-xs"
                            title={isAr ? 'حذف هذا المقال نهائياً' : 'Delete Article'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'حذف' : 'Delete'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / Responsive Cards with Explicit Delete Button on Every Article */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden pt-4 border-t border-[#D8CBB8] dark:border-zinc-800">
              {articles.map((art) => (
                <div
                  key={art.id}
                  className="p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700 space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={art.featuredImage}
                      alt={art.title}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.src.includes('photo-1618221195710')) {
                          target.src = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80';
                        }
                      }}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-xs text-zinc-900 dark:text-white line-clamp-2">
                        {art.title}
                      </span>
                      <span className="text-[11px] text-stone-700 dark:text-amber-300 font-semibold block mt-0.5">
                        {art.category} • {art.views} {isAr ? 'مشاهدة' : 'views'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#D8CBB8] dark:border-zinc-700">
                    <button
                      type="button"
                      onClick={() => onViewArticle(art)}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-[#F8F2E9] dark:bg-zinc-900 border border-[#D8CBB8] dark:border-zinc-700 text-stone-700 dark:text-stone-300 hover:text-zinc-900 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isAr ? 'معاينة' : 'View'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setArticleToDelete(art)}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 dark:border-rose-800 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف المقال' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            </>
            )}
          </div>
        )}

        {/* Tab 7: Supervisors & Team Management */}
        {activeSubTab === 'supervisors' && (
          <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border border-[#D8CBB8] dark:border-zinc-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-zinc-800 dark:text-amber-400" />
                  <span>{isAr ? 'المشرفون وفريق إدارة الموقع' : 'Supervisors & Editorial Team'}</span>
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                  {isAr
                    ? `قائمة الأشخاص المخولين بالدخول إلى الباك إند والاطلاع على صفحات الإدارة برئاسة «${ownerName}»`
                    : `Authorized personnel with access to back-office modules led by ${ownerName}`}
                </p>
              </div>

              <button
                onClick={() => setShowAddSupervisor(!showAddSupervisor)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-black/20"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة مشرف جديد' : 'Add Supervisor'}</span>
              </button>
            </div>

            {/* Add Supervisor Form */}
            {showAddSupervisor && (
              <form onSubmit={handleAddSupervisor} className="p-5 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700 space-y-4 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-zinc-900 dark:text-white">
                    {isAr ? 'بيانات المشرف الجديد وتسجيل بريد Google للدخول:' : 'New Supervisor Details & Google Sign-In Email:'}
                  </h4>
                  <span className="text-[11px] text-stone-700 dark:text-amber-300 font-medium">
                    {isAr ? 'يسمح للمشرف بالدخول عبر Google بضغطة واحدة' : 'Enables 1-click Google Sign-in for supervisor'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-stone-700 dark:text-stone-400 block mb-1">
                      {isAr ? 'اسم المشرف:' : 'Supervisor Name:'}
                    </label>
                    <input
                      type="text"
                      required
                      value={newSupervisorName}
                      onChange={(e) => setNewSupervisorName(e.target.value)}
                      placeholder={isAr ? 'مثال: أ. رامي' : 'Supervisor Name'}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-[#F8F2E9] dark:bg-zinc-800 border border-[#D8CBB8] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-700 text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-stone-700 dark:text-stone-400 block mb-1">
                      {isAr ? 'بريد Google للمشرف (المعتمد للدخول):' : 'Supervisor Google Email:'}
                    </label>
                    <input
                      type="email"
                      value={newSupervisorGoogleEmail}
                      onChange={(e) => setNewSupervisorGoogleEmail(e.target.value)}
                      placeholder="supervisor@gmail.com"
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-[#F8F2E9] dark:bg-zinc-800 border border-[#D8CBB8] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-700 text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-stone-700 dark:text-stone-400 block mb-1">
                      {isAr ? 'الدور والمسؤولية:' : 'Role / Responsibility:'}
                    </label>
                    <input
                      type="text"
                      value={newSupervisorRole}
                      onChange={(e) => setNewSupervisorRole(e.target.value)}
                      placeholder={isAr ? 'مثال: محرر أول / مشرف دهانات' : 'Role / Responsibility'}
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-[#F8F2E9] dark:bg-zinc-800 border border-[#D8CBB8] dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-700 text-zinc-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#D8CBB8] dark:border-zinc-700">
                  <button
                    type="button"
                    onClick={() => setShowAddSupervisor(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-[#DFD2BF] transition-colors cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-bold text-xs transition-colors cursor-pointer shadow-sm"
                  >
                    {isAr ? 'حفظ وتفويض الدخول عبر Google' : 'Save & Authorize Google Sign-In'}
                  </button>
                </div>
              </form>
            )}

            {/* Supervisors List */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {supervisors.map((sup) => (
                <div
                  key={sup.id}
                  className="p-5 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700 space-y-3 relative"
                >
                  <div className="flex items-center gap-3">
                    <AuthorBadge name={sup.name} size="sm" />
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-zinc-900 dark:text-white truncate">
                        {sup.name}
                      </h4>
                      <span className="text-[11px] text-stone-700 dark:text-amber-300 font-medium block truncate">
                        {sup.role}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#D8CBB8] dark:border-zinc-700 text-[11px] space-y-1.5">
                    <div className="text-stone-600 dark:text-stone-400 flex items-center justify-between">
                      <span>{isAr ? 'الصلاحيات:' : 'Permissions:'}</span>
                      <span className="font-bold text-zinc-800 dark:text-stone-300">{sup.permissions}</span>
                    </div>
                    <div className="text-stone-600 dark:text-stone-400 font-mono text-[10px] truncate flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-stone-500 shrink-0" />
                      <span className="truncate">{sup.googleEmail || sup.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#F8F2E9] dark:bg-zinc-900/60 text-zinc-800 dark:text-stone-200 text-[10px] font-bold border border-[#D8CBB8] dark:border-zinc-700 w-fit">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span>{isAr ? 'دخول Google مصرّح به' : 'Google Sign-In Active'}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#D8CBB8] dark:border-zinc-700 space-y-2">
                    {/* Owner-controlled permission for Admin Security & 2FA */}
                    {isOwner && !sup.isOwner && (
                      <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#F8F2E9] dark:bg-zinc-800/80 border border-[#D8CBB8] dark:border-zinc-700">
                        <div className="text-start">
                          <span className="block text-[11px] font-bold text-zinc-800 dark:text-stone-300">
                            {isAr ? 'إذن قسم الأدمن والمصادقة:' : 'Admin Security Access:'}
                          </span>
                          <span className="block text-[10px] text-stone-600 dark:text-stone-400">
                            {sup.canManageAdminSecurity
                              ? (isAr ? 'مصرّح له بدخول القسم' : 'Access Granted')
                              : (isAr ? 'محجوب عنه القسم' : 'Access Restricted')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleSupervisorSecurityPermission(sup.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                            sup.canManageAdminSecurity
                              ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-[#EADFD0] hover:bg-[#DFD2BF] dark:bg-zinc-700 dark:hover:bg-zinc-600 text-zinc-800 dark:text-stone-300 border-[#D8CBB8] dark:border-zinc-600'
                          }`}
                        >
                          {sup.canManageAdminSecurity
                            ? (isAr ? 'إلغاء الإذن' : 'Revoke')
                            : (isAr ? 'منح الإذن' : 'Grant')}
                        </button>
                      </div>
                    )}

                    {sup.isOwner ? (
                      <div className="w-full py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-center text-xs font-bold flex items-center justify-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{isAr ? 'صاحب الموقع والمدير العام (محمي من الحذف)' : 'Sole Owner (Protected)'}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDeleteSupervisor(sup.id)}
                        className="w-full py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white dark:bg-rose-950/40 dark:hover:bg-rose-600 dark:text-rose-300 dark:hover:text-white border border-rose-200 dark:border-rose-800 transition-all text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs hover:shadow-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'حذف هذا المشرف' : 'Delete Supervisor'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Social Broadcast Modal */}
      {selectedArticleForBroadcast && (
        <SocialBroadcastModal
          isOpen={true}
          onClose={() => setSelectedArticleForBroadcast(null)}
          article={selectedArticleForBroadcast}
          settings={settings}
          onBroadcastComplete={(item) => {
            onBroadcastComplete(item);
            setSelectedArticleForBroadcast(null);
          }}
        />
      )}

      {/* 1. Safe In-App Confirmation Modal: Delete Article (No window.confirm needed) */}
      {articleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#D8CBB8] dark:border-zinc-800 shadow-2xl space-y-5 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                  {isAr ? 'تأكيد حذف المقال نهائياً' : 'Confirm Article Deletion'}
                </h3>
                <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {isAr ? 'سيتم مسح المقال تماماً من الموقع' : 'Permanent deletion from site'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700 space-y-2">
              <div className="flex items-center gap-3">
                <img
                  src={articleToDelete.featuredImage}
                  alt={articleToDelete.title}
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-xs text-zinc-900 dark:text-white line-clamp-2">
                    {articleToDelete.title}
                  </h4>
                  <span className="text-[11px] text-stone-700 dark:text-amber-300">
                    {articleToDelete.category} • {articleToDelete.views} {isAr ? 'مشاهدة' : 'views'}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 pt-1 border-t border-[#D8CBB8] dark:border-zinc-700">
                {isAr
                  ? 'هل أنت متأكد من رغبتك في حذف هذا المقال؟ لا يمكن التراجع عن هذه الخطوة.'
                  : 'Are you sure you want to permanently delete this article?'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setArticleToDelete(null)}
                className="px-4 py-2.5 rounded-xl border border-[#D8CBB8] dark:border-zinc-700 text-stone-700 dark:text-stone-300 font-bold text-xs hover:bg-[#EADFD0] dark:hover:bg-zinc-800 transition-all cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteArticle}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-600/25 transition-all cursor-pointer hover:scale-102 active:scale-98"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isAr ? 'نعم، احذف المقال الآن' : 'Yes, Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Safe In-App Confirmation Modal: Delete Supervisor (No window.confirm needed) */}
      {supervisorToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#D8CBB8] dark:border-zinc-800 shadow-2xl space-y-5 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                  {isAr ? 'تأكيد حذف المشرف' : 'Confirm Supervisor Removal'}
                </h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  {isAr ? 'سحب صلاحيات المشرف من الباك إند' : 'Revoke administrative privileges'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#EADFD0] dark:bg-zinc-800/60 border border-[#D8CBB8] dark:border-zinc-700 space-y-2">
              <div className="flex items-center gap-3">
                <AuthorBadge name={supervisorToDelete.name} size="sm" />
                <div>
                  <h4 className="font-bold text-xs text-zinc-900 dark:text-white">
                    {supervisorToDelete.name}
                  </h4>
                  <span className="text-[11px] text-stone-700 dark:text-amber-300">
                    {supervisorToDelete.role} • {supervisorToDelete.email}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 pt-1 border-t border-[#D8CBB8] dark:border-zinc-700">
                {isAr
                  ? 'هل تريد بالتأكيد حذف هذا المشرف من لوحة التحكم؟ لن يتمكن من الدخول للموقع.'
                  : 'Are you sure you want to remove this supervisor?'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSupervisorToDelete(null)}
                className="px-4 py-2.5 rounded-xl border border-[#D8CBB8] dark:border-zinc-700 text-stone-700 dark:text-stone-300 font-bold text-xs hover:bg-[#EADFD0] dark:hover:bg-zinc-800 transition-all cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSupervisor}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-600/25 transition-all cursor-pointer hover:scale-102 active:scale-98"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isAr ? 'تأكيد حذف المشرف' : 'Confirm Removal'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Safe In-App Confirmation Modal: Purge All Articles */}
      {isPurgeAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#F8F2E9] dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-rose-500/40 dark:border-rose-800 shadow-2xl space-y-5 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                  {isAr ? 'تأكيد حذف جميع المقالات نهائياً' : 'Confirm Purge All Articles'}
                </h3>
                <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {isAr ? `سيتم مسح (${articles.length}) ملف من الموقع والسحابة` : `Permanent wipe of ${articles.length} items`}
                </span>
              </div>
            </div>

            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed bg-[#EADFD0] dark:bg-zinc-800 p-4 rounded-2xl border border-[#D8CBB8] dark:border-zinc-700">
              {isAr
                ? 'سيؤدي هذا الإجراء إلى حذف كافة المقالات المنشورة والمسودات من الواجهة المحلية وقاعدة البيانات السحابية تمهيداً للنشر بالنسق المعماري الجديد. لا يمكن التراجع عن هذه الخطوة.'
                : 'This will permanently delete all existing articles and drafts from both local storage and cloud databases. This action cannot be undone.'}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isPurgingAll}
                onClick={() => setIsPurgeAllModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-[#D8CBB8] dark:border-zinc-700 text-stone-700 dark:text-stone-300 font-bold text-xs hover:bg-[#EADFD0] dark:hover:bg-zinc-800 transition-all cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isPurgingAll}
                onClick={handleConfirmPurgeAll}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-600/25 transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isPurgingAll ? (isAr ? 'جاري المسح...' : 'Purging...') : (isAr ? 'نعم، احذف الكل نهائياً' : 'Yes, Purge All')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed top-6 start-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-zinc-900 text-white shadow-2xl border border-zinc-700 flex items-center gap-3 animate-in slide-in-from-top duration-300">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
