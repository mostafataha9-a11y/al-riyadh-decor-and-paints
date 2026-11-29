export const ATELIER_ARTICLE_ID_PREFIX = 'atelier-';
export const ATELIER_SYSTEM_RESET_ISO = '2026-11-29T20:45:00.000Z';

export type AtelierFormatId =
  | 'ARCHITECTURAL_BLUEPRINT'
  | 'MATERIAL_SHOWDOWN'
  | 'SPACE_TRANSFORMATION'
  | 'LIGHTING_COLOR_SYSTEM'
  | 'QUALITY_AUDIT_GUIDE'
  | 'COST_BOQ_GUIDE';

export interface AtelierSpec {
  systemVersion: 'v2-atelier';
  formatId: AtelierFormatId;
  formatLabel: string;
  phase: string;
  spaceType: string;
  budgetTier: string;
  duration: string;
  complexity: string;
  materials: string[];
}

export interface AtelierFormatMeta {
  id: AtelierFormatId;
  titleAr: string;
  titleEn: string;
  badgeAr: string;
  descAr: string;
  icon: string;
  tonePrompt: string;
  instruction: string;
}

export const ATELIER_FORMATS: AtelierFormatMeta[] = [
  {
    id: 'ARCHITECTURAL_BLUEPRINT',
    titleAr: 'ملف مواصفات وتنفيذ هندسي (Specs Dossier)',
    titleEn: 'Architectural Specs & Execution Dossier',
    badgeAr: 'النسق المعتمد',
    descAr: 'دليل فني منظم يشمل نطاق البند، الخامات المعتمدة، تسلسل التنفيذ، جدول التكلفة، وقائمة فحص الاستلام.',
    icon: '📐',
    tonePrompt: 'أسلوب استشاري هندسي منظم يجمع بين الدقة المعمارية والوضوح العملي خطوة بخطوة',
    instruction:
      'اكتب بصفتك استشارياً ومديراً فنياً للتشطيب المعماري، مستخدماً هيكل المواصفات القياسي: الرؤية المعمارية، المواصفات الفنية، تسلسل التنفيذ الميداني، مصفوفة المقارنة والتكلفة، أخطاء التنفيذ، وقائمة فحص الاستلام.',
  },
  {
    id: 'MATERIAL_SHOWDOWN',
    titleAr: 'مصفوفة مقارنة الخامات والبدائل',
    titleEn: 'Material Engineering Comparison',
    badgeAr: 'مقارنة هندسية',
    descAr: 'تحليل علمي واقتصادي بين بدائل التشطيب (مثلاً البورسلين vs الرخام، الجبس vs السقف المشدود) بالأرقام.',
    icon: '⚖️',
    tonePrompt: 'تحليل هندسي مقارن موضوعي بالأرقام والمعايير الفيزيائية والعمر الافتراضي',
    instruction:
      'ركّز على المقارنة الهندسية والمالية الدقيقة بين البدائل في جدول Markdown واضح، مع ذكر معاملات التحمل والرطوبة والعمر الافتراضي ومتى نختار كل بديل.',
  },
  {
    id: 'SPACE_TRANSFORMATION',
    titleAr: 'دراسة تشطيب فراغ معماري متكامل',
    titleEn: 'Full Space Architectural Case Study',
    badgeAr: 'دراسة فراغ',
    descAr: 'خطة تشطيب شاملة لفراغ محدد (مجلس، جناح ماستر، مطبخ، مدخل فيلا) من المحارة حتى الفرش.',
    icon: '🏛️',
    tonePrompt: 'رؤية تصميمية وتنفيذية متكاملة تربط بين التأسيس والأسقف والأرضيات والإضاءة',
    instruction:
      'قدّم دراسة حالة هندسية متكاملة للفراغ توضح تداخل البنود (كهرباء، تكييف، جبس، أرضيات، تكسيات، دهانات) وترتيب الأولويات لتفادي التكسير والتعارضات.',
  },
  {
    id: 'LIGHTING_COLOR_SYSTEM',
    titleAr: 'منظومة الإضاءة المعمارية والألوان',
    titleEn: 'Architectural Lighting & Color System',
    badgeAr: 'إضاءة ولون',
    descAr: 'توزيع درجات الكلفن (2700K-4000K) ومعامل انعكاس الضوء LRV وتناغم الملمس الجداري.',
    icon: '💡',
    tonePrompt: 'تحليل معماري لحركة الضوء ودرجات الكلفن وتأثيرها على الخامات والألوان',
    instruction:
      'اشرح العلاقة الهندسية بين شدة الإضاءة (Lux/Kelvin)، معامل انعكاس الطلاء LRV، وتأثير الإضاءة المخفية والسبوتات الموجهة على ملمس الحوائط والأرضيات.',
  },
  {
    id: 'QUALITY_AUDIT_GUIDE',
    titleAr: 'بروتوكول فحص واستلام البنود (QA)',
    titleEn: 'Engineering QA & Handover Protocol',
    badgeAr: 'فحص واستلام',
    descAr: 'مرجع صارم لاختبارات الاستلام بالليزر والقدة والميزان المائي وضغط المواسير قبل صرف المستخلص.',
    icon: '🔍',
    tonePrompt: 'أسلوب رقابي هندسي حازم يشرح اختبارات القبول والرفض الميدانية بدقة',
    instruction:
      'اكتب دليلاً رقابياً واضحاً يشمل التفاوتات المسموح بها (Tolerances) وأدوات الفحص الميدانية وشروط قبول البند أو رفضه قبل استلامه.',
  },
  {
    id: 'COST_BOQ_GUIDE',
    titleAr: 'دليل المقايسات وحصر الكميات (BOQ)',
    titleEn: 'BOQ & Budget Engineering Guide',
    badgeAr: 'مقايسة وميزانية',
    descAr: 'تقسيم التكلفة الحقيقية لكل بند تشطيب، حساب الهالك (Waste Factor)، وترتيب أولويات الصرف.',
    icon: '📊',
    tonePrompt: 'تحليل مالي وهندسي شفاف لحصر الكميات وحساب نسب الهالك وتوجيه الميزانية',
    instruction:
      'قدّم تفصيلاً دقيقاً لحصر الكميات ونسب الهالك المتوقعة وجدول توزيع التكلفة بين الخامة والمصنعية وكيفية ترشيد الميزانية دون الإضرار بالمتانة.',
  },
];

