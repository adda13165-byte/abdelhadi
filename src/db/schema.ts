import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const exams = pgTable('exams', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  stageId: varchar('stage_id', { length: 20 }).notNull(),
  levelId: varchar('level_id', { length: 20 }).notNull(),
  subjectId: varchar('subject_id', { length: 20 }).notNull(),
  termId: varchar('term_id', { length: 20 }).notNull(),
  wilaya: varchar('wilaya', { length: 100 }).notNull().default('الجزائر'),
  pdfUrl: varchar('pdf_url', { length: 500 }).notNull(),
  solUrl: varchar('sol_url', { length: 500 }),
  hasSolution: boolean('has_solution').notNull().default(false),
  downloads: integer('downloads').notNull().default(0),
  examType: varchar('exam_type', { length: 30 }).notNull().default('test'),
  academicYear: varchar('academic_year', { length: 20 }).notNull().default('2025-2026'),
  teacherName: varchar('teacher_name', { length: 120 }).notNull().default('أستاذ المادة'),
  institution: varchar('institution', { length: 160 }).notNull().default('مؤسسة تربوية وطنية'),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const savedExams = pgTable(
  'saved_exams',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    examId: integer('exam_id')
      .references(() => exams.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_exams_user_exam_idx').on(table.userId, table.examId)],
);

export const userPreferences = pgTable('user_preferences', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  preferredStages: jsonb('preferred_stages').$type<string[]>().notNull().default([]),
  preferredSubjects: jsonb('preferred_subjects').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  examId: integer('exam_id')
    .references(() => exams.id, { onDelete: 'cascade' })
    .notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const examReviews = pgTable(
  'exam_reviews',
  {
    id: serial('id').primaryKey(),
    examId: integer('exam_id')
      .references(() => exams.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    rating: integer('rating').notNull(),
    comment: varchar('comment', { length: 500 }).notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('exam_reviews_user_exam_idx').on(table.userId, table.examId)],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  exams: many(exams),
  savedExams: many(savedExams),
  preferences: one(userPreferences),
  notifications: many(notifications),
  reviews: many(examReviews),
}));

export const examsRelations = relations(exams, ({ one, many }) => ({
  author: one(users, {
    fields: [exams.userId],
    references: [users.id],
  }),
  savedBy: many(savedExams),
  notifications: many(notifications),
  reviews: many(examReviews),
}));

export const savedExamsRelations = relations(savedExams, ({ one }) => ({
  user: one(users, {
    fields: [savedExams.userId],
    references: [users.id],
  }),
  exam: one(exams, {
    fields: [savedExams.examId],
    references: [exams.id],
  }),
}));

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userPreferences.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  exam: one(exams, {
    fields: [notifications.examId],
    references: [exams.id],
  }),
}));

export const examReviewsRelations = relations(examReviews, ({ one }) => ({
  user: one(users, {
    fields: [examReviews.userId],
    references: [users.id],
  }),
  exam: one(exams, {
    fields: [examReviews.examId],
    references: [exams.id],
  }),
}));

export type UserRecord = typeof users.$inferSelect;
export type ExamRecord = typeof exams.$inferSelect;
export type NewExamRecord = typeof exams.$inferInsert;
export type UserPreferencesRecord = typeof userPreferences.$inferSelect;
export type NotificationRecord = typeof notifications.$inferSelect;
export type ExamReviewRecord = typeof examReviews.$inferSelect;
