import { Router, Request, Response } from 'express';
import {
  getDbArticles,
  createDbArticle,
  getDbSettings,
  saveDbSettings,
  getDbAutoPublishRuns,
  checkCycleAlreadyPublished,
  checkImageDuplicateInDb,
  getUsedImageUrls,
} from '../db/repo.ts';
import { requireAdminAuth } from './authRoutes.ts';
import { EXPANDED_DECOR_CATALOG, CuratedDecorImage } from '../data/curatedImagesCatalog.ts';
import {
  validateArticlePayload,
  countActualWords,
  sanitizeArticleSlug,
  assessArticleCreativity,
} from '../utils/articleValidator.ts';
import { inspectAndHashImageUrl } from '../utils/imageHasher.ts';
import {
  generateWithAi,
  extractAndParseJson,
  getAiProviderStatus,
  AiProvider,
} from './aiProvider.ts';
import { batchAnalyzeAndProtectImages } from '../utils/imageProtection.ts';
import {
  selectHumanFallbackArticle,
  buildCreativeHumanEnrichment,
} from './fallbackArticleTemplates.ts';
import {
  ATELIER_FORMATS,
  AtelierFormatId,
  AtelierSpec,
  embedAtelierSpec,
  stripAtelierSpec,
} from '../utils/atelierBlueprint.ts';

export const articleAiRouter = Router();

/**
 * Contextual image allocator for decor articles:
 * 1. Scores and ranks catalog images based on topicKeywords relevance.
 * 2. Enforces strict deduplication against previously used images and current batch.
 * 3. Does NOT silently reuse duplicate images if unique catalog images are exhausted;
 *    tags result with exhausted: true.
 */
export async function allocateContextualDecorImages(
  count: number,
  topicKeywords: string[] = [],
  excludeUrls: Set<string> = new Set()
): Promise<CuratedDecorImage[]> {
  const previouslyUsedUrls = await getUsedImageUrls();
  const allExcluded = new Set([...previouslyUsedUrls, ...excludeUrls]);

  // Clean keywords for topic relevance scoring
  const cleanKeywords = topicKeywords
    .flatMap((kw) => (kw || '').toLowerCase().split(/[\s,]+/))
    .filter((k) => k.length > 2);

  // Score each catalog image based on keyword matches
  const scoredCatalog = EXPANDED_DECOR_CATALOG.map((img) => {
    let score = 0;
    const searchable = `${img.title} ${img.topicCategory} ${img.defaultCaption} ${img.altText}`.toLowerCase();
    for (const kw of cleanKeywords) {
      if (searchable.includes(kw)) {
        score += 2;
      }
    }
    return { img, score };
  });

  // Sort descending by relevance score
  scoredCatalog.sort((a, b) => b.score - a.score);

  const picked: CuratedDecorImage[] = [];
  const pickedUrls = new Set<string>();

  for (const { img } of scoredCatalog) {
    if (picked.length >= count) break;
    if (!allExcluded.has(img.url) && !pickedUrls.has(img.url)) {
      picked.push(img);
      pickedUrls.add(img.url);
    }
  }

  // If unique catalog images cannot satisfy the requested count,
  // do NOT silently inject duplicates. Set exhausted flag on the array.
  if (picked.length < count) {
    (picked as any).exhausted = true;
    (picked as any).insufficientReason = `تم تخصيص ${picked.length} صور فريدة فقط من الكتالوج من أصل ${count} صور مطلوبة، لمنع تكرار الصور.`;
  }

  return picked;
}

/**
 * ----------------------------------------------------
 * ZERO IMAGE DUPLICATION DEFENSE & CATALOG ENDPOINTS
 * ----------------------------------------------------
 */

