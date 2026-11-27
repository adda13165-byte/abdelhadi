import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { ExamRecord, exams, savedExams } from './schema.ts';
import { getExamRatingMap, getExamRatingSummary } from './reviews.ts';

export interface ExamListFilters {
  stageId?: string;
  levelId?: string;
  subjectId?: string;
  termId?: string;
  wilaya?: string;
  examType?: string;
  academicYear?: string;
  teacherName?: string;
  institution?: string;
  hasSolution?: boolean;
  search?: string;
  sort?: 'newest' | 'downloads';
  savedOnly?: boolean;
  mineOnly?: boolean;
  currentUserId?: number;
  page?: number;
  limit?: number;
}

export interface ExamDto extends ExamRecord {
  isSaved: boolean;
  isOwner: boolean;
  averageRating: number;
  reviewCount: number;
}

export interface ExamListResult {
  exams: ExamDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateExamInput {
  title: string;
  stageId: string;
  levelId: string;
  subjectId: string;
  termId: string;
  wilaya: string;
  pdfUrl: string;
  solUrl: string | null;
  hasSolution: boolean;
  examType: string;
  academicYear: string;
  teacherName: string;
  institution: string;
}

export async function listExams(filters: ExamListFilters): Promise<ExamListResult> {
  try {
    const limit = Math.min(Math.max(filters.limit ?? 24, 1), 60);
    const requestedPage = Math.max(filters.page ?? 1, 1);
    const conditions = [];

    if (filters.stageId) {
      conditions.push(eq(exams.stageId, filters.stageId));
    }
    if (filters.levelId) {
      conditions.push(eq(exams.levelId, filters.levelId));
    }
    if (filters.subjectId) {
      conditions.push(eq(exams.subjectId, filters.subjectId));
    }
    if (filters.termId) {
      conditions.push(eq(exams.termId, filters.termId));
    }
    if (filters.wilaya) {
      conditions.push(eq(exams.wilaya, filters.wilaya));
    }
    if (filters.examType) {
      conditions.push(eq(exams.examType, filters.examType));
    }
    if (filters.academicYear) {
      conditions.push(eq(exams.academicYear, filters.academicYear));
    }
    if (filters.teacherName && filters.teacherName.trim().length > 0) {
      conditions.push(ilike(exams.teacherName, `%${filters.teacherName.trim()}%`));
    }
    if (filters.institution && filters.institution.trim().length > 0) {
      conditions.push(ilike(exams.institution, `%${filters.institution.trim()}%`));
    }
    if (filters.hasSolution) {
      conditions.push(eq(exams.hasSolution, true));
    }
    if (filters.search && filters.search.trim().length > 0) {
      const pattern = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(exams.title, pattern),
          ilike(exams.wilaya, pattern),
          ilike(exams.teacherName, pattern),
          ilike(exams.institution, pattern),
        ),
      );
    }
    if (filters.mineOnly && filters.currentUserId) {
      conditions.push(eq(exams.userId, filters.currentUserId));
    }

    let savedIdSet = new Set<number>();
    if (filters.currentUserId) {
      const savedRows = await db
        .select({ examId: savedExams.examId })
        .from(savedExams)
        .where(eq(savedExams.userId, filters.currentUserId));
      savedIdSet = new Set(savedRows.map((r) => r.examId));

      if (filters.savedOnly) {
        if (savedIdSet.size === 0) {
          return { exams: [], total: 0, page: 1, limit, totalPages: 1 };
        }
        conditions.push(inArray(exams.id, Array.from(savedIdSet)));
      }
    } else if (filters.savedOnly || filters.mineOnly) {
      return { exams: [], total: 0, page: 1, limit, totalPages: 1 };
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [countRow] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(exams)
      .where(whereClause);

    const total = countRow?.total ?? 0;
    const totalPages = Math.max(Math.ceil(total / limit), 1);
    const page = Math.min(requestedPage, totalPages);
    const offset = (page - 1) * limit;

    const orderByColumn =
      filters.sort === 'downloads' ? desc(exams.downloads) : desc(exams.createdAt);

    const rows = await db
      .select()
      .from(exams)
      .where(whereClause)
      .orderBy(orderByColumn, desc(exams.id))
      .limit(limit)
      .offset(offset);

    const ratingMap = await getExamRatingMap(rows.map((r) => r.id));

    return {
      exams: rows.map((row) => {
        const ratingInfo = ratingMap.get(row.id);
        return {
          ...row,
          isSaved: savedIdSet.has(row.id),
          isOwner: Boolean(filters.currentUserId && row.userId === filters.currentUserId),
          averageRating: ratingInfo?.averageRating ?? 0,
          reviewCount: ratingInfo?.reviewCount ?? 0,
        };
      }),
      total,
      page,
      limit,
      totalPages,
    };
  } catch (error) {
    console.error('Database listExams failed:', error);
    throw new Error('تعذر تحميل قائمة المواضيع من قاعدة البيانات.', { cause: error });
  }
}

export async function getExamStats() {
  try {
    const [totals] = await db
      .select({
        totalExams: sql<number>`count(*)::int`,
        withSolutions: sql<number>`count(*) filter (where ${exams.hasSolution} = true)::int`,
        totalDownloads: sql<number>`coalesce(sum(${exams.downloads}), 0)::int`,
        wilayaCount: sql<number>`count(distinct ${exams.wilaya})::int`,
      })
      .from(exams);

    const stageRows = await db
      .select({
        stageId: exams.stageId,
        count: sql<number>`count(*)::int`,
        downloads: sql<number>`coalesce(sum(${exams.downloads}), 0)::int`,
      })
      .from(exams)
      .groupBy(exams.stageId);

    const subjectRows = await db
      .select({
        subjectId: exams.subjectId,
        count: sql<number>`count(*)::int`,
      })
      .from(exams)
      .groupBy(exams.subjectId)
      .orderBy(desc(sql`count(*)`));

    return {
      totalExams: totals?.totalExams ?? 0,
      withSolutions: totals?.withSolutions ?? 0,
      totalDownloads: totals?.totalDownloads ?? 0,
      wilayaCount: totals?.wilayaCount ?? 0,
      byStage: stageRows,
      bySubject: subjectRows,
    };
  } catch (error) {
    console.error('Database getExamStats failed:', error);
    throw new Error('تعذر تحميل إحصائيات بنك الاختبارات.', { cause: error });
  }
}

