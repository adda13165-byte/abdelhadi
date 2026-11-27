export interface LessonSummaryItem {
  id: string;
  stageId: 'primary' | 'middle' | 'secondary';
  levelId: string;
  subjectId: string;
  termId?: 't1' | 't2' | 't3' | 'all';
  termLabel: string;
  title: string;
  overview: string;
  definitions: string[];
  formulas: string[];
  workedExample: {
    problem: string;
    steps: string[];
    answer: string;
  };
  pitfalls: string[];
  isAiGenerated?: boolean;
}
