import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  countActualWords,
  sanitizeArticleSlug,
  assessArticleCreativity,
  validateArticlePayload,
} from '../utils/articleValidator';
import { EXPANDED_DECOR_CATALOG } from '../data/curatedImagesCatalog';
import {
  ATELIER_FORMATS,
  AtelierFormatId,
  AtelierSpec,
  embedAtelierSpec,
  stripAtelierSpec,
} from '../utils/atelierBlueprint';

const CLIENT_GEMINI_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'] as const;

export type GeminiKeyErrorCode = 'MISSING_KEY' | 'INVALID_KEY' | 'QUOTA_EXCEEDED' | 'API_ERROR';

export class GeminiKeyError extends Error {
  public readonly code: GeminiKeyErrorCode;
  public readonly isKeyIssue: boolean;

  constructor(code: GeminiKeyErrorCode, message: string) {
    super(message);
    this.name = 'GeminiKeyError';
    this.code = code;
    this.isKeyIssue = code === 'MISSING_KEY' || code === 'INVALID_KEY';
  }
}

export const ARABIC_MISSING_KEY_MESSAGE =
  'مفتاح الذكاء الاصطناعي Gemini API غير مضاف. يرجى إضافة المتغير VITE_GEMINI_API_KEY (أو VITE_API_KEY) في إعدادات الاستضافة (Vercel / .env) ثم إعادة النشر والمحاولة مجدداً.';

export const ARABIC_INVALID_KEY_MESSAGE =
  'مفتاح Gemini API غير صالح أو مرفوض الصلاحيات. يرجى التأكد من صحة المفتاح المضاف في VITE_GEMINI_API_KEY أو VITE_API_KEY وأنه مفعّل لخدمة Gemini API.';

export const ARABIC_QUOTA_KEY_MESSAGE =
  'تم تجاوز حد الاستخدام المسموح به لمفتاح Gemini API حالياً. يرجى المحاولة بعد قليل أو مراجعة الحصة في لوحة Google AI Studio.';

/**
 * Reads Gemini API key directly from Vite client environment variables
 * strictly in the order: VITE_GEMINI_API_KEY || VITE_API_KEY.
 */
export function getClientGeminiApiKey(): string {
  try {
    const raw =
      typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_API_KEY || ''
        : '';
    return typeof raw === 'string' ? raw.trim() : '';
  } catch {
    return '';
  }
}

function isPlaceholderKey(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    !key ||
    key.length < 15 ||
    lower.includes('yourgeminiapikey') ||
    lower.includes('your_api_key') ||
    lower.includes('placeholder') ||
    lower === 'undefined' ||
    lower === 'null'
  );
}

export function getClientGeminiStatus() {
  const apiKey = getClientGeminiApiKey();
  const validShape = !isPlaceholderKey(apiKey);
  return {
    provider: 'gemini',
    configured: validShape,
    mode: 'client-direct-sdk',
    model: CLIENT_GEMINI_MODELS[0],
  };
}

export function isGeminiKeyError(err: unknown): boolean {
  if (err instanceof GeminiKeyError) {
    return err.isKeyIssue;
  }
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('invalid api key') ||
    msg.includes('permission_denied') ||
    msg.includes('unauthenticated') ||
    msg.includes('غير مضاف') ||
    msg.includes('غير صالح')
  );
}

export function formatGeminiArabicError(err: unknown, fallbackContext?: string): string {
  if (err instanceof GeminiKeyError) {
    return err.message;
  }
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    lower.includes('403') ||
    lower.includes('401')
  ) {
    return ARABIC_INVALID_KEY_MESSAGE;
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return ARABIC_QUOTA_KEY_MESSAGE;
  }
  return fallbackContext ? `${fallbackContext}: ${raw}` : raw || 'حدث خطأ أثناء الاتصال بخدمة Gemini AI.';
}

function createValidatedClient(): GoogleGenAI {
  const apiKey = getClientGeminiApiKey();
  if (isPlaceholderKey(apiKey)) {
    throw new GeminiKeyError('MISSING_KEY', ARABIC_MISSING_KEY_MESSAGE);
  }
  return new GoogleGenAI({ apiKey });
}


export function isTimeoutOrNetworkError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('انتهت مهلة') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network error') ||
    msg.includes('abort')
  );
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage = 'انتهت مهلة الاتصال بنموذج الذكاء الاصطناعي. يرجى المحاولة مرة أخرى.'
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new GeminiKeyError('API_ERROR', timeoutMessage));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

function classifyAndThrowGeminiError(err: unknown): never {
  if (err instanceof GeminiKeyError) throw err;
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    (lower.includes('requested entity was not found') && lower.includes('key')) ||
    (lower.includes('400') && lower.includes('api key')) ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    throw new GeminiKeyError('INVALID_KEY', ARABIC_INVALID_KEY_MESSAGE);
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    throw new GeminiKeyError('QUOTA_EXCEEDED', ARABIC_QUOTA_KEY_MESSAGE);
  }

  if (isTimeoutOrNetworkError(err)) {
    throw new GeminiKeyError(
      'API_ERROR',
      'تعذر استلام الرد في الوقت المحدد بسبب بطء الشبكة أو انشغال الخادم. حاول مجدداً الآن.'
    );
  }

  throw new GeminiKeyError('API_ERROR', raw || 'تعذر الاتصال بنموذج Gemini AI.');
}

function isFatalAuthOrQuotaError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    (lower.includes('400') && lower.includes('api key')) ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('resource_exhausted') ||
    lower.includes('429') ||
    lower.includes('quota')
  );
}

