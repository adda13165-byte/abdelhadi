import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { AuthRequest, optionalAuth, requireAuth } from './src/middleware/auth.ts';
import {
  createExam,
  CreateExamInput,
  deleteExam,
  getExamById,
  getExamDtoById,
  getExamStats,
  incrementExamDownloads,
  listExams,
  toggleSavedExam,
  updateExam,
} from './src/db/exams.ts';
import {
  deleteExamReview,
  listExamReviews,
  upsertExamReview,
} from './src/db/reviews.ts';
import {
  getUserPreferences,
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notifySubscribersForExam,
  upsertUserPreferences,
} from './src/db/notifications.ts';
import {
  explainQuestionWithAi,
  generateColorfulSummaryWithAi,
  generateFullExamWithAi,
  generateInteractiveQuizWithAi,
} from './src/lib/gemini.ts';
import {
  ACADEMIC_YEARS,
  EXAM_TYPES,
  getExamTypeLabel,
  getLevelLabel,
  getStageLabel,
  getSubjectLabel,
  getTermLabel,
  isSafeResourceUrl,
  isValidLevelForStage,
  isValidStageId,
  isValidSubjectId,
  isValidTermId,
  STAGES,
  SUBJECTS,
  WILAYAS,
} from './src/shared/curriculum.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function validateExamPayload(body: unknown): { data?: CreateExamInput; error?: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'البيانات المرسلة غير صالحة.' };
  }
  const raw = body as Record<string, unknown>;

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const stageId = typeof raw.stageId === 'string' ? raw.stageId.trim() : '';
  const levelId = typeof raw.levelId === 'string' ? raw.levelId.trim() : '';
  const subjectId = typeof raw.subjectId === 'string' ? raw.subjectId.trim() : '';
  const termId = typeof raw.termId === 'string' ? raw.termId.trim() : '';
  const wilaya = typeof raw.wilaya === 'string' && raw.wilaya.trim() ? raw.wilaya.trim() : 'الجزائر';
  const pdfUrl = typeof raw.pdfUrl === 'string' ? raw.pdfUrl.trim() : '';
  const solUrlRaw = typeof raw.solUrl === 'string' ? raw.solUrl.trim() : '';
  const examType = typeof raw.examType === 'string' ? raw.examType.trim() : 'test';
  const academicYear =
    typeof raw.academicYear === 'string' && ACADEMIC_YEARS.includes(raw.academicYear.trim())
      ? raw.academicYear.trim()
      : ACADEMIC_YEARS[0];
  const teacherNameRaw = typeof raw.teacherName === 'string' ? raw.teacherName.trim() : '';
  const institutionRaw = typeof raw.institution === 'string' ? raw.institution.trim() : '';
  const teacherName = teacherNameRaw || 'أستاذ المادة';
  const institution = institutionRaw || 'مؤسسة تربوية وطنية';

  if (title.length < 5 || title.length > 255) {
    return { error: 'يجب أن يتراوح عنوان الموضوع بين 5 و 255 حرفاً.' };
  }
  if (teacherName.length > 120) {
    return { error: 'اسم الأستاذ يجب ألا يتجاوز 120 حرفاً.' };
  }
  if (institution.length > 160) {
    return { error: 'اسم المؤسسة يجب ألا يتجاوز 160 حرفاً.' };
  }
  if (!isValidStageId(stageId)) {
    return { error: 'الطور التعليمي غير صالح.' };
  }
  if (!isValidLevelForStage(levelId, stageId)) {
    return { error: 'المستوى الدراسي لا يتوافق مع الطور التعليمي المختار.' };
  }
  if (!isValidSubjectId(subjectId)) {
    return { error: 'المادة الدراسية غير صالحة.' };
  }
  if (!isValidTermId(termId)) {
    return { error: 'الفصل الدراسي غير صالح.' };
  }
  if (!WILAYAS.includes(wilaya) && wilaya.length > 100) {
    return { error: 'اسم الولاية غير صالح.' };
  }
  if (!EXAM_TYPES.some((t) => t.id === examType)) {
    return { error: 'نوع الموضوع غير صالح.' };
  }
  if (!isSafeResourceUrl(pdfUrl)) {
    return { error: 'رابط ملف الموضوع (PDF) يجب أن يبدأ بـ https:// أو http://.' };
  }
  if (solUrlRaw && !isSafeResourceUrl(solUrlRaw)) {
    return { error: 'رابط الحل النموذجي يجب أن يبدأ بـ https:// أو http://.' };
  }

  const solUrl = solUrlRaw.length > 0 ? solUrlRaw : null;
  const hasSolution = Boolean(solUrl) || raw.hasSolution === true;

  return {
    data: {
      title,
      stageId,
      levelId,
      subjectId,
      termId,
      wilaya,
      pdfUrl,
      solUrl,
      hasSolution,
      examType,
      academicYear,
      teacherName,
      institution,
    },
  };
}

