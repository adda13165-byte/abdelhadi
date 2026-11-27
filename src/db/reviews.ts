import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { examReviews, users } from './schema.ts';

export interface ExamRatingAggregate {
  averageRating: number;
  reviewCount: number;
}

export interface ExamReviewDto {
  id: number;
  examId: number;
  rating: number;
  comment: string;
  authorName: string;
  isOwner: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExamReviewsListResult {
  averageRating: number;
  reviewCount: number;
  userReview: ExamReviewDto | null;
  reviews: ExamReviewDto[];
}

function formatPublicAuthorName(displayName: string | null, email: string | null): string {
  const cleanDisplay = displayName?.trim();
  if (cleanDisplay) return cleanDisplay;
  if (email && email.includes('@')) {
    const localPart = email.split('@')[0]?.trim();
    if (localPart && !localPart.endsWith('.local')) {
      return localPart.slice(0, 24);
    }
  }
  return 'مستخدم منصة عبد الهادي';
}

export async function getExamRatingMap(
  examIds: number[],
): Promise<Map<number, ExamRatingAggregate>> {
  const result = new Map<number, ExamRatingAggregate>();
  if (examIds.length === 0) return result;

  try {
    const rows = await db
      .select({
        examId: examReviews.examId,
        averageRating: sql<number>`coalesce(round(avg(${examReviews.rating})::numeric, 1)::float, 0)`,
        reviewCount: sql<number>`count(*)::int`,
      })
      .from(examReviews)
      .where(inArray(examReviews.examId, examIds))
      .groupBy(examReviews.examId);

    for (const row of rows) {
      result.set(row.examId, {
        averageRating: Number(row.averageRating) || 0,
        reviewCount: Number(row.reviewCount) || 0,
      });
    }
    return result;
  } catch (error) {
    console.error('Database getExamRatingMap failed:', error);
    return result;
  }
}

export async function getExamRatingSummary(examId: number): Promise<ExamRatingAggregate> {
  try {
    const [row] = await db
      .select({
        averageRating: sql<number>`coalesce(round(avg(${examReviews.rating})::numeric, 1)::float, 0)`,
        reviewCount: sql<number>`count(*)::int`,
      })
      .from(examReviews)
      .where(eq(examReviews.examId, examId));

    return {
      averageRating: Number(row?.averageRating) || 0,
      reviewCount: Number(row?.reviewCount) || 0,
    };
  } catch (error) {
    console.error('Database getExamRatingSummary failed:', error);
    return { averageRating: 0, reviewCount: 0 };
  }
}

export async function listExamReviews(
  examId: number,
  currentUserId?: number,
): Promise<ExamReviewsListResult> {
  try {
    const [summary, rows] = await Promise.all([
      getExamRatingSummary(examId),
      db
        .select({
          id: examReviews.id,
          examId: examReviews.examId,
          userId: examReviews.userId,
          rating: examReviews.rating,
          comment: examReviews.comment,
          createdAt: examReviews.createdAt,
          updatedAt: examReviews.updatedAt,
          displayName: users.displayName,
          email: users.email,
        })
        .from(examReviews)
        .leftJoin(users, eq(examReviews.userId, users.id))
        .where(eq(examReviews.examId, examId))
        .orderBy(desc(examReviews.updatedAt), desc(examReviews.id))
        .limit(50),
    ]);

    const mapped: ExamReviewDto[] = rows.map((row) => ({
      id: row.id,
      examId: row.examId,
      rating: row.rating,
      comment: row.comment,
      authorName: formatPublicAuthorName(row.displayName, row.email),
      isOwner: Boolean(currentUserId && row.userId === currentUserId),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));

    const userReview = mapped.find((r) => r.isOwner) ?? null;

    return {
      averageRating: summary.averageRating,
      reviewCount: summary.reviewCount,
      userReview,
      reviews: mapped,
    };
  } catch (error) {
    console.error('Database listExamReviews failed:', error);
    throw new Error('تعذر تحميل التقييمات والمراجعات.', { cause: error });
  }
}

export async function upsertExamReview(
  examId: number,
  userId: number,
  rating: number,
  comment: string,
): Promise<{ review: ExamReviewDto; averageRating: number; reviewCount: number }> {
  try {
    const now = new Date();
    const [saved] = await db
      .insert(examReviews)
      .values({
        examId,
        userId,
        rating,
        comment,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [examReviews.userId, examReviews.examId],
        set: {
          rating,
          comment,
          updatedAt: now,
        },
      })
      .returning();

    const [userRow] = await db
      .select({ displayName: users.displayName, email: users.email })
      .from(users)
      .where(eq(users.id, userId));

    const summary = await getExamRatingSummary(examId);

    return {
      review: {
        id: saved.id,
        examId: saved.examId,
        rating: saved.rating,
        comment: saved.comment,
        authorName: formatPublicAuthorName(userRow?.displayName ?? null, userRow?.email ?? null),
        isOwner: true,
        createdAt: saved.createdAt.toISOString(),
        updatedAt: saved.updatedAt.toISOString(),
      },
      averageRating: summary.averageRating,
      reviewCount: summary.reviewCount,
    };
  } catch (error) {
    console.error('Database upsertExamReview failed:', error);
    throw new Error('تعذر حفظ التقييم.', { cause: error });
  }
}

export async function deleteExamReview(
  examId: number,
  reviewId: number,
  userId: number,
): Promise<{ deleted: boolean; averageRating: number; reviewCount: number }> {
  try {
    const removed = await db
      .delete(examReviews)
      .where(
        and(
          eq(examReviews.id, reviewId),
          eq(examReviews.examId, examId),
          eq(examReviews.userId, userId),
        ),
      )
      .returning({ id: examReviews.id });

    const summary = await getExamRatingSummary(examId);
    return {
      deleted: removed.length > 0,
      averageRating: summary.averageRating,
      reviewCount: summary.reviewCount,
    };
  } catch (error) {
    console.error('Database deleteExamReview failed:', error);
    throw new Error('تعذر حذف التقييم.', { cause: error });
  }
}