export async function getExamById(id: number): Promise<ExamRecord | null> {
  try {
    const [row] = await db.select().from(exams).where(eq(exams.id, id));
    return row ?? null;
  } catch (error) {
    console.error('Database getExamById failed:', error);
    throw new Error('تعذر جلب بيانات الموضوع.', { cause: error });
  }
}

export async function getExamDtoById(
  id: number,
  currentUserId?: number,
): Promise<ExamDto | null> {
  try {
    const row = await getExamById(id);
    if (!row) {
      return null;
    }

    let isSaved = false;
    if (currentUserId) {
      const [savedRow] = await db
        .select({ id: savedExams.id })
        .from(savedExams)
        .where(and(eq(savedExams.examId, id), eq(savedExams.userId, currentUserId)));
      isSaved = Boolean(savedRow);
    }

    const ratingInfo = await getExamRatingSummary(id);

    return {
      ...row,
      isSaved,
      isOwner: Boolean(currentUserId && row.userId === currentUserId),
      averageRating: ratingInfo.averageRating,
      reviewCount: ratingInfo.reviewCount,
    };
  } catch (error) {
    console.error('Database getExamDtoById failed:', error);
    throw new Error('تعذر جلب بيانات الموضوع.', { cause: error });
  }
}

export async function createExam(input: CreateExamInput, userId: number): Promise<ExamDto> {
  try {
    const [created] = await db
      .insert(exams)
      .values({
        title: input.title,
        stageId: input.stageId,
        levelId: input.levelId,
        subjectId: input.subjectId,
        termId: input.termId,
        wilaya: input.wilaya,
        pdfUrl: input.pdfUrl,
        solUrl: input.solUrl,
        hasSolution: input.hasSolution,
        examType: input.examType,
        academicYear: input.academicYear,
        teacherName: input.teacherName,
        institution: input.institution,
        downloads: 0,
        userId,
      })
      .returning();

    return {
      ...created,
      isSaved: false,
      isOwner: true,
      averageRating: 0,
      reviewCount: 0,
    };
  } catch (error) {
    console.error('Database createExam failed:', error);
    throw new Error('تعذر حفظ الموضوع الجديد في قاعدة البيانات.', { cause: error });
  }
}

export async function updateExam(
  id: number,
  input: CreateExamInput,
  userId: number,
): Promise<ExamDto | null> {
  try {
    const [updated] = await db
      .update(exams)
      .set({
        title: input.title,
        stageId: input.stageId,
        levelId: input.levelId,
        subjectId: input.subjectId,
        termId: input.termId,
        wilaya: input.wilaya,
        pdfUrl: input.pdfUrl,
        solUrl: input.solUrl,
        hasSolution: input.hasSolution,
        examType: input.examType,
        academicYear: input.academicYear,
        teacherName: input.teacherName,
        institution: input.institution,
      })
      .where(and(eq(exams.id, id), eq(exams.userId, userId)))
      .returning();

    if (!updated) {
      return null;
    }

    const [savedRow] = await db
      .select({ id: savedExams.id })
      .from(savedExams)
      .where(and(eq(savedExams.examId, id), eq(savedExams.userId, userId)));

    const ratingInfo = await getExamRatingSummary(id);

    return {
      ...updated,
      isSaved: Boolean(savedRow),
      isOwner: true,
      averageRating: ratingInfo.averageRating,
      reviewCount: ratingInfo.reviewCount,
    };
  } catch (error) {
    console.error('Database updateExam failed:', error);
    throw new Error('تعذر تحديث الموضوع.', { cause: error });
  }
}

export async function deleteExam(id: number, userId: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(exams)
      .where(and(eq(exams.id, id), eq(exams.userId, userId)))
      .returning({ id: exams.id });

    return deleted.length > 0;
  } catch (error) {
    console.error('Database deleteExam failed:', error);
    throw new Error('تعذر حذف الموضوع.', { cause: error });
  }
}

export async function incrementExamDownloads(id: number): Promise<{ id: number; downloads: number } | null> {
  try {
    const [updated] = await db
      .update(exams)
      .set({
        downloads: sql`${exams.downloads} + 1`,
      })
      .where(eq(exams.id, id))
      .returning({ id: exams.id, downloads: exams.downloads });

    return updated ?? null;
  } catch (error) {
    console.error('Database incrementExamDownloads failed:', error);
    throw new Error('تعذر تحديث عداد التحميلات.', { cause: error });
  }
}

export async function toggleSavedExam(examId: number, userId: number): Promise<{ saved: boolean }> {
  try {
    const [existing] = await db
      .select({ id: savedExams.id })
      .from(savedExams)
      .where(and(eq(savedExams.examId, examId), eq(savedExams.userId, userId)));

    if (existing) {
      await db.delete(savedExams).where(eq(savedExams.id, existing.id));
      return { saved: false };
    }

    await db.insert(savedExams).values({ examId, userId });
    return { saved: true };
  } catch (error) {
    console.error('Database toggleSavedExam failed:', error);
    throw new Error('تعذر تحديث قائمة المحفوظات.', { cause: error });
  }
}