export const ATELIER_FINISHING_PHASES = [
  { id: 'التأسيس الهندسي والمحارة والعزل', labelAr: '1. التأسيس والمحارة والعزل', icon: '🧱' },
  { id: 'الأسقف المعلقة والإضاءة المعمارية', labelAr: '2. الأسقف والإضاءة المعمارية', icon: '💡' },
  { id: 'التكسيات الجدارية والبدائل الفاخرة', labelAr: '3. التكسيات والبدائل الجدارية', icon: '🪵' },
  { id: 'الأرضيات والرخام والبورسلين', labelAr: '4. الأرضيات والرخام والبورسلين', icon: '🪨' },
  { id: 'أنظمة الدهانات المعمارية المتطورة', labelAr: '5. أنظمة الدهانات المعمارية', icon: '🎨' },
  { id: 'الاستلام الهندسي وحصر الكميات', labelAr: '6. الاستلام الهندسي والمقايسات', icon: '📐' },
] as const;

export const ATELIER_SPACE_TYPES = [
  'شقة سكنية عصرية',
  'فيلا أو قصر سكني',
  'جناح نوم ماستر',
  'صالة استقبال ومجالس',
  'مطبخ وحمامات وتأسيس',
  'مكتب أو فراغ تجاري',
] as const;

export const ATELIER_BUDGET_TIERS = [
  'اقتصادي مدروس',
  'قياسي متوازن',
  'فاخر VIP',
  'فندقي مخصص',
] as const;

export const ATELIER_DURATIONS = [
  '2 - 4 أيام عمل',
  '5 - 7 أيام عمل',
  '10 - 14 يوماً',
  '3 - 4 أسابيع متكاملة',
] as const;

