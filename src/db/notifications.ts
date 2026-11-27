import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { ExamRecord, exams, notifications, userPreferences } from './schema.ts';
import { getStageLabel, getSubjectLabel } from '../shared/curriculum.ts';

export interface UserPreferencesDto {
  preferredStages: string[];
  preferredSubjects: string[];
}

export interface NotificationDto {
  id: number;
  examId: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  exam: {
    id: number;
    title: string;
    stageId: string;
    levelId: string;
    subjectId: string;
    termId: string;
    wilaya: string;
    pdfUrl: string;
    solUrl: string | null;
    hasSolution: boolean;
    downloads: number;
    examType: string;
    academicYear: string;
    teacherName: string;
    institution: string;
    userId: number | null;
    createdAt: string;
  } | null;
}

export async function getUserPreferences(userId: number): Promise<UserPreferencesDto> {
  try {
    const [row] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId));

    return {
      preferredStages: Array.isArray(row?.preferredStages) ? row.preferredStages : [],
      preferredSubjects: Array.isArray(row?.preferredSubjects) ? row.preferredSubjects : [],
    };
  } catch (error) {
    console.error('Database getUserPreferences failed:', error);
    throw new Error('تعذر جلب تفضيلات التنبيهات.', { cause: error });
  }
}

export async function upsertUserPreferences(
  userId: number,
  preferredStages: string[],
  preferredSubjects: string[],
): Promise<UserPreferencesDto> {
  try {
    const [saved] = await db
      .insert(userPreferences)
      .values({
        userId,
        preferredStages,
        preferredSubjects,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: {
          preferredStages,
          preferredSubjects,
          updatedAt: new Date(),
        },
      })
      .returning();

    return {
      preferredStages: saved.preferredStages,
      preferredSubjects: saved.preferredSubjects,
    };
  } catch (error) {
    console.error('Database upsertUserPreferences failed:', error);
    throw new Error('تعذر حفظ تفضيلات التنبيهات.', { cause: error });
  }
}

export async function notifySubscribersForExam(exam: ExamRecord): Promise<number> {
  try {
    const allPrefs = await db.select().from(userPreferences);
    const matchingUserIds = allPrefs
      .filter((pref) => {
        const matchesStage =
          Array.isArray(pref.preferredStages) && pref.preferredStages.includes(exam.stageId);
        const matchesSubject =
          Array.isArray(pref.preferredSubjects) && pref.preferredSubjects.includes(exam.subjectId);
        return matchesStage || matchesSubject;
      })
      .map((pref) => pref.userId);

    if (matchingUserIds.length === 0) {
      return 0;
    }

    const subjectLabel = getSubjectLabel(exam.subjectId);
    const stageLabel = getStageLabel(exam.stageId);
    const title = `موضوع جديد في ${subjectLabel}`;
    const message = `${exam.title} (${stageLabel})`;

    await db.insert(notifications).values(
      matchingUserIds.map((uid) => ({
        userId: uid,
        examId: exam.id,
        title,
        message,
        isRead: false,
      })),
    );

    return matchingUserIds.length;
  } catch (error) {
    console.error('Database notifySubscribersForExam failed:', error);
    // Do not break exam creation if notification dispatch fails
    return 0;
  }
}

export async function listUserNotifications(userId: number): Promise<{
  notifications: NotificationDto[];
  unreadCount: number;
}> {
  try {
    const rows = await db
      .select({
        notification: notifications,
        exam: exams,
      })
      .from(notifications)
      .leftJoin(exams, eq(notifications.examId, exams.id))
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(25);

    const mapped: NotificationDto[] = rows.map(({ notification, exam }) => ({
      id: notification.id,
      examId: notification.examId,
      title: notification.title,
      message: notification.message,
      isRead: notification.isRead,
      createdAt: notification.createdAt.toISOString(),
      exam: exam
        ? {
            id: exam.id,
            title: exam.title,
            stageId: exam.stageId,
            levelId: exam.levelId,
            subjectId: exam.subjectId,
            termId: exam.termId,
            wilaya: exam.wilaya,
            pdfUrl: exam.pdfUrl,
            solUrl: exam.solUrl,
            hasSolution: exam.hasSolution,
            downloads: exam.downloads,
            examType: exam.examType,
            academicYear: exam.academicYear,
            teacherName: exam.teacherName,
            institution: exam.institution,
            userId: exam.userId,
            createdAt: exam.createdAt.toISOString(),
          }
        : null,
    }));

    const unreadCount = mapped.filter((n) => !n.isRead).length;
    return { notifications: mapped, unreadCount };
  } catch (error) {
    console.error('Database listUserNotifications failed:', error);
    throw new Error('تعذر تحميل التنبيهات.', { cause: error });
  }
}

export async function markNotificationRead(notificationId: number, userId: number): Promise<boolean> {
  try {
    const updated = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
      .returning({ id: notifications.id });

    return updated.length > 0;
  } catch (error) {
    console.error('Database markNotificationRead failed:', error);
    throw new Error('تعذر تحديث حالة التنبيه.', { cause: error });
  }
}

export async function markAllNotificationsRead(userId: number): Promise<void> {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  } catch (error) {
    console.error('Database markAllNotificationsRead failed:', error);
    throw new Error('تعذر تحديد جميع التنبيهات كمقروءة.', { cause: error });
  }
}
