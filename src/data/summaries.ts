import type { LessonSummaryItem } from '../types/summary.ts';
import { PRIMARY_SUMMARIES } from './summariesPrimary.ts';
import { MIDDLE_SUMMARIES } from './summariesMiddle.ts';
import { SECONDARY_SUMMARIES } from './summariesSecondary.ts';
import { EXTRA_LESSON_SUMMARIES } from './summariesExtraLessons.ts';

export type { LessonSummaryItem };

export const LESSON_SUMMARIES: LessonSummaryItem[] = [
  ...PRIMARY_SUMMARIES,
  ...MIDDLE_SUMMARIES,
  ...SECONDARY_SUMMARIES,
  ...EXTRA_LESSON_SUMMARIES,
];