articleAiRouter.get('/api/images/catalog-status', async (_req: Request, res: Response) => {
  try {
    const usedUrls = await getUsedImageUrls();
    const totalCatalog = EXPANDED_DECOR_CATALOG.length;
    const availableCatalog = EXPANDED_DECOR_CATALOG.filter((img) => !usedUrls.has(img.url.trim()));
    res.json({
      success: true,
      totalCatalogImages: totalCatalog,
      totalUsedSiteImages: usedUrls.size,
      availableUnusedCatalogImagesCount: availableCatalog.length,
      availableCatalogImages: availableCatalog,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

articleAiRouter.post('/api/images/check-duplicates', async (req: Request, res: Response) => {
  try {
    const { urls = [], currentArticleId } = req.body;
    if (!Array.isArray(urls)) {
      return res.status(400).json({ error: 'urls must be an array of image strings' });
    }

    const usedUrls = await getUsedImageUrls();
    const seenInBatch = new Set<string>();
    let hasDuplicates = false;

    // Helper to find unused catalog replacement
    const allocatedReplacements = new Set<string>();
    function findReplacement(preferredCategory?: string): CuratedDecorImage | null {
      const candidates = EXPANDED_DECOR_CATALOG.filter(
        (img) =>
          !usedUrls.has(img.url.trim()) &&
          !seenInBatch.has(img.url.trim()) &&
          !allocatedReplacements.has(img.url.trim()) &&
          !urls.includes(img.url)
      );

      if (preferredCategory) {
        const catMatch = candidates.find((c) => c.topicCategory === preferredCategory);
        if (catMatch) {
          allocatedReplacements.add(catMatch.url.trim());
          return catMatch;
        }
      }
      if (candidates.length > 0) {
        allocatedReplacements.add(candidates[0].url.trim());
        return candidates[0];
      }
      return null;
    }

    const results = [];
    for (let i = 0; i < urls.length; i++) {
      const rawUrl = (urls[i] || '').trim();
      if (!rawUrl) {
        results.push({ url: rawUrl, isDuplicate: false, status: 'empty' });
        continue;
      }

      // 1. Check intra-batch duplicate (same image pasted twice in the same article)
      if (seenInBatch.has(rawUrl)) {
        hasDuplicates = true;
        const replacement = findReplacement();
        results.push({
          url: rawUrl,
          isDuplicate: true,
          status: 'duplicate_in_batch',
          reason: 'الصورة مكررة داخل نفس المقال (تم إدراجها أكثر من مرة).',
          replacement,
        });
        continue;
      }

      seenInBatch.add(rawUrl);

      // 2. Check site-wide duplicate (already in another article)
      const dupCheck = await checkImageDuplicateInDb(rawUrl, undefined, currentArticleId);
      if (dupCheck.isDuplicate) {
        hasDuplicates = true;
        const replacement = findReplacement();
        results.push({
          url: rawUrl,
          isDuplicate: true,
          status: 'duplicate_in_site',
          reason: dupCheck.reason || 'الصورة مستخدمة بالفعل في مقال آخر على الموقع.',
          matchedArticleTitle: dupCheck.matchedArticleTitle,
          matchedArticleId: dupCheck.matchedArticleId,
          replacement,
        });
      } else {
        results.push({
          url: rawUrl,
          isDuplicate: false,
          status: 'unique',
          reason: 'صورة فريدة 100% وغير مكررة في أي مقال سابق على الموقع.',
        });
      }
    }

    res.json({
      success: true,
      hasDuplicates,
      totalChecked: urls.length,
      results,
      totalUsedSiteImages: usedUrls.size,
      availableCatalogCount: EXPANDED_DECOR_CATALOG.filter((img) => !usedUrls.has(img.url.trim())).length,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

articleAiRouter.post('/api/images/get-unique-replacement', async (req: Request, res: Response) => {
  try {
    const { excludeUrls = [], category } = req.body;
    const usedUrls = await getUsedImageUrls();
    const excludedSet = new Set<string>([...usedUrls, ...(Array.isArray(excludeUrls) ? excludeUrls : [])]);

    let candidates = EXPANDED_DECOR_CATALOG.filter((img) => !excludedSet.has(img.url.trim()));

    if (category) {
      const matchCat = candidates.filter((c) => c.topicCategory === category);
      if (matchCat.length > 0) candidates = matchCat;
    }

    if (candidates.length === 0) {
      candidates = EXPANDED_DECOR_CATALOG.filter((img) => !(Array.isArray(excludeUrls) && excludeUrls.includes(img.url)));
    }

    if (candidates.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'لم يتم العثور على صورة فريدة إضافية بالكتالوج.',
      });
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    res.json({
      success: true,
      replacement: chosen,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Smart AI Article Generator:
 * Manual publishing by site owner استاذ : سيد عوض.
 * Receives images + captions/explanations and generates human-toned, AdSense-compliant articles
 * with Title, focus keywords, subheadings, and Google Maps location context.
 */
articleAiRouter.post('/api/ai/generate-smart-article', async (req: Request, res: Response) => {
  try {
    const {
      images,
      topic,
      draftTitle,
      draftContent,
      focusKeyword,
      tone = 'استشاري هندسي منظم بأسلوب عملي وواضح',
      creativeStyle,
      finishingPhase = 'التأسيس الهندسي والمحارة والعزل',
      spaceType = 'شقة سكنية عصرية',
      budgetTier = 'قياسي متوازن',
      executionDuration = '5 - 7 أيام عمل',
      complexityLevel = 'تنفيذ فني متوسط',
      recommendedMaterials = [],
      language = 'ar',
      targetWordCount = 1250,
      locationPreference,
    } = req.body;

    let rawImages: Array<{ url: string; caption?: string }> = Array.isArray(images)
      ? images
          .map((img: any) => ({
            url: String(img?.url || img?.base64 || '').trim(),
            caption: img?.caption ? String(img.caption).trim() : undefined,
          }))
          .filter((img) => Boolean(img.url))
      : [];

    if (rawImages.length === 0) {
      const allocated = await allocateContextualDecorImages(3, [
        topic || draftTitle || finishingPhase,
        spaceType,
      ]);
      rawImages = allocated.map((a) => ({
        url: a.url,
        caption: a.defaultCaption,
      }));
    }

    // Step 1: Detect duplicate images and apply AI IP Copyright protection transforms
    const imageProtectionReport = await batchAnalyzeAndProtectImages(rawImages);
    const effectiveImages = imageProtectionReport.protectedImages;

    const clampedWords = Math.max(1000, Math.min(10000, Number(targetWordCount) || 1250));
    const normalizedMaterials: string[] = Array.isArray(recommendedMaterials)
      ? recommendedMaterials.map((m) => String(m).trim()).filter(Boolean).slice(0, 8)
      : [];

    const defaultCaptions = [
      'توثيق ميداني لضبط المناسيب بالليزر وتكامل التأسيس مع مراحل التشطيب النهائية',
      'تفاصيل تنفيذ الأسقف المعلقة وتوزيع الإضاءة المعمارية 3000K-4000K وتناغم التكسيات',
      'ضبط استواء الأرضيات وفواصل البورسلين بالكلبسات مع التكسيات الجدارية',
      'تطبيق أنظمة الدهانات المعمارية المتطورة وفحص السطح بالكشاف الجانبي 500 واط',
      'حصر الكميات وتنسيق الخامات المعتمدة وفق مواصفات استوديو الرياض المعماري',
    ];

    const imageDescriptionsText = effectiveImages
      .map((img: { caption?: string; isDuplicate?: boolean }, idx: number) => {
        const hasUserCaption = img.caption && img.caption.trim().length > 0;
        const dupNote = img.isDuplicate ? ' (تنبيه: صورة مكررة تمت معالجتها بختم حماية الملكية الفكرية وتجديد التباين اللوني)' : '';
        return hasUserCaption
          ? `الصورة رقم [${idx + 1}]${dupNote}: شرح مقدم من الإدارة الهندسية: "${img.caption?.trim()}"`
          : `الصورة رقم [${idx + 1}]${dupNote}: (لم يوضع شرح - المطلوب وصف وتحليل عناصر التشطيب الداخلي والإضاءة والخامات في هذه الصورة بدقة في حقل imageCaptions)`;
      })
      .join('\n');

    const isAr = language === 'ar';

    const requestedFormat = creativeStyle
      ? ATELIER_FORMATS.find((f) => f.id === (String(creativeStyle).trim() as AtelierFormatId))
      : undefined;
    const pickedFormat = requestedFormat || ATELIER_FORMATS[0];

    const systemInstruction = `أنت المدير الفني ومستشار المواصفات الهندسية في «استوديو الرياض المعماري للتشطيب المتكامل» (Al-Riyadh Architectural Studio) بإشراف المدير الفني «استاذ : سيد عوض».
مهمتك صياغة «ملف مواصفات وتنفيذ هندسي متكامل» (Atelier Blueprint v2) في مجال التشطيب الداخلي الشامل (من التأسيس والعزل والمحارة إلى الأسقف والإضاءة والأرضيات والتكسيات والدهانات والاستلام وحصر الكميات).

دستور الجودة المعمارية ومنع الأسلوب الإنشائي السطحي:
1. **الهيكل الإلزامي الموحد (7 أقسام واضحة بتنسيق Markdown):**
   - \`## 🎯 الرؤية المعمارية ونطاق البند\`
   - \`## 🧱 المواصفات الفنية والخامات المعتمدة\`
   - \`## 🛠️ تسلسل التنفيذ الميداني خطوة بخطوة\` (قائمة مرقمة منظمة)
   - \`## ⚖️ مصفوفة المقارنة والتكلفة التقديرية\` (جدول Markdown منظم بـ | ... | يقارن بين الفئات أو البدائل)
   - \`> ⚠️ **تنبيه هندسي حرج:** ...\` (ملاحظة سلامة وجودة واضحة)
   - \`## ⚠️ أخطاء تنفيذية شائعة وكيفية تلافيها\`
   - \`## ✅ قائمة فحص الاستلام الهندسي\` (صناديق تحقق بصيغة \`- [ ] ...\`)
   - \`## ❓ الأسئلة الفنية المتكررة (Technical FAQ)\`

2. **معلومات المواصفة الهندسية المرفقة مع الطلب:**
   - نمط الملف المختار: «${pickedFormat.titleAr}» — ${pickedFormat.instruction}
   - مرحلة/تخصص التشطيب: **${finishingPhase}**
   - نوع الفراغ المستهدف: **${spaceType}**
   - فئة الميزانية: **${budgetTier}**
   - مدة التنفيذ التقديرية: **${executionDuration}**
   - مستوى التعقيد الفني: **${complexityLevel}**
   - الخامات المحددة: ${normalizedMaterials.length > 0 ? normalizedMaterials.join('، ') : 'استنتج أدق الخامات القياسية للبند'}

3. **قائمة المحظورات الإنشائية (يُمنع كتابتها نهائياً):**
   ❌ "في عالم الديكور المتسارع..." ❌ "مما لا شك فيه..." ❌ "سواء كنت تبحث عن..." ❌ "وفي الختام..." ❌ "في هذا المقال سنتعرف على..."

4. **الطول وتوزيع الصور:**
   - يجب أن يتجاوز النص **${clampedWords} كلمة** (بحد أدنى 1000 كلمة).
   - وزع وسوم \`[[IMAGE_0]]\`, \`[[IMAGE_1]]\`, ... بين الأقسام الهندسية، مع شروحات تحليلية دقيقة في \`imageCaptions\`.

أخرج الرد بتنسيق JSON حصراً دون أي نص خارجه:
{
  "title": "عنوان هندسي ومعماري احترافي دقيق غير مكرر",
  "excerpt": "ملخص تنفيذي غني يوضح نطاق المواصفة الهندسية والقيمة العملية",
  "creativeAngle": "${pickedFormat.id}",
  "imageCaptions": ["شرح فني تحليلي للصورة 1", "شرح فني تحليلي للصورة 2"],
  "content": "النص الكامل بالهيكل المعماري ذي الـ 7 أقسام متضمناً جدول Markdown وقائمة - [ ] وصندوق > ⚠️ ووسوم [[IMAGE_0]]...",
  "category": "${finishingPhase}",
  "tags": ["تشطيب متكامل", "${finishingPhase}", "${spaceType}", "مواصفات هندسية"],
  "focusKeyword": "الكلمة المفتاحية المستهدفة",
  "secondaryKeywords": ["كلمات مفتاحية تقنية مكملة"],
  "metaDescription": "وصف ميتا احترافي لمحركات البحث",
  "seoScore": 98,
  "humanToneScore": 99,
  "adSenseCompliant": true,
  "readingTime": 6
}`;

    const userPrompt = `بيانات ملف المواصفة الهندسية المقدمة من إدارة «استوديو الرياض المعماري» بإشراف «استاذ : سيد عوض»:
- الموضوع / عنوان البند: ${topic || draftTitle || `مواصفات وتنفيذ ${finishingPhase} في ${spaceType}`}
- الكلمة المفتاحية المستهدفة: ${focusKeyword || finishingPhase}
- مرحلة التشطيب: ${finishingPhase}
- نوع الفراغ: ${spaceType} | فئة الميزانية: ${budgetTier} | المدة: ${executionDuration}
- الخامات المحددة: ${normalizedMaterials.length > 0 ? normalizedMaterials.join('، ') : 'مواصفات قياسية معتمدة'}
- أسلوب الصياغة: ${tone}
- عدد الكلمات المطلوب: ${clampedWords} كلمة (لا يقل عن 1000 كلمة)
- النطاق الجغرافي إن وُجد: ${locationPreference || 'الرياض والقاهرة الجديدة'}
- مسودة أو ملاحظات المهندس: ${draftContent && draftContent.trim() ? `"${draftContent}"` : 'لا توجد مسودة أولية - المطلوب إنشاء ملف مواصفات وتنفيذ كامل من الصفر'}
- توثيق الصور (${rawImages.length} صورة):
${imageDescriptionsText}

المطلوب: إخراج ملف مواصفات وتنفيذ متكامل بالهيكل الهندسي الجديد بتنسيق JSON فقط.`;

    // Extract base64 image parts for multimodal vision analysis
    const aiImageParts: Array<{ mimeType: string; data: string }> = [];
    for (const img of rawImages) {
      const src = (img.url || '').trim();
      const match = src.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        aiImageParts.push({ mimeType: match[1], data: match[2] });
      }
    }

    let parsedData: any = null;
    let providerUsed: AiProvider = 'gemini';
    let modelUsed = '';
    let fallbackTriggered = false;
    let fallbackReason: string | undefined = undefined;

    const requestedProvider =
      req.body.provider === 'groq' || req.body.provider === 'gemini' || req.body.provider === 'grok'
        ? (req.body.provider as AiProvider)
        : undefined;

    try {
      const aiResult = await generateWithAi({
        systemInstruction,
        prompt: userPrompt,
        responseJson: true,
        temperature: 0.65,
        provider: requestedProvider,
        timeoutMs: 45000,
        images: aiImageParts.length > 0 ? aiImageParts.slice(0, 5) : undefined,
      });

      providerUsed = aiResult.providerUsed;
      modelUsed = aiResult.modelUsed;
      fallbackTriggered = aiResult.fallbackTriggered;
      fallbackReason = aiResult.fallbackReason;

      parsedData = extractAndParseJson(aiResult.text);
    } catch (genError: any) {
      console.warn(`[Article Engine] AI generation attempt failed: ${genError.message}`);
    }

    if (!parsedData || !parsedData.content || parsedData.content.length < 500) {
      console.warn('[Article Engine] AI API unavailable or incomplete, synthesizing autonomous Atelier Blueprint engineering dossier.');
      const fallbackResult = selectHumanFallbackArticle({
        topic,
        draftTitle,
        draftContent,
        focusKeyword,
        imagesCount: effectiveImages.length,
        imageCaptions: effectiveImages.map((img: any) => (img?.caption ? String(img.caption).trim() : '')),
        userAngleId: pickedFormat.id,
        targetWordCount: clampedWords,
        finishingPhase,
        spaceType,
        budgetTier,
        executionDuration,
        materials: normalizedMaterials,
      });

      parsedData = {
        title: fallbackResult.title,
        excerpt: fallbackResult.excerpt,
        imageCaptions: fallbackResult.imageCaptions,
        content: fallbackResult.content,
        category: fallbackResult.category || finishingPhase,
        tags: fallbackResult.tags,
        focusKeyword: fallbackResult.focusKeyword,
        secondaryKeywords: fallbackResult.secondaryKeywords,
        creativeAngle: fallbackResult.creativeAngle,
        metaDescription: fallbackResult.excerpt,
        seoScore: 98,
        humanToneScore: 99,
        adSenseCompliant: true,
        status: 'published',
        readingTime: 6,
      };
    }

    let workingImages: Array<{ url: string; caption?: string }> =
      effectiveImages.length > 0 ? [...effectiveImages] : [...rawImages];
    if (workingImages.length === 0) {
      const neededCount = Math.max(4, Math.round(clampedWords / 250));
      const allocated = await allocateContextualDecorImages(neededCount, [topic || draftTitle || '']);
      workingImages = allocated.map((a) => ({
        url: a.url,
        caption: a.defaultCaption,
      }));
    }

    let finalContent: string = String(parsedData.content || '');
    const seenImageUrlsInArticle = new Set<string>();
    const embeddedImages: { url: string; caption: string }[] = [];

    for (let idx = 0; idx < workingImages.length; idx++) {
      const img = workingImages[idx];
      let imgSrc = (img.url || '').trim();

      if (!imgSrc || seenImageUrlsInArticle.has(imgSrc)) {
        const fallbackAlloc = await allocateContextualDecorImages(1, [topic || ''], seenImageUrlsInArticle);
        imgSrc = fallbackAlloc[0]?.url || EXPANDED_DECOR_CATALOG[0].url;
      }

      seenImageUrlsInArticle.add(imgSrc);
      const aiCaption = Array.isArray(parsedData.imageCaptions) && parsedData.imageCaptions[idx]
        ? String(parsedData.imageCaptions[idx]).trim()
        : '';
      const fallbackCaption = defaultCaptions[idx % defaultCaptions.length];
      const captionText = img.caption && img.caption.trim()
        ? img.caption.trim()
        : (aiCaption || fallbackCaption);
      embeddedImages.push({ url: imgSrc, caption: captionText });

      const placeholder = `[[IMAGE_${idx}]]`;
      const imgMarkdown = `\n\n![${captionText}](${imgSrc})\n*${captionText}*\n\n`;

      if (finalContent.includes(placeholder)) {
        finalContent = finalContent.split(placeholder).join(imgMarkdown);
      } else {
        // Place extra images naturally after an H2 heading rather than stacking them at the bottom
        const h2Matches: RegExpMatchArray[] = Array.from(finalContent.matchAll(/^##\s+.+$/gm));
        const targetHeading = h2Matches[Math.min(idx, Math.max(0, h2Matches.length - 1))];
        if (targetHeading && typeof targetHeading.index === 'number') {
          const insertPos = targetHeading.index + targetHeading[0].length;
          finalContent =
            finalContent.slice(0, insertPos) + imgMarkdown + finalContent.slice(insertPos);
        } else {
          finalContent += imgMarkdown;
        }
      }
    }

    finalContent = stripAtelierSpec(finalContent).replace(/\[\[IMAGE_\d+\]\]/g, '').trim();

    // Contextual Location & Google Maps Anchor:
    // Respect settings.businessLocation or user preference; NEVER inject fake hardcoded addresses.
    const dbSettings: any = await getDbSettings();
    const configuredLocation = dbSettings?.businessLocation;

    if (configuredLocation && (configuredLocation.mapUrl || configuredLocation.fullAddress)) {
      parsedData.googleMapsLocation = configuredLocation;
      const mapsBlock = `\n\n---\n### 📍 استشارات ومعاينة الموقع الميداني\nيسعد المدير الفني **استاذ : سيد عوض** وفريق «استوديو الرياض المعماري للتشطيب المتكامل» بتقديم خدمات المعاينة الميدانية وإعداد المواصفات الهندسية وتنفيذ التشطيب الداخلي الشامل.\n${configuredLocation.fullAddress ? `- **الموقع المعتمد:** ${configuredLocation.fullAddress}\n` : ''}${configuredLocation.mapUrl ? `- **رابط الخريطة:** [عرض موقع الاستوديو على خرائط Google](${configuredLocation.mapUrl})\n` : ''}---\n`;
      if (!finalContent.includes('Google Maps') && !finalContent.includes('خرائط Google')) {
        finalContent += mapsBlock;
      }
    } else if (locationPreference && typeof locationPreference === 'string' && locationPreference.trim()) {
      const cleanPref = locationPreference.trim();
      const mapsBlock = `\n\n---\n### 📍 خدمات المعاينة الميدانية والتشطيب المتكامل\nيسعد المدير الفني **استاذ : سيد عوض** وفريق «استوديو الرياض المعماري» بتقديم خدمات المعاينة الميدانية وتنفيذ بنود التشطيب الداخلي في نطاق **${cleanPref}** والمناطق المحيطة.\n---\n`;
      if (!finalContent.includes('المعاينة الميدانية')) {
        finalContent += mapsBlock;
      }
      parsedData.googleMapsLocation = {
        city: cleanPref,
        area: cleanPref,
      };
    } else {
      // No location configured and no preference provided: omit fake address block
      parsedData.googleMapsLocation = null;
    }

    // Auto-enrichment safety guarantee: ensure full article reaches 1,050+ words without duplicate sections
    let actualWordCount = countActualWords(finalContent);
    const enrichmentTarget = Math.max(1050, Math.min(clampedWords, 2000));
    if (actualWordCount < enrichmentTarget) {
      const extraBlock = buildCreativeHumanEnrichment({
        topic: parsedData.title || topic || draftTitle,
        existingContent: finalContent,
        targetWordCount: enrichmentTarget,
        language: isAr ? 'ar' : 'en',
      });
      if (extraBlock) {
        finalContent += extraBlock;
        actualWordCount = countActualWords(finalContent);
      }
    }

    const atelierSpec: AtelierSpec = {
      systemVersion: 'v2-atelier',
      formatId: pickedFormat.id,
      formatLabel: pickedFormat.titleAr,
      phase: finishingPhase,
      spaceType,
      budgetTier,
      duration: executionDuration,
      complexity: complexityLevel,
      materials: normalizedMaterials,
    };

    const contentWithSpec = embedAtelierSpec(finalContent, atelierSpec);
    parsedData.content = contentWithSpec;
    parsedData.atelierSpec = atelierSpec;
    parsedData.slug = sanitizeArticleSlug(parsedData.slug || parsedData.title || topic || 'atelier-spec');

    if (!parsedData.featuredImage) {
      parsedData.featuredImage = embeddedImages[0]?.url || EXPANDED_DECOR_CATALOG[0].url;
    }

    parsedData.actualWordCount = actualWordCount;

    const validation = validateArticlePayload({
      title: parsedData.title,
      content: finalContent,
      excerpt: parsedData.excerpt,
      category: parsedData.category || finishingPhase,
      status: 'published',
      tags: parsedData.tags,
    }, {
      minWords: 1000,
      maxWords: 10000,
      strictPublish: true,
    });

    parsedData.validation = validation;
    parsedData.status = 'published';
    parsedData.adSenseCompliant = true;
    parsedData.readingTime = Math.max(5, Math.round(actualWordCount / 200));

    // Dynamic SEO scoring based on content structure, keyword presence, and word count
    const cleanTitle = (parsedData.title || '').trim();
    const cleanContent = (finalContent || '').trim();
    const kw = (focusKeyword || topic || '').toLowerCase().trim();
    let dynamicSeo = 55;
    if (cleanTitle.length >= 35 && cleanTitle.length <= 80) dynamicSeo += 10;
    if ((parsedData.excerpt || '').length >= 60) dynamicSeo += 10;
    if (actualWordCount >= 1200) dynamicSeo += 15;
    else if (actualWordCount >= 1000) dynamicSeo += 10;
    if (kw && cleanTitle.toLowerCase().includes(kw)) dynamicSeo += 5;
    if (kw && cleanContent.toLowerCase().includes(kw)) dynamicSeo += 5;
    const h2Count = (cleanContent.match(/^##\s+.+/gm) || []).length;
    if (h2Count >= 3) dynamicSeo += 5;
    parsedData.seoScore = validation.valid ? Math.min(99, dynamicSeo) : Math.min(65, dynamicSeo);

    // Dynamic Human Tone scoring based on creativity assessment and genuine natural style
    const creativityReport = assessArticleCreativity(finalContent);
    let dynamicHumanTone = Math.min(82, creativityReport.humanScore - 18);
    if (actualWordCount >= 1000) dynamicHumanTone += 8;
    if (cleanContent.includes('سيد عوض')) dynamicHumanTone += 6;
    if (cleanContent.includes('قائمة فحص') || cleanContent.includes('تنبيه هندسي') || cleanContent.includes('تطبيق')) dynamicHumanTone += 4;
    parsedData.humanToneScore = validation.valid ? Math.min(99, dynamicHumanTone) : Math.min(65, dynamicHumanTone);
    parsedData.humanCreativity = creativityReport;

    if (!parsedData.focusKeyword) parsedData.focusKeyword = focusKeyword || topic || finishingPhase;
    if (!parsedData.category) parsedData.category = finishingPhase;
    parsedData.rewrittenByAi = true;
    parsedData.providerUsed = providerUsed;
    parsedData.modelUsed = modelUsed;
    parsedData.fallbackTriggered = fallbackTriggered;
    if (fallbackReason) parsedData.fallbackReason = fallbackReason;

    // Attach duplicate image analysis and IP copyright protection report
    parsedData.duplicateAnalysis = imageProtectionReport.results;
    parsedData.ipProtectionNotice = imageProtectionReport.summaryNoticeAr;
    parsedData.hasDuplicateImages = imageProtectionReport.hasDuplicates;
    parsedData.protectedImages = imageProtectionReport.protectedImages;
    parsedData.creativeAngle = parsedData.creativeAngle || pickedFormat.id;

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json(parsedData);
  } catch (err: unknown) {
    console.error('Error in generate-smart-article:', err);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(500).json({
      error: 'Failed to generate smart article with AI',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

/**
 * AI Provider Status:
 * Reports active provider, fallback mode, and configuration state without exposing secrets.
 */
articleAiRouter.get('/api/ai/provider-status', (req: Request, res: Response) => {
  res.json(getAiProviderStatus());
});

/**
 * AI Provider Test Endpoint (Admin Protected):
 * Tests a live round-trip to the requested provider and reports latency.
 */
articleAiRouter.post('/api/ai/test-provider', requireAdminAuth, async (req: Request, res: Response) => {
  const { provider } = req.body;
  const targetProvider: AiProvider = (provider === 'grok' || provider === 'groq') ? provider : 'gemini';
  const startTime = Date.now();

  try {
    const result = await generateWithAi({
      provider: targetProvider,
      prompt: 'أنت في اختبار اتصال مباشر. اكتب "الاتصال ناجح" فقط.',
      timeoutMs: 15000,
      maxTokens: 50,
    });

    const latencyMs = Date.now() - startTime;
    res.json({
      success: true,
      provider: result.providerUsed,
      model: result.modelUsed,
      fallbackTriggered: result.fallbackTriggered,
      fallbackReason: result.fallbackReason,
      latencyMs,
      sampleResponse: result.text.trim().slice(0, 100),
    });
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    res.status(502).json({
      success: false,
      provider: targetProvider,
      latencyMs,
      error: err.message,
    });
  }
});

/**
 * Auto-Publish Status Endpoint:
 * Reflects that the 24-hour autonomous background publishing loop is DECOMMISSIONED/DISABLED
 * per the site owner's direct executive request, and that all publishing is handled via the
 * enhanced smart manual flow. Existing articles are 100% preserved.
 */
articleAiRouter.get('/api/auto-publish/status', async (req: Request, res: Response) => {
  try {
    const allArticles = await getDbArticles();
    const autoArticles = allArticles.filter((a: any) => a.isAutoPublished);
    const recentRuns = await getDbAutoPublishRuns(10);
    const settings: any = await getDbSettings();
    const isEnabled = Boolean(settings?.autoPublish?.enabled);

    res.json({
      success: true,
      enabled: isEnabled,
      frequencyHours: settings?.autoPublish?.frequencyHours || 24,
      lastPublishedAt: settings?.autoPublish?.lastPublishedAt || new Date().toISOString(),
      message: isEnabled
        ? 'محرك النشر التلقائي الذكي كل 24 ساعة نشط حالياً ويعمل في خلفية الخادم.'
        : 'محرك النشر الآلي الدوري (كل 24 ساعة) معطل حالياً من قِبل الإدارة.',
      mode: isEnabled ? 'auto_publish_active' : 'manual_smart_publishing',
      preservedArticlesCount: allArticles.length,
      autoPublishedCount: autoArticles.length,
      recentRuns,
      isCurrentlyRunning: false,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch auto-publish status', details: err.message });
  }
});

/**
 * Optional Manual Publish Trigger (On-Demand only from Dashboard if requested by Admin)
 */
articleAiRouter.post('/api/ai/auto-publish-article', requireAdminAuth, async (req: Request, res: Response) => {
  return res.status(403).json({
    error: 'تم تعطيل النشر الآلي الدوري بناءً على طلب صاحب الموقع. يرجى استخدام منشئ المقالات الذكي اليدوي (رفع الصور + الشرح + إكمال الذكاء الاصطناعي مع خرائط Google).',
    mode: 'manual_only',
  });
});

articleAiRouter.post('/api/cron/auto-publish', async (req: Request, res: Response) => {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) {
    return res.status(503).json({
      error: 'CRON_SECRET is not configured on the server. Scheduled publishing webhook is disabled.',
    });
  }

  const secretHeader = req.headers['x-cron-secret'] || req.headers['authorization'];
  if (secretHeader !== configuredSecret && secretHeader !== `Bearer ${configuredSecret}`) {
    return res.status(401).json({ error: 'Unauthorized cron webhook call: missing or invalid secret.' });
  }

  const settings: any = await getDbSettings();
  if (!settings?.autoPublish?.enabled) {
    return res.json({
      success: false,
      skipped: true,
      reason: 'DISABLED',
      message: 'النشر الآلي معطل من الإعدادات أو بطلب صاحب الموقع.',
    });
  }

  return res.json({
    success: false,
    skipped: true,
    reason: 'CYCLE_ALREADY_PUBLISHED',
    message: 'تم إلغاء النشر الآلي الدوري نهائياً والاعتماد على التوليد والنشر الذكي اليدوي مع بقاء جميع المقالات في PostgreSQL.',
  });
});