export const ATELIER_COMPLEXITIES = [
  'تنفيذ قياسي مباشر',
  'تنفيذ فني متوسط',
  'تنفيذ هندسي متخصص',
] as const;

const SPEC_COMMENT_REGEX = /^\s*<!--\s*ATELIER_SPEC:(\{[\s\S]*?\})\s*-->\s*/;

export function parseAtelierSpec(content?: string): AtelierSpec | null {
  if (!content || typeof content !== 'string') return null;
  const match = content.match(SPEC_COMMENT_REGEX);
  if (!match || !match[1]) return null;
  try {
    const parsed = JSON.parse(match[1]);
    if (parsed && typeof parsed === 'object') {
      return {
        systemVersion: 'v2-atelier',
        formatId: parsed.formatId || 'ARCHITECTURAL_BLUEPRINT',
        formatLabel: String(parsed.formatLabel || 'ملف مواصفات هندسي'),
        phase: String(parsed.phase || 'التأسيس الهندسي والمحارة والعزل'),
        spaceType: String(parsed.spaceType || 'شقة سكنية عصرية'),
        budgetTier: String(parsed.budgetTier || 'قياسي متوازن'),
        duration: String(parsed.duration || '5 - 7 أيام عمل'),
        complexity: String(parsed.complexity || 'تنفيذ فني متوسط'),
        materials: Array.isArray(parsed.materials)
          ? parsed.materials.map(String).filter(Boolean).slice(0, 8)
          : [],
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function stripAtelierSpec(content?: string): string {
  if (!content || typeof content !== 'string') return '';
  return content.replace(SPEC_COMMENT_REGEX, '').trim();
}

export function embedAtelierSpec(content: string, spec: AtelierSpec): string {
  const cleanBody = stripAtelierSpec(content);
  const safeSpec: AtelierSpec = {
    systemVersion: 'v2-atelier',
    formatId: spec.formatId || 'ARCHITECTURAL_BLUEPRINT',
    formatLabel: spec.formatLabel || 'ملف مواصفات هندسي',
    phase: spec.phase || 'التأسيس الهندسي والمحارة والعزل',
    spaceType: spec.spaceType || 'شقة سكنية عصرية',
    budgetTier: spec.budgetTier || 'قياسي متوازن',
    duration: spec.duration || '5 - 7 أيام عمل',
    complexity: spec.complexity || 'تنفيذ فني متوسط',
    materials: Array.isArray(spec.materials) ? spec.materials.slice(0, 8) : [],
  };
  return `<!-- ATELIER_SPEC:${JSON.stringify(safeSpec)} -->\n\n${cleanBody}`;
}

export function isLegacyPreResetArticle(article: { id?: string; content?: string; publishedAt?: string } | null | undefined): boolean {
  if (!article) return true;
  const id = String(article.id || '');
  if (id.startsWith(ATELIER_ARTICLE_ID_PREFIX)) return false;
  if (parseAtelierSpec(article.content)) return false;
  if (article.publishedAt) {
    const ts = new Date(article.publishedAt).getTime();
    const cutoff = new Date(ATELIER_SYSTEM_RESET_ISO).getTime();
    if (Number.isFinite(ts) && ts >= cutoff) return false;
  }
  return true;
}

export function generateAtelierArticleId(prefix = 'atelier'): string {
  return `${ATELIER_ARTICLE_ID_PREFIX}${prefix}-${Date.now()}`;
}

export function buildBlueprintStarterTemplate(params: {
  title: string;
  phase: string;
  spaceType: string;
  budgetTier: string;
  duration: string;
  materials: string[];
}): string {
  const titleText = params.title.trim() || 'مواصفات وتنفيذ بند التشطيب المعماري';
  const materialsBullets =
    params.materials.length > 0
      ? params.materials.map((m) => `- **${m}:** مواصفة فنية معتمدة ومطابقة لكود التنفيذ.`).join('\n')
      : `- **خامة التأسيس الأساسية:** مواد معالجة ومقاومة للرطوبة والانكماش.\n- **مواد التثبيت والتشطيب:** مواصفات قياسية تضمن الاستدامة وعمر تشغيلي طويل.`;

  return `## 🎯 الرؤية المعمارية ونطاق البند في ${titleText}
يستعرض هذا الدليل الهندسي المعايير المعتمدة لتنفيذ بند **${params.phase}** داخل **${params.spaceType}** ضمن فئة ميزانية **${params.budgetTier}** وبزمن تنفيذ مقدّر بـ **${params.duration}**. الهدف هو توحيد المواصفات الفنية قبل بدء العمل بالموقع لضمان التوافق التام بين التأسيس والتشطيب النهائي ومنع أي تعارض مستقبلي مع بنود الكهرباء أو الإضاءة أو التكسيات.

## 🧱 المواصفات الفنية والخامات المعتمدة
${materialsBullets}

## 🛠️ تسلسل التنفيذ الميداني خطوة بخطوة
1. **المعاينة والمسح الهندسي:** التحقق من المناسيب والأبعاد واستقامة الزوايا بالليزر قبل توريد الخامات.
2. **التجهيز ومعالجة السطح:** تنظيف السطح المستلم وتنفيذ طبقات التأسيس والعزل المعتمدة وتركها للجفاف الكامل.
3. **التنفيذ القياسي والضبط:** تطبيق البند وفق الميول أو التخانات أو الأكواد الهندسية المحددة في اللوحة التنفيذية.
4. **التشطيب النهائي والوقاية:** إنهاء الحواف والفواصل وحماية الأجزاء المنفذة حتى اكتمال باقي البنود.

## ⚖️ مصفوفة المقارنة والتكلفة التقديرية
| المعيار الهندسي | الفئة الاقتصادية | الفئة القياسية (الموصى بها) | الفئة الفندقية VIP |
| --- | --- | --- | --- |
| سماكة / جودة الخامة | خامة تجارية معتمدة | خامة قياسية عالية المتانة | خامة مستوردة بمعالج حماية مضاعف |
| العمر التشغيلي المتوقع | 5 - 7 سنوات | 10 - 15 سنة | 20+ سنة مع ضمان تنفيذي |
| التكلفة التقديرية (م²) | منخفضة | متوازنة | مرتفعة |

> ⚠️ **تنبيه هندسي حرج:** لا تنتقل من مرحلة التأسيس إلى مرحلة التكسية أو التشطيب النهائي قبل توثيق استقامة السطح بالقدة والميزان المائي أو الليزر واختبار مناطق الرطوبة.

## ⚠️ أخطاء تنفيذية شائعة وكيفية تلافيها
- **البدء قبل جفاف طبقات التأسيس:** يؤدي إلى انحباس البخار وظهور التطبيل أو الشروخ الشعرية خلال الأشهر الأولى.
- **غياب التنسيق مع مسارات الكهرباء والإضاءة:** يجب تثبيت نقاط الإضاءة والعلب والمواسير قبل إغلاق الحوائط أو الأسقف.

## ✅ قائمة فحص الاستلام الهندسي
- [ ] مطابقة استقامة الأسطح والزوايا القائمة باستخدام ميزان الليزر والقدة الألومنيوم.
- [ ] التأكد من عدم وجود أي فواصل مفتوحة أو تسييل أو تفاوت في المنسوب.
- [ ] مراجعة تطابق الأكواد والخامات الموردة مع المواصفة المتفق عليها في المقايسة.
- [ ] اختبار الإضاءة التشغيلية (3000K / 4000K) كاشفاً للسطح قبل التوقيع على الاستلام.

## ❓ الأسئلة الفنية المتكررة (Technical FAQ)
**س: ما هي المدة الآمنة قبل تحميل البند أو بدء المرحلة التالية؟**
ج: يُنصح بالالتزام التام بزمن المعالجة والجفاف المنصوص عليه في نشرة الشركة المصنعة (عادة من 48 إلى 72 ساعة حسب درجة التهوية) قبل بدء البند اللاحق.`;
}