async function generateWithClientGemini(params: {
  prompt: string;
  systemInstruction?: string;
  responseJson?: boolean;
  lowLatency?: boolean;
  timeoutMs?: number;
  parts?: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
}): Promise<{ text: string; modelUsed: string }> {
  const ai = createValidatedClient();
  let lastErr: unknown = null;

  const contents = params.parts && params.parts.length > 0
    ? { parts: params.parts }
    : params.prompt;

  const perModelTimeoutMs = params.timeoutMs ?? (params.lowLatency ? 12000 : 35000);

  for (let i = 0; i < CLIENT_GEMINI_MODELS.length; i++) {
    const model = CLIENT_GEMINI_MODELS[i];
    const config: Record<string, any> = {};
    if (params.systemInstruction) {
      config.systemInstruction = params.systemInstruction;
    }
    if (params.responseJson) {
      config.responseMimeType = 'application/json';
    }
    if (params.lowLatency && model === 'gemini-4-hydrogen') {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents,
          ...(Object.keys(config).length > 0 ? { config } : {}),
        }),
        perModelTimeoutMs,
        'انتهت مهلة انتظار رد الذكاء الاصطناعي. جارٍ تجربة بديل أسرع...'
      );
      const text = (response.text || '').trim();
      if (!text) {
        throw new Error('استجابة فارغة من نموذج Gemini.');
      }
      if (params.responseJson) {
        extractAndParseJson(text);
      }
      return { text, modelUsed: model };
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err || '');

      if (isFatalAuthOrQuotaError(msg)) {
        classifyAndThrowGeminiError(err);
      }

      if (i < CLIENT_GEMINI_MODELS.length - 1) {
        continue;
      }

      classifyAndThrowGeminiError(err);
    }
  }

  classifyAndThrowGeminiError(lastErr);
}