function parseNumericId(raw: string | string[] | undefined): number | null {
  const single = Array.isArray(raw) ? raw[0] : raw;
  if (!single || !/^\d+$/.test(single)) {
    return null;
  }
  const num = Number.parseInt(single, 10);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/me', requireAuth, (req: AuthRequest, res: Response) => {
    res.json({
      user: req.dbUser
        ? {
            id: req.dbUser.id,
            uid: req.dbUser.uid,
            email: req.dbUser.email,
            displayName: req.dbUser.displayName,
          }
        : null,
    });
  });

  app.get('/api/exams/stats', async (_req: Request, res: Response) => {
    try {
      const stats = await getExamStats();
      res.json(stats);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر تحميل الإحصائيات.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/exams', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const getStr = (key: string) =>
        typeof req.query[key] === 'string' ? (req.query[key] as string).trim() : undefined;

      const pageRaw = getStr('page');
      const limitRaw = getStr('limit');
      const page = pageRaw && /^\d+$/.test(pageRaw) ? Number.parseInt(pageRaw, 10) : 1;
      const limit = limitRaw && /^\d+$/.test(limitRaw) ? Number.parseInt(limitRaw, 10) : 24;

      const result = await listExams({
        stageId: getStr('stageId'),
        levelId: getStr('levelId'),
        subjectId: getStr('subjectId'),
        termId: getStr('termId'),
        wilaya: getStr('wilaya'),
        examType: getStr('examType'),
        academicYear: getStr('academicYear'),
        teacherName: getStr('teacherName'),
        institution: getStr('institution'),
        hasSolution: getStr('hasSolution') === 'true',
        search: getStr('search'),
        sort: getStr('sort') === 'downloads' ? 'downloads' : 'newest',
        savedOnly: getStr('savedOnly') === 'true',
        mineOnly: getStr('mineOnly') === 'true',
        currentUserId: req.dbUser?.id,
        page,
        limit,
      });

      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر تحميل المواضيع.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/exams/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف الموضوع غير صالح.' });
    }

    try {
      const exam = await getExamDtoById(id, req.dbUser?.id);
      if (!exam) {
        return res.status(404).json({ error: 'الموضوع غير موجود.' });
      }
      res.json({ exam });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر جلب الموضوع.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/exams', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }

    const validation = validateExamPayload(req.body);
    if (!validation.data) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const created = await createExam(validation.data, req.dbUser.id);
      await notifySubscribersForExam(created);
      res.status(201).json({ exam: created });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر إضافة الموضوع.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/exams/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف الموضوع غير صالح.' });
    }

    const existing = await getExamById(id).catch(() => null);
    if (!existing) {
      return res.status(404).json({ error: 'الموضوع غير موجود.' });
    }
    if (existing.userId !== req.dbUser.id) {
      return res.status(403).json({ error: 'لا تملك صلاحية تعديل هذا الموضوع.' });
    }

    const validation = validateExamPayload(req.body);
    if (!validation.data) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const updated = await updateExam(id, validation.data, req.dbUser.id);
      if (!updated) {
        return res.status(404).json({ error: 'الموضوع غير موجود.' });
      }
      res.json({ exam: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر تعديل الموضوع.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/exams/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف الموضوع غير صالح.' });
    }

    const existing = await getExamById(id).catch(() => null);
    if (!existing) {
      return res.status(404).json({ error: 'الموضوع غير موجود.' });
    }
    if (existing.userId !== req.dbUser.id) {
      return res.status(403).json({ error: 'لا تملك صلاحية حذف هذا الموضوع.' });
    }

    try {
      const deleted = await deleteExam(id, req.dbUser.id);
      if (!deleted) {
        return res.status(404).json({ error: 'الموضوع غير موجود.' });
      }
      res.json({ deleted: true, id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر حذف الموضوع.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/exams/:id/download', async (req: Request, res: Response) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف الموضوع غير صالح.' });
    }

    try {
      const updated = await incrementExamDownloads(id);
      if (!updated) {
        return res.status(404).json({ error: 'الموضوع غير موجود.' });
      }
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر تحديث التحميلات.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/exams/:id/save', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول لحفظ المواضيع.' });
    }
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف الموضوع غير صالح.' });
    }

    try {
      const existing = await getExamById(id);
      if (!existing) {
        return res.status(404).json({ error: 'الموضوع غير موجود.' });
      }
      const result = await toggleSavedExam(id, req.dbUser.id);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر حفظ الموضوع.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/exams/:id/reviews', optionalAuth, async (req: AuthRequest, res: Response) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف الموضوع غير صالح.' });
    }

    try {
      const existing = await getExamById(id);
      if (!existing) {
        return res.status(404).json({ error: 'الموضوع غير موجود.' });
      }
      const result = await listExamReviews(id, req.dbUser?.id);
      res.json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر جلب التقييمات.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/exams/:id/reviews', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول لإضافة تقييم ومراجعة.' });
    }
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف الموضوع غير صالح.' });
    }

    const body = req.body as Record<string, unknown> | undefined;
    const rawRating = body?.rating;
    const rating = typeof rawRating === 'number' ? rawRating : Number(rawRating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'يجب اختيار تقييم من 1 إلى 5 نجوم.' });
    }

    const comment = typeof body?.comment === 'string' ? body.comment.trim() : '';
    if (comment.length > 500) {
      return res.status(400).json({ error: 'المراجعة القصيرة يجب ألا تتجاوز 500 حرف.' });
    }

    try {
      const existing = await getExamById(id);
      if (!existing) {
        return res.status(404).json({ error: 'الموضوع غير موجود.' });
      }
      const saved = await upsertExamReview(id, req.dbUser.id, rating, comment);
      res.status(201).json(saved);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر حفظ التقييم.';
      res.status(500).json({ error: message });
    }
  });

  app.delete(
    '/api/exams/:id/reviews/:reviewId',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      if (!req.dbUser) {
        return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
      }
      const id = parseNumericId(req.params.id);
      const reviewId = parseNumericId(req.params.reviewId);
      if (!id || !reviewId) {
        return res.status(400).json({ error: 'المعرف غير صالح.' });
      }

      try {
        const result = await deleteExamReview(id, reviewId, req.dbUser.id);
        if (!result.deleted) {
          return res.status(404).json({ error: 'المراجعة غير موجودة أو لا تملك صلاحية حذفها.' });
        }
        res.json(result);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'تعذر حذف المراجعة.';
        res.status(500).json({ error: message });
      }
    },
  );

  app.get('/api/preferences', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }
    try {
      const prefs = await getUserPreferences(req.dbUser.id);
      res.json(prefs);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر جلب التفضيلات.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/preferences', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }
    const body = req.body as Record<string, unknown> | undefined;
    const rawStages = Array.isArray(body?.preferredStages) ? body.preferredStages : [];
    const rawSubjects = Array.isArray(body?.preferredSubjects) ? body.preferredSubjects : [];

    const validStageSet = new Set(STAGES.map((s) => s.id));
    const validSubjectSet = new Set(SUBJECTS.map((s) => s.id));

    const preferredStages = Array.from(
      new Set(
        rawStages.filter((item): item is string => typeof item === 'string' && validStageSet.has(item)),
      ),
    );
    const preferredSubjects = Array.from(
      new Set(
        rawSubjects.filter(
          (item): item is string => typeof item === 'string' && validSubjectSet.has(item),
        ),
      ),
    );

    try {
      const saved = await upsertUserPreferences(req.dbUser.id, preferredStages, preferredSubjects);
      res.json(saved);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر حفظ التفضيلات.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }
    try {
      const data = await listUserNotifications(req.dbUser.id);
      res.json(data);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر تحميل التنبيهات.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }
    try {
      await markAllNotificationsRead(req.dbUser.id);
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر تحديث التنبيهات.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res: Response) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول.' });
    }
    const id = parseNumericId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'معرف التنبيه غير صالح.' });
    }
    try {
      const updated = await markNotificationRead(id, req.dbUser.id);
      if (!updated) {
        return res.status(404).json({ error: 'التنبيه غير موجود.' });
      }
      res.json({ ok: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'تعذر تحديث التنبيه.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/explain', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    const levelId = typeof body?.levelId === 'string' ? body.levelId.trim() : '';
    const subjectId = typeof body?.subjectId === 'string' ? body.subjectId.trim() : '';
    const examTitle = typeof body?.examTitle === 'string' ? body.examTitle.trim().slice(0, 255) : '';
    const contextText =
      typeof body?.contextText === 'string' ? body.contextText.trim().slice(0, 3500) : '';

    if (question.length < 4 || question.length > 2000) {
      return res.status(400).json({
        error: 'يرجى كتابة سؤال واضح لا يقل عن 4 أحرف ولا يتجاوز 2000 حرف.',
      });
    }

    const levelLabel = levelId ? getLevelLabel(levelId) : 'المنهاج الدراسي الجزائري';
    const subjectLabel =
      subjectId && isValidSubjectId(subjectId) ? getSubjectLabel(subjectId) : 'عام';

    try {
      const explanation = await explainQuestionWithAi({
        question,
        levelLabel,
        subjectLabel,
        examTitle: examTitle || undefined,
        contextText: contextText || undefined,
      });
      res.json({ explanation });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'تعذر الحصول على شرح من الذكاء الاصطناعي.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/summary', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const stageId = typeof body?.stageId === 'string' ? body.stageId.trim() : '';
    const levelId = typeof body?.levelId === 'string' ? body.levelId.trim() : '';
    const subjectId = typeof body?.subjectId === 'string' ? body.subjectId.trim() : '';
    const lessonTitle = typeof body?.lessonTitle === 'string' ? body.lessonTitle.trim() : '';

    if (!isValidStageId(stageId) || !isValidLevelForStage(levelId, stageId)) {
      return res.status(400).json({ error: 'يرجى اختيار الطور والمستوى الدراسي الصحيحين.' });
    }
    if (!isValidSubjectId(subjectId)) {
      return res.status(400).json({ error: 'المادة الدراسية غير صالحة.' });
    }
    if (lessonTitle.length < 2 || lessonTitle.length > 160) {
      return res.status(400).json({ error: 'يرجى إدخال عنوان الدرس (بين حرفين و 160 حرفاً).' });
    }

    try {
      const summary = await generateColorfulSummaryWithAi({
        stageLabel: getStageLabel(stageId),
        levelLabel: getLevelLabel(levelId),
        subjectLabel: getSubjectLabel(subjectId),
        lessonTitle,
      });
      res.json({ summary });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'تعذر توليد الملخص الملون بالذكاء الاصطناعي.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/generate-exam', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const stageId = typeof body?.stageId === 'string' ? body.stageId.trim() : '';
    const levelId = typeof body?.levelId === 'string' ? body.levelId.trim() : '';
    const subjectId = typeof body?.subjectId === 'string' ? body.subjectId.trim() : '';
    const termId = typeof body?.termId === 'string' ? body.termId.trim() : 't1';
    const examType = typeof body?.examType === 'string' ? body.examType.trim() : 'test';
    const topicFocus = typeof body?.topicFocus === 'string' ? body.topicFocus.trim() : '';

    if (!isValidStageId(stageId) || !isValidLevelForStage(levelId, stageId)) {
      return res.status(400).json({ error: 'يرجى اختيار الطور والمستوى الدراسي الصحيحين.' });
    }
    if (!isValidSubjectId(subjectId)) {
      return res.status(400).json({ error: 'المادة الدراسية غير صالحة.' });
    }
    if (!isValidTermId(termId)) {
      return res.status(400).json({ error: 'الفصل الدراسي غير صالح.' });
    }
    if (topicFocus.length < 3 || topicFocus.length > 220) {
      return res.status(400).json({ error: 'يرجى تحديد محاور أو دروس الموضوع (من 3 إلى 220 حرفاً).' });
    }

    try {
      const paper = await generateFullExamWithAi({
        stageLabel: getStageLabel(stageId),
        levelLabel: getLevelLabel(levelId),
        subjectLabel: getSubjectLabel(subjectId),
        termLabel: getTermLabel(termId),
        examTypeLabel: getExamTypeLabel(examType),
        topicFocus,
      });
      res.json({ paper });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'تعذر توليد الموضوع بالذكاء الاصطناعي.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/quiz', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const levelId = typeof body?.levelId === 'string' ? body.levelId.trim() : '';
    const subjectId = typeof body?.subjectId === 'string' ? body.subjectId.trim() : '';
    const topicTitle = typeof body?.topicTitle === 'string' ? body.topicTitle.trim() : '';

    if (!levelId || !isValidSubjectId(subjectId)) {
      return res.status(400).json({ error: 'يرجى اختيار المستوى والمادة الدراسية.' });
    }
    if (topicTitle.length < 2 || topicTitle.length > 160) {
      return res.status(400).json({ error: 'يرجى إدخال عنوان الدرس للاختبار التفاعلي.' });
    }

    try {
      const quiz = await generateInteractiveQuizWithAi({
        levelLabel: getLevelLabel(levelId),
        subjectLabel: getSubjectLabel(subjectId),
        topicTitle,
      });
      res.json({ quiz });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'تعذر إنشاء الاختبار التفاعلي.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`;
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${baseUrl}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
    );
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Abdelhadi educational platform listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
