export interface StageOption {
  id: string;
  label: string;
  shortLabel: string;
  certificate: string;
}

export interface LevelOption {
  id: string;
  stageId: string;
  label: string;
  shortLabel: string;
}

export interface SubjectOption {
  id: string;
  label: string;
}

export interface TermOption {
  id: string;
  label: string;
}

export interface ExamTypeOption {
  id: string;
  label: string;
}

export const STAGES: StageOption[] = [
  { id: 'primary', label: 'التعليم الابتدائي', shortLabel: 'الابتدائي', certificate: 'نهاية التعليم الابتدائي' },
  { id: 'middle', label: 'التعليم المتوسط', shortLabel: 'المتوسط', certificate: 'شهادة التعليم المتوسط (BEM)' },
  { id: 'secondary', label: 'التعليم الثانوي', shortLabel: 'الثانوي', certificate: 'شهادة البكالوريا (BAC)' },
];

export const LEVELS: LevelOption[] = [
  { id: '1ap', stageId: 'primary', label: 'السنة الأولى ابتدائي', shortLabel: '1 ابتدائي' },
  { id: '2ap', stageId: 'primary', label: 'السنة الثانية ابتدائي', shortLabel: '2 ابتدائي' },
  { id: '3ap', stageId: 'primary', label: 'السنة الثالثة ابتدائي', shortLabel: '3 ابتدائي' },
  { id: '4ap', stageId: 'primary', label: 'السنة الرابعة ابتدائي', shortLabel: '4 ابتدائي' },
  { id: '5ap', stageId: 'primary', label: 'السنة الخامسة ابتدائي', shortLabel: '5 ابتدائي' },
  { id: '1am', stageId: 'middle', label: 'السنة الأولى متوسط', shortLabel: '1 متوسط' },
  { id: '2am', stageId: 'middle', label: 'السنة الثانية متوسط', shortLabel: '2 متوسط' },
  { id: '3am', stageId: 'middle', label: 'السنة الثالثة متوسط', shortLabel: '3 متوسط' },
  { id: '4am', stageId: 'middle', label: 'السنة الرابعة متوسط (BEM)', shortLabel: '4 متوسط' },
  { id: '1as', stageId: 'secondary', label: 'السنة الأولى ثانوي', shortLabel: '1 ثانوي' },
  { id: '2as', stageId: 'secondary', label: 'السنة الثانية ثانوي', shortLabel: '2 ثانوي' },
  { id: '3as', stageId: 'secondary', label: 'السنة الثالثة ثانوي (BAC)', shortLabel: '3 ثانوي' },
];

export const SUBJECTS: SubjectOption[] = [
  { id: 'math', label: 'الرياضيات' },
  { id: 'physics', label: 'العلوم الفيزيائية' },
  { id: 'science', label: 'علوم الطبيعة والحياة' },
  { id: 'arabic', label: 'اللغة العربية' },
  { id: 'french', label: 'اللغة الفرنسية' },
  { id: 'english', label: 'اللغة الإنجليزية' },
  { id: 'islamic', label: 'العلوم الإسلامية' },
  { id: 'history_geo', label: 'التاريخ والجغرافيا' },
  { id: 'philosophy', label: 'الفلسفة' },
  { id: 'informatics', label: 'الإعلام الآلي' },
];

export const TERMS: TermOption[] = [
  { id: 't1', label: 'الفصل الأول' },
  { id: 't2', label: 'الفصل الثاني' },
  { id: 't3', label: 'الفصل الثالث' },
  { id: 'national', label: 'امتحانات رسمية وتجريبية' },
];

export const EXAM_TYPES: ExamTypeOption[] = [
  { id: 'test', label: 'اختبار فصلي' },
  { id: 'assignment', label: 'فرض محروس' },
  { id: 'official', label: 'امتحان رسمي / تجريبي' },
];

export const WILAYAS: string[] = [
  'الجزائر',
  'وهران',
  'قسنطينة',
  'سطيف',
  'باتنة',
  'تيزي وزو',
  'عنابة',
  'بجاية',
  'البليدة',
  'تلمسان',
  'بسكرة',
  'ورقلة',
  'الشلف',
  'سكيكدة',
  'جيجل',
  'بومرداس',
  'تيبازة',
  'مستغانم',
  'سيدي بلعباس',
  'المدية',
  'المسيلة',
  'برج بوعريريج',
  'غرداية',
  'أدرار',
];

export const ACADEMIC_YEARS: string[] = ['2025-2026', '2024-2025', '2023-2024', '2022-2023'];

export function getStageLabel(stageId: string): string {
  return STAGES.find((s) => s.id === stageId)?.label ?? stageId;
}

export function getLevelLabel(levelId: string): string {
  return LEVELS.find((l) => l.id === levelId)?.label ?? levelId;
}

export function getLevelShortLabel(levelId: string): string {
  return LEVELS.find((l) => l.id === levelId)?.shortLabel ?? levelId;
}

export function getSubjectLabel(subjectId: string): string {
  return SUBJECTS.find((s) => s.id === subjectId)?.label ?? subjectId;
}

export function getTermLabel(termId: string): string {
  return TERMS.find((t) => t.id === termId)?.label ?? termId;
}

export function getExamTypeLabel(examType: string): string {
  return EXAM_TYPES.find((t) => t.id === examType)?.label ?? 'اختبار فصلي';
}

export function isValidStageId(stageId: string): boolean {
  return STAGES.some((s) => s.id === stageId);
}

export function isValidLevelForStage(levelId: string, stageId: string): boolean {
  return LEVELS.some((l) => l.id === levelId && l.stageId === stageId);
}

export function isValidSubjectId(subjectId: string): boolean {
  return SUBJECTS.some((s) => s.id === subjectId);
}

export function isValidTermId(termId: string): boolean {
  return TERMS.some((t) => t.id === termId);
}

export function isSafeResourceUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (trimmed.startsWith('/paper/')) {
    return /^\/paper\/[a-zA-Z0-9_-]+$/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