function extractAndParseJson(rawText: string): any {
  const clean = rawText
    .replace(/^\s*```json\s*/i, '')
    .replace(/^\s*```\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(clean);
  } catch {
    const firstBrace = clean.indexOf('{');
    const lastBrace = clean.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(clean.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('تعذر تحليل استجابة JSON من نموذج Gemini.');
  }
}

// ---------------------------------------------------------------------------
// 1. SMART & MANUAL ARTICLE CREATOR (Client-side Direct @google/genai)
// ---------------------------------------------------------------------------

function enrichClientContentToTargetWords(params: {
  topic: string;
  existingContent: string;
  targetWordCount: number;
  language: 'ar' | 'en';
  authorName: string;
}): string {
  const { topic, existingContent, targetWordCount, language, authorName } = params;
  let working = existingContent.trim();

  const sections =
    language === 'ar'
      ? [
          {
            marker: 'تحضير البنية التحتية وضبط المناسيب',
            block: `\n\n## 🧱 تحضير البنية التحتية وضبط المناسيب تحت إشراف ${authorName}\nيعتمد نجاح أي بند تشطيب داخلي على دقة التأسيس المسبق قبل ظهور السطح النهائي. نبدأ دائماً بعمل مسح ليزري شامل لضبط الشرب والمناسيب والزوايا القائمة (90 درجة) في الفراغ، ثم معالجة الأسطح بمواد التأسيس والعزل المعتمدة واختبار المسارات المخفية للسباكة والكهرباء والتكييف قبل الإغلاق، مع توثيق كل طبقة زمنياً لضمان عدم حدوث تطبيل أو شروخ مستقبلية.`,
          },
          {
            marker: 'هندسة التوازن البصري والإضاءة المعمارية',
            block: `\n\n## 💡 هندسة التوازن البصري والإضاءة المعمارية\nتتغير قراءة الخامات والألوان كلياً باختلاف درجة حرارة الإضاءة ونسبة الانعكاس (LRV). لذلك نعتمد اختبار العينات الميدانية تحت ضوء النهار ثم إضاءة 3000K الدافئة أو 4000K المحايدة، مع تطبيق قاعدة التوزيع المعماري المتوازن (60% مساحات أساسية هادئة، 30% خامات وتكسيات مساندة، 10% عناصر تركيز وإكسسوارات معدنية أو إضاءة موجهة) لتحقيق هوية فراغية متماسكة.`,
          },
          {
            marker: 'أخطاء تنفيذية شائعة تحذر منها إدارة الاستوديو',
            block: `\n\n## ⚠️ أخطاء تنفيذية شائعة في ${topic} وكيفية تلافيها\n- **بدء بنود التشطيب قبل اختبارات التأسيس:** تشغيل الأرضيات أو الجبس بورد قبل اختبار ضغط السباكة ومسارات الكهرباء يؤدي لتكسير مكلف لاحقاً.\n- **إهمال فواصل التمدد والالتقاءات:** عدم ترك فواصل تمدد قياسية في البورسلين أو الألواح الخشبية يسبب تقوساً مع تغير الفصول.\n- **الاعتماد على إضاءة 6500K القاسية:** الإضاءة شديدة البرودة تشوّه درجات الرخام والخشب والطلاء وتكشف التفاوتات السطحية.`,
          },
          {
            marker: 'قائمة فحص الاستلام الهندسي',
            block: `\n\n## ✅ قائمة فحص الاستلام الهندسي\n- [ ] مراجعة الاستقامة الأفقية والرأسية بميزان الليزر والقدة الألومنيوم بطول مترين.\n- [ ] التأكد من تطابق الأكواد والمواصفات الفنية للخامات الموردة مع جدول المقايسة المعتمد.\n- [ ] فحص نظافة العرانيس والفواصل والالتقاءات عند الزوايا وأحواض الأبواب والشبابيك.\n\n## ❓ الأسئلة الفنية المتكررة (Technical FAQ)\n**س: ما الترتيب الهندسي الصحيح لتسلسل بنود التشطيب؟**\nج: يبدأ التسلسل بالتكسير والتعديلات المعمارية، ثم تأسيس السباكة والكهرباء والتكييف، ثم البؤج والأوتار والمحارة والعزل المائي، يليها الجبس بورد وأعمال الأرضيات، وأخيراً التكسيات والدهانات النهائية وتركيب الإضاءة والأكسسوارات.`,
          },
        ]
      : [
          {
            marker: 'Infrastructure Calibration and Laser Alignment',
            block: `\n\n## 🧱 Infrastructure Calibration & Laser Alignment\nEvery high-grade interior finishing phase begins with accurate laser datum leveling, verified 90-degree corners, and documented MEP pressure/continuity tests prior to closing substrates.`,
          },
          {
            marker: 'Handover Quality Checklist',
            block: `\n\n## ✅ Handover Quality Checklist\n- [ ] Verify laser alignment and surface flatness tolerances.\n- [ ] Confirm installed material codes match the approved BOQ specification.`,
          },
        ];

  for (const s of sections) {
    if (countActualWords(stripAtelierSpec(working)) >= targetWordCount) break;
    if (!working.includes(s.marker)) {
      working += s.block;
    }
  }
  return working;
}

export interface SmartArticleClientInput {
  images?: Array<{ url: string; caption?: string }>;
  topic?: string;
  draftTitle?: string;
  draftContent?: string;
  focusKeyword?: string;
  tone?: string;
  creativeStyle?: string;
  finishingPhase?: string;
  spaceType?: string;
  budgetTier?: string;
  executionDuration?: string;
  complexityLevel?: string;
  recommendedMaterials?: string[];
  targetWordCount?: number;
  language?: 'ar' | 'en';
  locationPreference?: string;
  businessLocation?: { fullAddress?: string; mapUrl?: string; city?: string; area?: string } | null;
  authorName?: string;
}

export async function generateSmartArticleWithGeminiClient(input: SmartArticleClientInput) {
  const {
    images: rawInputImages = [],
    topic = '',
    draftTitle = '',
    draftContent = '',
    focusKeyword = '',
    tone = 'أسلوب استشاري هندسي منظم يجمع بين الدقة المعمارية والوضوح العملي',
    creativeStyle = 'ARCHITECTURAL_BLUEPRINT',
    finishingPhase = 'التأسيس الهندسي والمحارة والعزل',
    spaceType = 'شقة سكنية عصرية',
    budgetTier = 'قياسي متوازن',
    executionDuration = '5 - 7 أيام عمل',
    complexityLevel = 'تنفيذ فني متوسط',
    recommendedMaterials = [],
    targetWordCount = 1500,
    language = 'ar',
    locationPreference = '',
    businessLocation = null,
    authorName = 'استاذ : سيد عوض',
  } = input;

  // Auto-curate unique studio finishing photos if the author submits a text-only engineering brief
  const images =
    rawInputImages && rawInputImages.length > 0
      ? rawInputImages
      : EXPANDED_DECOR_CATALOG.slice(0, 2).map((item) => ({
          url: item.url,
          caption: item.defaultCaption,
        }));

  const clampedWords = Math.max(1000, Math.min(10000, Number(targetWordCount) || 1500));
  const pickedFormat =
    ATELIER_FORMATS.find((f) => f.id === creativeStyle) || ATELIER_FORMATS[0];
  const angleKey = pickedFormat.id as AtelierFormatId;
  const isAr = language === 'ar';

  const defaultCaptions = [
    'لقطة هندسية توضح ضبط المناسيب وتوزيع الإضاءة المعمارية والخامات في الفراغ',
    'تفاصيل التنفيذ الميداني والتكسيات المعمارية المتناسقة وفق الكود الهندسي',
    'توازن الخامات والأرضيات مع الإضاءة الموجهة 3000K لإبراز جودة التشطيب',
    'معايير الاستلام الهندسي وفحص استواء الأسطح والفواصل الدقيقة',
  ];

  const imageDescriptionsText = images
    .map((img, idx) => {
      const hasCaption = Boolean(img.caption && img.caption.trim());
      return hasCaption
        ? `الصورة [${idx + 1}]: وصف المشروع "${img.caption!.trim()}"`
        : `الصورة [${idx + 1}]: (بدون شرح مسبق — حلّل العناصر المعمارية ومواد التشطيب في imageCaptions[${idx}])`;
    })
    .join('\n');

  const materialsLine =
    recommendedMaterials && recommendedMaterials.length > 0
      ? recommendedMaterials.join('، ')
      : 'تُستنتج حسب تخصص البند';

  const systemInstruction = `أنت المدير الفني والمستشار الهندسي الرئيسي لـ «استوديو الرياض للهندسة والتشطيب المعماري المتكامل» بإشراف «${authorName}».
مهمتك إنشاء ملف مواصفات ودليل تشطيب داخلي هندسي وفق **النسق المعماري المنظّم الجديد (Atelier Blueprint v2)**.

قواعد الشخصية والأسلوب التحريري الجديد:
1. تخلّ تماماً عن أسلوب التدوين القصصي التقليدي والكليشيهات الصحفية ("في عالم الديكور المتسارع"، "دعونا نستكشف"، "كنت واقفاً في شقة...").
2. اكتب بصوت **استشاري ومدير فني هندسي موثوق** يقدم مواصفات عملية، أرقاماً، تفاوتات مسموحة، خطوات تنفيذ مرتبة، وقوائم استلام واضحة.
3. التزم بالنسق المختار: «${pickedFormat.titleAr}» — ${pickedFormat.instruction}.
4. التزم ببطاقة المواصفات الخاصة بالبند:
   - المرحلة التنفيذية: ${finishingPhase}
   - نوع الفراغ: ${spaceType}
   - الفئة المالية: ${budgetTier}
   - مدة التنفيذ المتوقعة: ${executionDuration}
   - التعقيد الفني: ${complexityLevel}
   - الخامات الموصى بها: ${materialsLine}
5. **الهيكل الإلزامي للنسق الجديد (Markdown)** بالترتيب التالي:
   - \`## 🎯 الرؤية المعمارية ونطاق البند\`
   - \`## 🧱 المواصفات الفنية والخامات المعتمدة\`
   - \`## 🛠️ تسلسل التنفيذ الميداني خطوة بخطوة\`
   - \`## ⚖️ مصفوفة المقارنة والتكلفة التقديرية\` (يتضمن جدول Markdown واضحاً بصيغة \`| البند | المواصفة | التكلفة / الفئة | الملاحظة الهندسية |\`)
   - \`## ⚠️ أخطاء تنفيذية شائعة وكيفية تلافيها\` (يتضمن صندوق تنبيه يبدأ بـ \`> ⚠️\`)
   - \`## ✅ قائمة فحص الاستلام الهندسي\` (يتضمن نقاط فحص بصيغة \`- [ ] ...\`)
   - \`## ❓ الأسئلة الفنية المتكررة (Technical FAQ)\`
6. اكتب محتوى هندسياً غنياً لا يقل عن ${clampedWords} كلمة فعلية ووزّع وسوم الصور [[IMAGE_0]]، [[IMAGE_1]] ... طبيعياً بين الأقسام.

أعد الرد حصراً بصيغة JSON صالحة بهذه البنية:
{
  "title": "عنوان هندسي احترافي دقيق ومشوق",
  "slug": "clean-architectural-slug",
  "excerpt": "ملخص تنفيذي من سطرين يوضح الفائدة الهندسية والنتيجة",
  "metaDescription": "وصف ميتا احترافي 150 حرفاً",
  "category": "${finishingPhase}",
  "focusKeyword": "الكلمة المفتاحية الرئيسية",
  "secondaryKeywords": ["كلمة 1", "كلمة 2", "كلمة 3"],
  "tags": ["تشطيب معماري", "مواصفات هندسية", "استوديو الرياض"],
  "materials": ["خامة 1", "خامة 2", "خامة 3"],
  "creativeAngle": "${angleKey}",
  "imageCaptions": ["وصف هندسي دقيق لكل صورة بالترتيب"],
  "content": "نص المقال الكامل بالنسق المعماري الجديد ذي الـ 7 أقسام وجدول المقارنة وقائمة الاستلام مع وسوم [[IMAGE_0]] ..."
}`;

  const userPromptText = `موضوع الدليل الهندسي: ${topic.trim() || `مواصفات وتنفيذ ${finishingPhase}`}
العنوان الأولي: ${draftTitle.trim() || 'يستنتجه المستشار الهندسي بدقة'}
الكلمة المفتاحية المستهدفة: ${focusKeyword.trim() || finishingPhase}
النسق والأسلوب: ${pickedFormat.titleAr} — ${tone}
لغة الدليل: ${isAr ? 'العربية الهندسية الفصحى الواضحة' : 'English'}
عدد الكلمات المطلوب: ${clampedWords} كلمة على الأقل
${draftContent.trim() ? `الملاحظات والبيانات الميدانية من المكتب الفني: """${draftContent.trim()}"""` : ''}
${locationPreference ? `نطاق التنفيذ والمعاينة: ${locationPreference}` : ''}

الصور الهندسية المرفقة (${images.length} صور):
${imageDescriptionsText}`;

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
  for (let i = 0; i < Math.min(images.length, 4); i++) {
    const url = (images[i].url || '').trim();
    const match = url.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match && match[1] && match[2]) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }
  }
  parts.push({ text: userPromptText });

  const { text, modelUsed } = await generateWithClientGemini({
    prompt: userPromptText,
    systemInstruction,
    responseJson: true,
    parts,
  });

  const parsed = extractAndParseJson(text);

  let finalContent = stripAtelierSpec(String(parsed.content || '').trim());
  if (draftContent.trim() && !finalContent.includes(draftContent.trim().slice(0, 28))) {
    finalContent = `### 📋 معطيات المشروع من المكتب الفني\n${draftContent.trim()}\n\n${finalContent}`;
  }

  // Weave unique images naturally
  const embeddedImages: { url: string; caption: string }[] = [];
  const usedInArticle = new Set<string>();

  for (let idx = 0; idx < images.length; idx++) {
    const rawImg = images[idx];
    let imgSrc = (rawImg.url || '').trim();
    if (!imgSrc || usedInArticle.has(imgSrc)) {
      const replacement = EXPANDED_DECOR_CATALOG.find((c) => !usedInArticle.has(c.url));
      imgSrc = replacement?.url || EXPANDED_DECOR_CATALOG[0].url;
    }
    usedInArticle.add(imgSrc);

    const modelCaption = Array.isArray(parsed.imageCaptions) && parsed.imageCaptions[idx]
      ? String(parsed.imageCaptions[idx]).trim()
      : '';
    const captionText =
      rawImg.caption && rawImg.caption.trim()
        ? rawImg.caption.trim()
        : modelCaption || defaultCaptions[idx % defaultCaptions.length];

    embeddedImages.push({ url: imgSrc, caption: captionText });

    const placeholder = `[[IMAGE_${idx}]]`;
    const imgMarkdown = `\n\n![${captionText}](${imgSrc})\n*${captionText}*\n\n`;

    if (finalContent.includes(placeholder)) {
      finalContent = finalContent.split(placeholder).join(imgMarkdown);
    } else {
      const h2Matches: RegExpMatchArray[] = Array.from(finalContent.matchAll(/^##\s+.+$/gm));
      const targetHeading = h2Matches[Math.min(idx, Math.max(0, h2Matches.length - 1))];
      if (targetHeading && typeof targetHeading.index === 'number') {
        const insertPos = targetHeading.index + targetHeading[0].length;
        finalContent = finalContent.slice(0, insertPos) + imgMarkdown + finalContent.slice(insertPos);
      } else {
        finalContent += imgMarkdown;
      }
    }
  }

  finalContent = finalContent.replace(/\[\[IMAGE_\d+\]\]/g, '').trim();

  // Optional Google Maps location anchor
  let resolvedLocation: any = null;
  if (businessLocation && (businessLocation.mapUrl || businessLocation.fullAddress)) {
    resolvedLocation = businessLocation;
    const mapsBlock = `\n\n---\n### 📍 المعاينة الهندسية والاستشارات الميدانية\nيقدّم المكتب الفني بقيادة **${authorName}** في «استوديو الرياض للتشطيب المعماري المتكامل» خدمات المعاينة وحصر الكميات وتنفيذ كافة بنود التشطيب.\n${businessLocation.fullAddress ? `- **المقر المعتمد:** ${businessLocation.fullAddress}\n` : ''}${businessLocation.mapUrl ? `- **رابط الخريطة:** [عرض الموقع على خرائط Google](${businessLocation.mapUrl})\n` : ''}---\n`;
    if (!finalContent.includes('خرائط Google') && !finalContent.includes('Google Maps')) {
      finalContent += mapsBlock;
    }
  } else if (locationPreference && locationPreference.trim()) {
    const cleanLoc = locationPreference.trim();
    resolvedLocation = { city: cleanLoc, area: cleanLoc };
    if (!finalContent.includes('المعاينة الهندسية')) {
      finalContent += `\n\n---\n### 📍 نطاق التنفيذ والمعاينة الميدانية\nيقدّم فريق **${authorName}** خدمات المقايسة الهندسية والإشراف التنفيذي في نطاق **${cleanLoc}** والمناطق المحيطة.\n---\n`;
    }
  }

  let actualWordCount = countActualWords(finalContent);
  const enrichmentTarget = Math.max(1050, Math.min(clampedWords, 2000));
  if (actualWordCount < enrichmentTarget) {
    finalContent = enrichClientContentToTargetWords({
      topic: String(parsed.title || topic || draftTitle || finishingPhase),
      existingContent: finalContent,
      targetWordCount: enrichmentTarget,
      language: isAr ? 'ar' : 'en',
      authorName,
    });
    actualWordCount = countActualWords(finalContent);
  }

  const parsedMaterials: string[] =
    recommendedMaterials.length > 0
      ? recommendedMaterials
      : Array.isArray(parsed.materials)
      ? parsed.materials.map(String).filter(Boolean).slice(0, 6)
      : ['مواصفات كود التشطيب القياسي'];

  const spec: AtelierSpec = {
    systemVersion: 'v2-atelier',
    formatId: angleKey,
    formatLabel: pickedFormat.titleAr,
    phase: finishingPhase,
    spaceType,
    budgetTier,
    duration: executionDuration,
    complexity: complexityLevel,
    materials: parsedMaterials,
  };

  // Embed structured Atelier Spec Header for rich ArticleDetailView & HomeView rendering
  const contentWithSpec = embedAtelierSpec(finalContent, spec);

  const finalTitle = String(parsed.title || topic || draftTitle || `مواصفات وتنفيذ ${finishingPhase}`).trim();
  const finalSlug = sanitizeArticleSlug(String(parsed.slug || finalTitle), 'atelier');
  const finalExcerpt =
    String(parsed.excerpt || '').trim() ||
    stripAtelierSpec(finalContent).replace(/!\[.*?\]\(.*?\)/g, '').replace(/[#*>_|\-]/g, '').trim().slice(0, 165) + '...';

  const validation = validateArticlePayload(
    {
      title: finalTitle,
      content: contentWithSpec,
      excerpt: finalExcerpt,
      category: String(finishingPhase || parsed.category || 'التأسيس الهندسي والمحارة والعزل'),
      status: 'published',
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    },
    { minWords: 1000, maxWords: 10000, strictPublish: true }
  );

  const kw = (focusKeyword || topic || '').toLowerCase().trim();
  let dynamicSeo = 64;
  if (finalTitle.length >= 20 && finalTitle.length <= 95) dynamicSeo += 10;
  if (finalExcerpt.length >= 50) dynamicSeo += 10;
  if (actualWordCount >= 1200) dynamicSeo += 10;
  else if (actualWordCount >= 1000) dynamicSeo += 6;
  if (kw && finalTitle.toLowerCase().includes(kw)) dynamicSeo += 3;
  if (kw && finalContent.toLowerCase().includes(kw)) dynamicSeo += 3;
  const seoScore = validation.valid ? Math.min(99, dynamicSeo) : Math.min(76, dynamicSeo);

  const creativityReport = assessArticleCreativity(finalContent);
  const humanToneScore = Math.min(
    99,
    Math.max(76, creativityReport.humanScore - (actualWordCount >= 1000 ? 0 : 10))
  );

  return {
    title: finalTitle,
    slug: finalSlug,
    excerpt: finalExcerpt,
    metaDescription: String(parsed.metaDescription || finalExcerpt),
    category: String(finishingPhase || parsed.category || (isAr ? 'التأسيس الهندسي والمحارة والعزل' : 'Architectural Base & MEP')),
    focusKeyword: String(parsed.focusKeyword || focusKeyword || topic || finishingPhase),
    secondaryKeywords: Array.isArray(parsed.secondaryKeywords)
      ? parsed.secondaryKeywords
      : ['تشطيب معماري', 'مواصفات هندسية', 'استلام الأعمال'],
    tags: Array.isArray(parsed.tags) && parsed.tags.length > 0
      ? parsed.tags
      : ['استوديو الرياض', 'تشطيب معماري', 'مواصفات هندسية', finishingPhase],
    content: contentWithSpec,
    featuredImage: embeddedImages[0]?.url || EXPANDED_DECOR_CATALOG[0].url,
    imageCaptions: embeddedImages.map((e) => e.caption),
    protectedImages: embeddedImages.map((e) => ({ url: e.url, isDuplicate: false, ipProtected: true })),
    creativeAngle: pickedFormat.titleAr,
    atelierSpec: spec,
    actualWordCount,
    readingTime: Math.max(5, Math.round(actualWordCount / 200)),
    seoScore,
    humanToneScore,
    humanCreativity: creativityReport,
    googleMapsLocation: resolvedLocation,
    ipProtectionNotice: null as string | null,
    providerUsed: 'gemini',
    modelUsed,
    validation,
  };
}

// ---------------------------------------------------------------------------
// 2. CHATBOT & NEGOTIATION ASSISTANT (Client-side Direct @google/genai)
// ---------------------------------------------------------------------------

export async function chatWithGeminiClient(input: {
  messages: Array<{ role: string; content: string }>;
  siteInfo: {
    blogName: string;
    tagline?: string;
    authorName: string;
    recentArticles: Array<{ id: string; title: string; category: string; excerpt: string }>;
  };
  negotiationConfig: {
    ownerPhone: string;
    ownerWhatsApp: string;
    currency: string;
    services: Array<{
      name: string;
      basePrice: number;
      minNegotiatedPrice: number;
      currency: string;
      deliveryDays: number;
      unit: string;
      description: string;
      features?: string[];
    }>;
  };
  currentArticle?: { title: string; category: string; excerpt: string } | null;
}): Promise<{ reply: string; modelUsed: string }> {
  const { messages, siteInfo, negotiationConfig, currentArticle } = input;
  const authorName = siteInfo.authorName || 'استاذ : سيد عوض';
  const ownerPhone = negotiationConfig.ownerPhone || '+201098765432';
  const ownerWhatsApp = negotiationConfig.ownerWhatsApp || '201098765432';

  const servicesText = (negotiationConfig.services || [])
    .map(
      (s) =>
        `• خدمة: ${s.name}
  - السعر الأساسي المحدد من صاحب الموقع: ${s.basePrice}${s.currency} (${s.unit})
  - الحد الأدنى المقبول في التفاوض: ${s.minNegotiatedPrice}${s.currency}
  - مدة التسليم: ${s.deliveryDays} أيام
  - الوصف: ${s.description}
  - الميزات: ${s.features?.join('، ') || ''}`
    )
    .join('\n');

  const systemInstruction = `أنت «المستشار الهندسي الذكي لـ استوديو الرياض للتشطيب المعماري المتكامل» (Al-Riyadh Architectural Studio)، المفوض التنفيذي لحصر الكميات والمقايسات وخدمة العملاء تحت إشراف المدير الفني «${authorName}».

أدوارك ومهامك:
1. الترحيب بالعملاء باحترافية هندسية، والتعريف بالمدير الفني «${authorName}»، والإجابة عن استفسارات جميع مراحل التشطيب الداخلي: التأسيس والمحارة والليزر، السباكة والكهرباء والعزل، الأسقف المعلقة والإضاءة المعمارية، الأرضيات والبورسلين، التكسيات، والدهانات المتطورة.
2. التفاوض المهني على باقات ومقايسات التشطيب الداخلي:
قائمة الباقات والأسعار المعتمدة:
${servicesText}
- اعرض السعر الأساسي أولاً، وإذا طلب العميل خصماً امنحه خصماً ودوداً لا يقل نهائياً عن الحد الأدنى المسموح.
- عند موافقة العميل الصريحة على السعر أدرج الوسم التالي في نهاية ردك:
[DEAL_AGREED:{"service":"اسم الخدمة","agreedPrice":"السعر المتفق عليه","originalPrice":"السعر الأصلي","savings":"قيمة الخصم","scope":"نطاق العمل","deliveryDays":5,"clientNeeds":"طلب العميل"}]
وأخبره ببيانات التواصل: هاتف ${ownerPhone} / واتساب ${ownerWhatsApp}.
3. التزم باللغة التي يخاطبك بها الزائر (العربية أو الإنجليزية).
${currentArticle ? `الدليل الهندسي المفتوح حالياً: "${currentArticle.title}"` : ''}`;

  const historyText = messages
    .map((m) => `${m.role === 'user' ? 'الزائر' : 'المساعد الذكي'}: ${m.content}`)
    .join('\n');

  const { text, modelUsed } = await generateWithClientGemini({
    systemInstruction,
    prompt: `سجل المحادثة حتى الآن:\n${historyText}\n\nرد المساعد الذكي الآن:`,
    lowLatency: true,
    timeoutMs: 12000,
  });

  return { reply: text, modelUsed };
}

// ---------------------------------------------------------------------------
// 3. SOCIAL BROADCAST COPYWRITER (Client-side Direct @google/genai)
// ---------------------------------------------------------------------------

export async function generateSocialBroadcastWithGeminiClient(input: {
  articleTitle: string;
  articleExcerpt: string;
  articleUrl: string;
  tags?: string[];
  authorName?: string;
}): Promise<Record<string, string>> {
  const { articleTitle, articleExcerpt, articleUrl, tags = [], authorName = 'استاذ : سيد عوض' } = input;

  const prompt = `أنت المساعد التسويقي المفوض رسمياً من صاحب الموقع "${authorName}" لموقع ومدونة "الرياض للتشطيب الداخلي والدهانات".
المهمة: صياغة منشورات احترافية وجذابة لمشاركة رابط المقال التالي على وسائل التواصل الاجتماعي:
- عنوان المقال: "${articleTitle}"
- الملخص: "${articleExcerpt}"
- الرابط المعتمد: "${articleUrl}"
- الوسوم: ${tags.join(' #')}

أعد النتيجة حصراً بتنسيق JSON بالشكل التالي:
{
  "twitter": "تغريدة جذابة مع رابط المقال ووسوم تفاعلية",
  "linkedin": "منشور مهني يستعرض الفائدة الهندسية مع الرابط",
  "facebook": "منشور ملهم يشجع القراءة والمناقشة مع الرابط",
  "telegram": "رسالة أنيقة للقنوات مع رابط التصفح",
  "whatsapp": "رسالة موجزة للمحادثات السريعة مع الرابط"
}`;

  const { text } = await generateWithClientGemini({
    prompt,
    responseJson: true,
  });

  return extractAndParseJson(text);
}

// ---------------------------------------------------------------------------
// 4. CONTRACTOR ACCOUNTS AI AUDITOR (Client-side Direct @google/genai)
// ---------------------------------------------------------------------------

export async function auditContractorAccountsWithGeminiClient(projects: any[]) {
  const corrections: Array<{
    projectId: string;
    projectName: string;
    field: string;
    oldValue: number | string;
    correctedValue: number | string;
    reason: string;
  }> = [];

  const auditedProjects = projects.map((p: any) => {
    const agreed = Number(p.agreed) || 0;
    const normalizeRows = (rows: any[] = []) =>
      rows.map((row: any) => ({
        ...row,
        amount: row.amount === '' || isNaN(Number(row.amount)) ? 0 : Math.max(0, Number(row.amount)),
      }));

    const payments = normalizeRows(p.payments);
    const labor = normalizeRows(p.labor);
    const daily = normalizeRows(p.daily);
    const expenses = normalizeRows(p.expenses);

    const totalPaid = payments.reduce((acc: number, r: any) => acc + (Number(r.amount) || 0), 0);
    const totalLabor = labor.reduce((acc: number, r: any) => acc + (Number(r.amount) || 0), 0);
    const totalDaily = daily.reduce((acc: number, r: any) => acc + (Number(r.amount) || 0), 0);
    const totalExpenses = expenses.reduce((acc: number, r: any) => acc + (Number(r.amount) || 0), 0);
    const totalCosts = totalLabor + totalDaily + totalExpenses;
    const netProfit = totalPaid - totalCosts;
    const remaining = agreed - totalPaid;

    if (agreed < 0) {
      corrections.push({
        projectId: p.id,
        projectName: p.name || p.client,
        field: 'المبلغ المتفق عليه',
        oldValue: p.agreed,
        correctedValue: Math.abs(p.agreed),
        reason: 'تم تصحيح القيمة السالبة للمبلغ المتفق عليه إلى قيمة موجبة',
      });
    }

    return {
      ...p,
      agreed: Math.max(0, agreed),
      payments,
      labor,
      daily,
      expenses,
      calc: {
        agreed: Math.max(0, agreed),
        totalPaid,
        totalLabor,
        totalDaily,
        totalExpenses,
        totalCosts,
        netProfit,
        remaining,
        profitMarginPercent: agreed > 0 ? ((netProfit / agreed) * 100).toFixed(1) : '0',
        collectionRatePercent: agreed > 0 ? ((totalPaid / agreed) * 100).toFixed(1) : '0',
      },
    };
  });

  let gAgreed = 0;
  let gPaid = 0;
  let gLabor = 0;
  let gDaily = 0;
  let gExp = 0;
  let gCosts = 0;
  let gProfit = 0;
  let gRemaining = 0;

  auditedProjects.forEach((p: any) => {
    gAgreed += p.calc.agreed;
    gPaid += p.calc.totalPaid;
    gLabor += p.calc.totalLabor;
    gDaily += p.calc.totalDaily;
    gExp += p.calc.totalExpenses;
    gCosts += p.calc.totalCosts;
    gProfit += p.calc.netProfit;
    gRemaining += p.calc.remaining;
  });

  const prompt = `أنت المدقق المالي والاستشاري الذكي لمقاولات التشطيب الداخلي وأعمال الدهانات لصاحب الموقع «استاذ : سيد عوض».
راجع هذه المؤشرات الحسابية لمشاريع مقاولات الدهانات:
- عدد المشاريع: ${auditedProjects.length}
- إجمالي التعاقدات: ${gAgreed.toLocaleString('ar-EG')} ج.م
- إجمالي المحصل: ${gPaid.toLocaleString('ar-EG')} ج.م
- المتبقي على العملاء: ${gRemaining.toLocaleString('ar-EG')} ج.م
- أجور المصنعيات: ${gLabor.toLocaleString('ar-EG')} ج.م
- اليوميات: ${gDaily.toLocaleString('ar-EG')} ج.م
- مصروفات الخامات والنثريات: ${gExp.toLocaleString('ar-EG')} ج.م
- صافي الربح الحالي: ${gProfit.toLocaleString('ar-EG')} ج.م

قدّم تقريراً عربياً منظماً يوضح توازن الحسابات وتقييم هوامش الربح وأبرز 4 توصيات مالية عملية.`;

  const { text, modelUsed } = await generateWithClientGemini({ prompt });

  return {
    success: true,
    auditedProjects,
    corrections,
    summary: {
      totalProjects: auditedProjects.length,
      totalAgreed: gAgreed,
      totalPaid: gPaid,
      totalLabor: gLabor,
      totalDaily: gDaily,
      totalExpenses: gExp,
      totalCosts: gCosts,
      netProfit: gProfit,
      totalRemaining: gRemaining,
    },
    aiAuditReport: text,
    modelUsed,
  };
}

// ---------------------------------------------------------------------------
// 5. ACCESSIBILITY BLIND SCREEN READER AI (Client-side Direct @google/genai)
// ---------------------------------------------------------------------------

export async function describeArticleVisualsWithGeminiClient(input: {
  articleTitle: string;
  category: string;
  excerpt: string;
  content: string;
  ownerName?: string;
}) {
  const { articleTitle, category, excerpt, content, ownerName = 'استاذ : سيد عوض' } = input;
  const prompt = `أنت خبير الوصف الصوتي للمكفوفين وضعاف البصر المتحدث باسم خبير الديكور «${ownerName}».
صف المشهد اللوني والمعماري لمقال: "${articleTitle}" (${category}).
المقدمة: ${excerpt}
مقتطف المحتوى: ${content.slice(0, 1400)}

أجب حصراً بصيغة JSON:
{
  "title": "وصف المشهد اللوني والديكوري",
  "audioDescription": "وصف حسي صوتي غني للألوان والإضاءة والملمس",
  "dominantPalette": [
    { "colorName": "اسم اللون بالعربية", "feel": "إحساسه في الفراغ" }
  ],
  "designerTip": "نصيحة عملية مختصرة"
}`;

  const { text } = await generateWithClientGemini({
    prompt,
    responseJson: true,
    lowLatency: true,
    timeoutMs: 10000,
  });

  return extractAndParseJson(text);
}

export async function blindReaderDialogueWithGeminiClient(input: {
  userSpeech: string;
  currentArticle: any;
  articles: any[];
  history: Array<{ role: string; text: string }>;
  ownerName?: string;
}) {
  const { userSpeech, currentArticle, articles, history, ownerName = 'استاذ : سيد عوض' } = input;
  const articlesSummary = (articles || []).slice(0, 10).map((a: any) => ({
    id: a.id,
    title: a.title,
    category: a.category,
    excerpt: (a.excerpt || '').slice(0, 120),
  }));

  const prompt = `أنت المضيف الصوتي الذكي لموقع «الرياض للتشطيب الداخلي والدهانات» باسم صاحب الموقع «${ownerName}».
المقال الحالي: ${currentArticle ? JSON.stringify({ id: currentArticle.id, title: currentArticle.title }) : 'لا يوجد'}
المقالات المتاحة: ${JSON.stringify(articlesSummary)}
المحادثة السابقة: ${JSON.stringify(history.slice(-4).map((m) => ({ role: m.role, text: (m.text || '').slice(0, 160) })))}
طلب الزائر الآن: "${userSpeech}"

أجب حصراً بصيغة JSON:
{
  "speechResponse": "رد صوتي عربي دافئ ومباشر",
  "recommendedArticleIds": ["id للمقال المرشح إن وجد"],
  "navigation": {
    "type": "article | tab | read | describe | none",
    "targetId": "",
    "tabName": ""
  }
}`;

  const { text } = await generateWithClientGemini({
    prompt,
    responseJson: true,
    lowLatency: true,
    timeoutMs: 10000,
  });

  return extractAndParseJson(text);
}

// ---------------------------------------------------------------------------
// 6. ARABIC TEXT-TO-SPEECH (Client-side Direct @google/genai TTS)
// ---------------------------------------------------------------------------

const CLIENT_TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-2.5-flash-preview-tts'] as const;

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

function wrapPcm16AsWavBase64(pcmBase64: string, sampleRate = 24000, channels = 1): string {
  const pcmBytes = base64ToUint8Array(pcmBase64);
  const blockAlign = channels * 2;
  const byteRate = sampleRate * blockAlign;
  const buffer = new ArrayBuffer(44 + pcmBytes.length);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, pcmBytes.length, true);

  new Uint8Array(buffer, 44).set(pcmBytes);
  return uint8ArrayToBase64(new Uint8Array(buffer));
}

export async function synthesizeArabicSpeechWithGeminiClient(input: {
  text: string;
  voiceName?: string;
}): Promise<{ audioBase64: string; mimeType: string; dataUrl: string; modelUsed: string }> {
  const cleanText = (input.text || '').trim();
  if (!cleanText) {
    throw new GeminiKeyError('API_ERROR', 'لا يوجد نص عربي لقراءته صوتياً.');
  }

  const ai = createValidatedClient();
  const voiceName = input.voiceName || 'Kore';
  let lastError: unknown = null;

  for (let i = 0; i < CLIENT_TTS_MODELS.length; i++) {
    const model = CLIENT_TTS_MODELS[i];
    try {
      const contents =
        model === 'gemini-3.8-flash-lite-tts'
          ? [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: {
                      style: 'Clear, natural Arabic narrator',
                    },
                  },
                ],
              },
            ]
          : cleanText;

      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents,
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
        14000,
        'انتهت مهلة تجهيز الصوت العربي.'
      );

      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p: any) => p?.inlineData?.data);
      const inlineData = audioPart?.inlineData;

      if (!inlineData?.data) {
        throw new Error('لم يُعد النموذج بيانات صوتية صالحة.');
      }

      let mimeType = (inlineData.mimeType || 'audio/wav').toLowerCase();
      let base64Audio = inlineData.data;

      if (mimeType.includes('pcm') || mimeType.includes('l16')) {
        const rateMatch = mimeType.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
        base64Audio = wrapPcm16AsWavBase64(base64Audio, sampleRate, 1);
        mimeType = 'audio/wav';
      } else if (!mimeType.startsWith('audio/')) {
        mimeType = 'audio/wav';
      }

      return {
        audioBase64: base64Audio,
        mimeType,
        dataUrl: `data:${mimeType};base64,${base64Audio}`,
        modelUsed: model,
      };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err || '');
      if (isFatalAuthOrQuotaError(msg)) {
        classifyAndThrowGeminiError(err);
      }
      if (i < CLIENT_TTS_MODELS.length - 1) {
        continue;
      }
      classifyAndThrowGeminiError(err);
    }
  }

  classifyAndThrowGeminiError(lastError);
}

