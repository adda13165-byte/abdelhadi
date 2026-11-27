import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookMarked,
  Calculator,
  CheckCircle2,
  Lightbulb,
  Maximize2,
  Printer,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { LESSON_SUMMARIES, LessonSummaryItem } from '../data/summaries.ts';
import {
  getLevelLabel,
  getLevelShortLabel,
  getStageLabel,
  getSubjectLabel,
  LEVELS,
  STAGES,
  SUBJECTS,
} from '../shared/curriculum.ts';

const SUMMARY_TERMS = [
  { id: 't1', label: 'الفصل الأول' },
  { id: 't2', label: 'الفصل الثاني' },
  { id: 't3', label: 'الفصل الثالث' },
] as const;

function matchesTermFilter(item: LessonSummaryItem, termId: string): boolean {
  if (!termId) return true;
  if (item.termId === 'all') return true;
  if (item.termLabel.includes('الثلاثة') || item.termLabel.includes('جميع')) return true;
  if (item.termId === termId) return true;
  if (termId === 't1' && item.termLabel.includes('الأول')) return true;
  if (termId === 't2' && item.termLabel.includes('الثاني')) return true;
  if (termId === 't3' && item.termLabel.includes('الثالث')) return true;
  return false;
}

function ColorSummaryDetail({
  summary,
  onClose,
  onOpenModal,
}: {
  summary: LessonSummaryItem;
  onClose?: () => void;
  onOpenModal?: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {getStageLabel(summary.stageId)} · {getLevelLabel(summary.levelId)} ·{' '}
            {getSubjectLabel(summary.subjectId)} · {summary.termLabel}
            {summary.isAiGenerated ? ' · مولّد بالذكاء الاصطناعي' : ''}
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
            {summary.title}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {summary.overview}
          </p>
        </div>

        <div className="no-print flex items-center gap-2 shrink-0">
          {onOpenModal && (
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>تكبير للمراجعة</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة الملخص</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الملخص"
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Color-coded 4-quadrant summary grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 font-bold text-sm">
            <BookMarked className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>التعاريف والمفاهيم الأساسية</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {summary.definitions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                  0{idx + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-sky-50/70 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/60 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sky-950 dark:text-sky-300 font-bold text-sm">
            <Calculator className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />
            <span>القوانين والمنهجية</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {summary.formulas.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono tabular-nums text-xs font-bold text-sky-700 dark:text-sky-400 mt-1">
                  0{idx + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-950 dark:text-amber-300 font-bold text-sm">
            <Lightbulb className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>مثال تطبيقي محلول</span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {summary.workedExample.problem}
          </p>
          <ol className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200 leading-relaxed list-decimal list-inside">
            {summary.workedExample.steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
          <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/50 flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-200">
            <CheckCircle2 className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>النتيجة: {summary.workedExample.answer}</span>
          </div>
        </div>

        <div className="bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-rose-950 dark:text-rose-300 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0" />
            <span>أخطاء شائعة يجب تجنبها</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {summary.pitfalls.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono tabular-nums text-xs font-bold text-rose-700 dark:text-rose-400 mt-1">
                  !
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function SummariesSection() {
  const [selectedStage, setSelectedStage] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedTerm, setSelectedTerm] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeSummary, setActiveSummary] = useState<LessonSummaryItem | null>(
    LESSON_SUMMARIES.find((s) => s.levelId === '3as' && s.subjectId === 'math') ??
      LESSON_SUMMARIES[0],
  );
  const [modalOpen, setModalOpen] = useState(false);

  // AI Custom Summary Generator state
  const [aiStage, setAiStage] = useState<'primary' | 'middle' | 'secondary'>('secondary');
  const [aiLevel, setAiLevel] = useState<string>('3as');
  const [aiSubject, setAiSubject] = useState<string>('math');
  const [aiLessonTitle, setAiLessonTitle] = useState<string>('');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [customSummaries, setCustomSummaries] = useState<LessonSummaryItem[]>([]);
  const [summaryImgFailed, setSummaryImgFailed] = useState(false);

  const visibleLevels = useMemo(
    () => (selectedStage ? LEVELS.filter((l) => l.stageId === selectedStage) : LEVELS),
    [selectedStage],
  );

  const aiStageLevels = useMemo(
    () => LEVELS.filter((l) => l.stageId === aiStage),
    [aiStage],
  );

  const allSummaries = useMemo(
    () => [...customSummaries, ...LESSON_SUMMARIES],
    [customSummaries],
  );

  const filteredSummaries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allSummaries.filter((item) => {
      if (selectedStage && item.stageId !== selectedStage) return false;
      if (selectedLevel && item.levelId !== selectedLevel) return false;
      if (selectedSubject && item.subjectId !== selectedSubject) return false;
      if (!matchesTermFilter(item, selectedTerm)) return false;
      if (query) {
        const haystack = [
          item.title,
          item.overview,
          item.termLabel,
          getLevelLabel(item.levelId),
          getSubjectLabel(item.subjectId),
          ...item.definitions,
          ...item.formulas,
          item.workedExample.problem,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [allSummaries, selectedStage, selectedLevel, selectedSubject, selectedTerm, searchQuery]);

  // Keep activeSummary synced with current filter results
  useEffect(() => {
    if (
      filteredSummaries.length > 0 &&
      (!activeSummary || !filteredSummaries.some((item) => item.id === activeSummary.id))
    ) {
      setActiveSummary(filteredSummaries[0]);
    }
  }, [filteredSummaries, activeSummary]);

  const handleStageSelect = (stageId: string) => {
    setSelectedStage(stageId);
    if (stageId && selectedLevel && !LEVELS.some((l) => l.id === selectedLevel && l.stageId === stageId)) {
      setSelectedLevel('');
    }
  };

  const resetAllFilters = () => {
    setSelectedStage('');
    setSelectedLevel('');
    setSelectedSubject('');
    setSelectedTerm('');
    setSearchQuery('');
  };

  const hasActiveFilters = Boolean(
    selectedStage || selectedLevel || selectedSubject || selectedTerm || searchQuery.trim(),
  );

  const handleAiStageChange = (nextStage: 'primary' | 'middle' | 'secondary') => {
    setAiStage(nextStage);
    const firstLevel = LEVELS.find((l) => l.stageId === nextStage);
    if (firstLevel) setAiLevel(firstLevel.id);
  };

  const handleGenerateAiSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    const cleanTitle = aiLessonTitle.trim();
    if (cleanTitle.length < 2) {
      setAiError('يرجى كتابة عنوان الدرس أولاً (مثال: المتتاليات الهندسية أو الإعراب التقديري).');
      return;
    }

    setGeneratingAi(true);
    try {
      const res = await fetch('/api/ai/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageId: aiStage,
          levelId: aiLevel,
          subjectId: aiSubject,
          lessonTitle: cleanTitle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر توليد الملخص الملون.');
      }

      const generated: LessonSummaryItem = {
        id: `ai-${Date.now()}`,
        stageId: aiStage,
        levelId: aiLevel,
        subjectId: aiSubject,
        termId: 'all',
        termLabel: 'ملخص مراجعة مركز',
        title: data.summary.title,
        overview: data.summary.overview,
        definitions: data.summary.definitions,
        formulas: data.summary.formulas,
        workedExample: data.summary.workedExample,
        pitfalls: data.summary.pitfalls,
        isAiGenerated: true,
      };

      setCustomSummaries((prev) => [generated, ...prev]);
      setActiveSummary(generated);
      setModalOpen(true);
      setAiLessonTitle('');
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'تعذر الاتصال بالمساعد الذكي.');
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <>
      <section
        id="summaries"
        className="no-print bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-14 transition-colors"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                بطاقات المراجعة البصرية · من 1 ابتدائي إلى البكالوريا
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                ملخصات لجميع الدروس في جميع المواد والمستويات
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                ملخصات مركزة تغطي كافة المستويات الإثني عشر والمواد العشر، منظمة بأربعة ألوان
                تعليمية واضحة لتسهيل الفهم والحفظ السريع مع طباعة نظيفة أو توليد فوري لأي درس إضافي.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-emerald-500" aria-hidden="true" />
                  <span>التعاريف والمفاهيم</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-sky-500" aria-hidden="true" />
                  <span>القوانين والمنهجية</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-amber-500" aria-hidden="true" />
                  <span>مثال تطبيقي محلول</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-rose-500" aria-hidden="true" />
                  <span>أخطاء شائعة</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-4">
              {!summaryImgFailed && (
                <div className="aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-xs">
                  <img
                    src="/src/assets/images/colorful_study_notes_preview_1795765625570.jpg"
                    alt="نماذج ملخصات دروس ملونة منظمة بألوان المراجعة في منصة عبد الهادي للتعليم"
                    referrerPolicy="no-referrer"
                    onError={() => setSummaryImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <span>التغطية الكاملة: 12 مستوى دراسياً · 10 مواد · {allSummaries.length.toLocaleString('en-US')} ملخص شامل</span>
            <span>{filteredSummaries.length.toLocaleString('en-US')} ملخص مطابق للتصفية</span>
          </div>

          {/* Stage + Level + Subject + Term + Search filters */}
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleStageSelect('')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    selectedStage === ''
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  جميع الأطوار
                </button>
                {STAGES.map((stage) => (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => handleStageSelect(stage.id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      selectedStage === stage.id
                        ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {stage.shortLabel}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن درس أو قاعدة..."
                    aria-label="البحث في ملخصات الدروس"
                    className="w-full pr-8 pl-7 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="مسح البحث"
                      className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  aria-label="تصفية الملخصات حسب الفصل"
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none focus:border-emerald-700"
                >
                  <option value="">كل الفصول</option>
                  {SUMMARY_TERMS.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="تصفية الملخصات حسب السنة الدراسية"
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none focus:border-emerald-700"
                >
                  <option value="">كل المستويات (12 مستوى)</option>
                  {visibleLevels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="تصفية الملخصات حسب المادة"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg focus:outline-none focus:border-emerald-700"
                >
                  <option value="">جميع المواد (10 مواد)</option>
                  {SUBJECTS.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.label}
                    </option>
                  ))}
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-2.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    إعادة الضبط
                  </button>
                )}
              </div>
            </div>

            {/* Level quick bar across all 12 levels */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 ml-1">
                المستوى:
              </span>
              <button
                type="button"
                onClick={() => setSelectedLevel('')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedLevel === ''
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                الكل
              </button>
              {visibleLevels.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSelectedLevel(lvl.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedLevel === lvl.id
                      ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-700 hover:text-emerald-800 dark:hover:text-emerald-300'
                  }`}
                >
                  {lvl.shortLabel}
                </button>
              ))}
            </div>

            {/* Subject quick bar across all 10 subjects */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 ml-1">
                المادة:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSubject('')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedSubject === ''
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                كل المواد
              </button>
              {SUBJECTS.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubject(sub.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedSubject === sub.id
                      ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-700 hover:text-emerald-800 dark:hover:text-emerald-300'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>

          {/* Summaries selector list + Color preview canvas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-2.5 max-h-[620px] overflow-y-auto pl-1">
              {filteredSummaries.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    لا توجد ملخصات مطابقة لكلمة البحث أو التصفية الحالية
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    يمكنك مسح التصفية أو توليد ملخص ملون مخصص لهذا الدرس عبر النموذج أسفله.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                    >
                      عرض جميع الملخصات
                    </button>
                  )}
                </div>
              ) : (
                filteredSummaries.map((item) => {
                  const isActive = activeSummary?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSummary(item)}
                      className={`w-full text-right p-4 rounded-xl border transition-colors ${
                        isActive
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/60 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {getLevelShortLabel(item.levelId)} · {getSubjectLabel(item.subjectId)} ·{' '}
                        {item.termLabel}
                        {item.isAiGenerated ? ' · ذكاء اصطناعي' : ''}
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 leading-snug">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-2.5">
                        <span className="w-4 h-1.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                        <span className="w-4 h-1.5 rounded-sm bg-sky-500" aria-hidden="true" />
                        <span className="w-4 h-1.5 rounded-sm bg-amber-500" aria-hidden="true" />
                        <span className="w-4 h-1.5 rounded-sm bg-rose-500" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-8 space-y-6">
              {activeSummary && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                  <ColorSummaryDetail
                    summary={activeSummary}
                    onOpenModal={() => setModalOpen(true)}
                  />
                </div>
              )}

              {/* AI Custom Colorful Summary Generator */}
              <form
                onSubmit={(e) => void handleGenerateAiSummary(e)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>توليد ملخص ملون لأي درس عبر الذكاء الاصطناعي</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="ai-sum-stage"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      الطور
                    </label>
                    <select
                      id="ai-sum-stage"
                      value={aiStage}
                      onChange={(e) =>
                        handleAiStageChange(e.target.value as 'primary' | 'middle' | 'secondary')
                      }
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:border-emerald-700"
                    >
                      {STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ai-sum-level"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      السنة الدراسية
                    </label>
                    <select
                      id="ai-sum-level"
                      value={aiLevel}
                      onChange={(e) => setAiLevel(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:border-emerald-700"
                    >
                      {aiStageLevels.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ai-sum-subject"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      المادة
                    </label>
                    <select
                      id="ai-sum-subject"
                      value={aiSubject}
                      onChange={(e) => setAiSubject(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:border-emerald-700"
                    >
                      {SUBJECTS.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={aiLessonTitle}
                    onChange={(e) => setAiLessonTitle(e.target.value)}
                    placeholder="اكتب عنوان الدرس (مثال: الأعداد المركبة، الاستجابة المناعية، كان وأخواتها)..."
                    className="flex-1 px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-xl focus:outline-none focus:border-emerald-700"
                  />
                  <button
                    type="submit"
                    disabled={generatingAi}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{generatingAi ? 'جاري إعداد الملخص...' : 'توليد ملخص ملون'}</span>
                  </button>
                </div>

                {aiError && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{aiError}</p>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Printable Modal View for Selected Summary */}
      {modalOpen &&
        activeSummary &&
        createPortal(
          <div
            className="print-modal-root fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="print-modal-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-xl">
              <ColorSummaryDetail summary={activeSummary} onClose={() => setModalOpen(false)} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
