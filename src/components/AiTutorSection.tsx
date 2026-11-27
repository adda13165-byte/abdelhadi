import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FileText,
  Printer,
  Send,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  EXAM_TYPES,
  getExamTypeLabel,
  getLevelLabel,
  getStageLabel,
  getSubjectLabel,
  getTermLabel,
  LEVELS,
  STAGES,
  SUBJECTS,
  TERMS,
} from '../shared/curriculum.ts';

type SuperAiMode = 'explain' | 'generate-exam' | 'quiz';

interface GeneratedExamSection {
  heading: string;
  points: string;
  lines: string[];
}

interface GeneratedExamData {
  title: string;
  duration: string;
  coefficient: string;
  sections: GeneratedExamSection[];
  solutionSections: GeneratedExamSection[];
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface GeneratedQuizData {
  title: string;
  questions: QuizQuestion[];
}

const QUICK_PROMPTS = [
  {
    label: 'شرح حساب PGCD',
    levelId: '4am',
    subjectId: 'math',
    question: 'اشرح لي خطوات إيجاد القاسم المشترك الأكبر PGCD باستعمال خوارزمية إقليدس مع مثال بسيط.',
  },
  {
    label: 'ثابت الزمن RC',
    levelId: '3as',
    subjectId: 'physics',
    question: 'كيف نستخرج ثابت الزمن τ من البيان في دارة الشحن RC وما هي معادلة المماس عند t=0؟',
  },
  {
    label: 'الاستنساخ والترجمة',
    levelId: '3as',
    subjectId: 'science',
    question: 'ما الفرق بين الاستنساخ والترجمة في تركيب البروتين من حيث المقر والإنزيمات والنواتج؟',
  },
  {
    label: 'إعراب الجمل',
    levelId: '3as',
    subjectId: 'arabic',
    question: 'كيف أميّز بين الجملة الواقعة نعتاً والجملة الواقعة حالاً مع أمثلة واضحة؟',
  },
];

export function AiTutorSection() {
  const [mode, setMode] = useState<SuperAiMode>('explain');
  const [tutorImgFailed, setTutorImgFailed] = useState(false);

  // Mode 1: Step-by-step explainer
  const [levelId, setLevelId] = useState('3as');
  const [subjectId, setSubjectId] = useState('math');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Mode 2: Full printable exam generator
  const [exStage, setExStage] = useState('secondary');
  const [exLevel, setExLevel] = useState('3as');
  const [exSubject, setExSubject] = useState('math');
  const [exTerm, setExTerm] = useState('t1');
  const [exType, setExType] = useState('test');
  const [exFocus, setExFocus] = useState('الدوال الأسية والمتتاليات العددية');
  const [generatedExam, setGeneratedExam] = useState<GeneratedExamData | null>(null);
  const [examTab, setExamTab] = useState<'paper' | 'solution'>('paper');
  const [examLoading, setExamLoading] = useState(false);
  const [examError, setExamError] = useState<string | null>(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  // Mode 3: Interactive Quiz
  const [quizLevel, setQuizLevel] = useState('3as');
  const [quizSubject, setQuizSubject] = useState('science');
  const [quizTopic, setQuizTopic] = useState('تركيب البروتين والإنزيمات');
  const [quizData, setQuizData] = useState<GeneratedQuizData | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const stageLevels = useMemo(
    () => LEVELS.filter((l) => l.stageId === exStage),
    [exStage],
  );

  const handleStageChange = (nextStage: string) => {
    setExStage(nextStage);
    const first = LEVELS.find((l) => l.stageId === nextStage);
    if (first) setExLevel(first.id);
  };

  const handleOpenExamPrint = () => {
    setPrintModalOpen(true);
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  const askTutor = async (q: string, lvl: string, sub: string) => {
    setExplainError(null);
    const trimmed = q.trim();
    if (trimmed.length < 4) {
      setExplainError('يرجى كتابة السؤال أو نص التمرين بوضوح (4 أحرف على الأقل).');
      return;
    }

    setExplainLoading(true);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          levelId: lvl,
          subjectId: sub,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر الحصول على شرح من الذكاء الاصطناعي.');
      }
      setAnswer(data.explanation);
    } catch (err: unknown) {
      setExplainError(err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالذكاء الاصطناعي.');
    } finally {
      setExplainLoading(false);
    }
  };

  const handleGenerateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setExamError(null);
    if (exFocus.trim().length < 3) {
      setExamError('يرجى تحديد محاور الدرس المطلوبة للموضوع.');
      return;
    }

    setExamLoading(true);
    try {
      const res = await fetch('/api/ai/generate-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageId: exStage,
          levelId: exLevel,
          subjectId: exSubject,
          termId: exTerm,
          examType: exType,
          topicFocus: exFocus.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر توليد الموضوع.');
      }
      setGeneratedExam(data.paper);
      setExamTab('paper');
    } catch (err: unknown) {
      setExamError(err instanceof Error ? err.message : 'تعذر توليد الموضوع بالذكاء الاصطناعي.');
    } finally {
      setExamLoading(false);
    }
  };

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuizError(null);
    if (quizTopic.trim().length < 2) {
      setQuizError('يرجى إدخال عنوان الدرس للاختبار التفاعلي.');
      return;
    }

    setQuizLoading(true);
    setQuizChecked(false);
    setQuizAnswers({});
    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          levelId: quizLevel,
          subjectId: quizSubject,
          topicTitle: quizTopic.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر إنشاء الاختبار التفاعلي.');
      }
      setQuizData(data.quiz);
    } catch (err: unknown) {
      setQuizError(err instanceof Error ? err.message : 'تعذر الاتصال بالذكاء الاصطناعي الفائق.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleCopyAnswer = async () => {
    if (!answer) return;
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const quizScore = useMemo(() => {
    if (!quizData) return 0;
    return quizData.questions.reduce(
      (acc, q, idx) => (quizAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0,
    );
  }, [quizData, quizAnswers]);

  const inputCls =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500';

  return (
    <>
      <section
        id="ai-assistant"
        className="no-print bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 py-14 transition-colors"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                الذكاء الاصطناعي الفائق · شرح · صانع امتحانات · اختبارات تفاعلية
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                محرك الذكاء الاصطناعي الفائق للمراجعة الشاملة
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                اطلب شرح أي تمرين خطوة بخطوة، أنشئ موضوع فرض أو اختبار كامل مع التصحيح النموذجي
                جاهزاً للطباعة، أو اختبر مستواك عبر أسئلة تفاعلية مصححة آلياً.
              </p>

              {/* 3 Super AI Mode Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/75 dark:bg-slate-800 rounded-xl w-fit pt-1">
                <button
                  type="button"
                  onClick={() => setMode('explain')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'explain'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>الشرح خطوة بخطوة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('generate-exam')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'generate-exam'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>توليد موضوع بالحل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('quiz')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'quiz'
                      ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>اختبار تفاعلي فوري</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4">
              {!tutorImgFailed && (
                <div className="aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                  <img
                    src="/src/assets/images/smart_ai_tutor_desk_1795765624295.jpg"
                    alt="دفتر علمي ومنهجية حل التمارين مع الذكاء الاصطناعي الفائق في عبد الهادي للتعليم"
                    referrerPolicy="no-referrer"
                    onError={() => setTutorImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* MODE 1: Step-by-step AI Tutor */}
          {mode === 'explain' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askTutor(question, levelId, subjectId);
                }}
                className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="tutor-level"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        المستوى الدراسي
                      </label>
                      <select
                        id="tutor-level"
                        value={levelId}
                        onChange={(e) => setLevelId(e.target.value)}
                        className={inputCls}
                      >
                        {LEVELS.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="tutor-subject"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        المادة
                      </label>
                      <select
                        id="tutor-subject"
                        value={subjectId}
                        onChange={(e) => setSubjectId(e.target.value)}
                        className={inputCls}
                      >
                        {SUBJECTS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="tutor-question"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      سؤالك أو نص التمرين
                    </label>
                    <textarea
                      id="tutor-question"
                      rows={5}
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="مثال: كيف نبرهن بالتراجع أن المتتالية (Un) محدودة من الأعلى بالعدد 3؟"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500 leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      أسئلة شائعة للتجربة السريعة:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_PROMPTS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setLevelId(item.levelId);
                            setSubjectId(item.subjectId);
                            setQuestion(item.question);
                            void askTutor(item.question, item.levelId, item.subjectId);
                          }}
                          disabled={explainLoading}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-800 dark:hover:text-emerald-300 rounded-md transition-colors whitespace-nowrap"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {explainError && (
                  <div className="p-3 text-xs font-medium text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
                    {explainError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={explainLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-colors disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{explainLoading ? 'جاري تحليل السؤال وإعداد الشرح...' : 'اشرح لي خطوة بخطوة'}</span>
                </button>
              </form>

              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between min-h-80">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                      <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>الشرح التربوي والحل المفصل</span>
                    </div>

                    {answer && (
                      <button
                        type="button"
                        onClick={() => void handleCopyAnswer()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 rounded-md transition-colors"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copied ? 'تم النسخ' : 'نسخ الشرح'}</span>
                      </button>
                    )}
                  </div>

                  {explainLoading ? (
                    <div className="space-y-3 py-6 animate-pulse">
                      <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
                      <div className="h-3.5 w-11/12 bg-slate-100 dark:bg-slate-800/70 rounded" />
                      <div className="h-3.5 w-4/5 bg-slate-100 dark:bg-slate-800/70 rounded" />
                    </div>
                  ) : answer ? (
                    <div className="text-sm text-slate-800 dark:text-slate-200 leading-8 whitespace-pre-wrap">
                      {answer}
                    </div>
                  ) : (
                    <div className="py-12 text-center space-y-2">
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        اختر سؤالاً جاهزاً أو اطرح سؤالك الخاص للبدء
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                        يرتب المساعد الذكي الإجابة في ثلاثة أجزاء: الفكرة الأساسية، خطوات الحل المفصلة،
                        ونصيحة لتجنب أخطاء الامتحان.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MODE 2: Full Printable Exam Paper Generator */}
          {mode === 'generate-exam' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={(e) => void handleGenerateExam(e)}
                className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    توليد موضوع فرض أو اختبار
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    يُصمم الموضوع بتمارين متدرجة وسلّم تنقيط وتصحيح نموذجي كامل.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ex-stage"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      الطور
                    </label>
                    <select
                      id="ex-stage"
                      value={exStage}
                      onChange={(e) => handleStageChange(e.target.value)}
                      className={inputCls}
                    >
                      {STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ex-level"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      المستوى
                    </label>
                    <select
                      id="ex-level"
                      value={exLevel}
                      onChange={(e) => setExLevel(e.target.value)}
                      className={inputCls}
                    >
                      {stageLevels.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ex-subject"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    المادة الدراسية
                  </label>
                  <select
                    id="ex-subject"
                    value={exSubject}
                    onChange={(e) => setExSubject(e.target.value)}
                    className={inputCls}
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ex-term"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      الفصل
                    </label>
                    <select
                      id="ex-term"
                      value={exTerm}
                      onChange={(e) => setExTerm(e.target.value)}
                      className={inputCls}
                    >
                      {TERMS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ex-type"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      النوع
                    </label>
                    <select
                      id="ex-type"
                      value={exType}
                      onChange={(e) => setExType(e.target.value)}
                      className={inputCls}
                    >
                      {EXAM_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ex-focus"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    محاور الدروس المطلوبة
                  </label>
                  <input
                    id="ex-focus"
                    type="text"
                    value={exFocus}
                    onChange={(e) => setExFocus(e.target.value)}
                    placeholder="مثال: PGCD، الجذور، ومبرهنة طالس"
                    className={inputCls}
                  />
                </div>

                {examError && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-2.5 rounded-lg">
                    {examError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={examLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-colors disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{examLoading ? 'جاري بناء الموضوع والتصحيح...' : 'توليد الموضوع بالحل النموذجي'}</span>
                </button>
              </form>

              <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 min-h-80 space-y-5">
                {examLoading ? (
                  <div className="space-y-4 py-8 animate-pulse">
                    <div className="h-5 w-1/2 mx-auto bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
                    <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800/70 rounded" />
                    <div className="h-4 w-11/12 bg-slate-100 dark:bg-slate-800/70 rounded" />
                  </div>
                ) : generatedExam ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {getStageLabel(exStage)} · {getLevelLabel(exLevel)} ·{' '}
                          {getSubjectLabel(exSubject)}
                        </p>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
                          {generatedExam.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          المدة: {generatedExam.duration} · {generatedExam.coefficient}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setExamTab('paper')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                              examTab === 'paper'
                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            الموضوع
                          </button>
                          <button
                            type="button"
                            onClick={() => setExamTab('solution')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                              examTab === 'solution'
                                ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            التصحيح النموذجي
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleOpenExamPrint}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>طباعة</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-5">
                      {(examTab === 'solution'
                        ? generatedExam.solutionSections
                        : generatedExam.sections
                      ).map((sec, idx) => (
                        <div
                          key={idx}
                          className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                              {sec.heading}
                            </h4>
                            <span className="text-xs font-mono tabular-nums font-semibold text-emerald-800 dark:text-emerald-400 shrink-0">
                              ({sec.points})
                            </span>
                          </div>
                          <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 leading-7">
                            {sec.lines.map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="py-16 text-center space-y-2">
                    <BookOpen className="w-8 h-8 text-emerald-700 dark:text-emerald-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      صمّم موضوع اختبار مخصص في ثوانٍ بالذكاء الاصطناعي الفائق
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                      اختر الطور والسنة الدراسية والمادة، ثم حدد الدروس ليتم إنشاء موضوع كامل مطابق
                      للمنهاج مع الحل النموذجي وسلّم التنقيط.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODE 3: Interactive Quiz */}
          {mode === 'quiz' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={(e) => void handleGenerateQuiz(e)}
                className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    إنشاء اختبار تفاعلي سريع
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    4 أسئلة اختيار من متعدد مع تصحيح فوري وتعليل الإجابة الصحيحة.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="qz-level"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    المستوى الدراسي
                  </label>
                  <select
                    id="qz-level"
                    value={quizLevel}
                    onChange={(e) => setQuizLevel(e.target.value)}
                    className={inputCls}
                  >
                    {LEVELS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="qz-subject"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    المادة
                  </label>
                  <select
                    id="qz-subject"
                    value={quizSubject}
                    onChange={(e) => setQuizSubject(e.target.value)}
                    className={inputCls}
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="qz-topic"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    عنوان الدرس
                  </label>
                  <input
                    id="qz-topic"
                    type="text"
                    value={quizTopic}
                    onChange={(e) => setQuizTopic(e.target.value)}
                    placeholder="مثال: الثورة التحريرية، الدالة الأسية..."
                    className={inputCls}
                  />
                </div>

                {quizError && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 p-2.5 rounded-lg">
                    {quizError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={quizLoading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-colors disabled:opacity-60"
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>{quizLoading ? 'جاري إعداد الأسئلة...' : 'بدء الاختبار التفاعلي'}</span>
                </button>
              </form>

              <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 min-h-80 space-y-5">
                {quizLoading ? (
                  <div className="space-y-4 py-8 animate-pulse">
                    <div className="h-5 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-16 w-full bg-slate-100 dark:bg-slate-800/70 rounded-xl" />
                    <div className="h-16 w-full bg-slate-100 dark:bg-slate-800/70 rounded-xl" />
                  </div>
                ) : quizData ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {getLevelLabel(quizLevel)} · {getSubjectLabel(quizSubject)}
                        </p>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
                          {quizData.title}
                        </h3>
                      </div>

                      {quizChecked && (
                        <div className="text-sm font-extrabold font-mono tabular-nums text-emerald-800 dark:text-emerald-400">
                          النتيجة: {quizScore} / {quizData.questions.length}
                        </div>
                      )}
                    </div>

                    <div className="space-y-5">
                      {quizData.questions.map((q, qIdx) => {
                        const selected = quizAnswers[qIdx];
                        return (
                          <div
                            key={qIdx}
                            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
                          >
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              <span className="font-mono tabular-nums text-emerald-800 dark:text-emerald-400 ml-1.5">
                                {qIdx + 1}.
                              </span>
                              {q.question}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt, oIdx) => {
                                const isSelected = selected === oIdx;
                                const isCorrect = oIdx === q.correctIndex;
                                let btnStyle =
                                  'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600';

                                if (quizChecked) {
                                  if (isCorrect) {
                                    btnStyle =
                                      'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-600 text-emerald-950 dark:text-emerald-200 font-semibold';
                                  } else if (isSelected && !isCorrect) {
                                    btnStyle =
                                      'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200';
                                  }
                                } else if (isSelected) {
                                  btnStyle =
                                    'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 dark:border-emerald-500 text-emerald-950 dark:text-emerald-200 font-semibold';
                                }

                                return (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    disabled={quizChecked}
                                    onClick={() =>
                                      setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                                    }
                                    className={`px-3.5 py-2.5 text-xs sm:text-sm text-right border rounded-lg transition-colors flex items-center justify-between gap-2 ${btnStyle}`}
                                  >
                                    <span>{opt}</span>
                                    {quizChecked && isCorrect && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                                    )}
                                    {quizChecked && isSelected && !isCorrect && (
                                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {quizChecked && (
                              <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 leading-relaxed">
                                <strong className="text-emerald-800 dark:text-emerald-400">
                                  التعليل:{' '}
                                </strong>
                                {q.explanation}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {!quizChecked && (
                      <button
                        type="button"
                        onClick={() => setQuizChecked(true)}
                        disabled={Object.keys(quizAnswers).length < quizData.questions.length}
                        className="px-6 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-colors disabled:opacity-50"
                      >
                        تصحيح الاختبار وعرض النتيجة
                      </button>
                    )}
                  </>
                ) : (
                  <div className="py-16 text-center space-y-2">
                    <ClipboardList className="w-8 h-8 text-emerald-700 dark:text-emerald-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      قيّم فهمك لأي درس عبر اختبار تفاعلي ذكي
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                      اختر المستوى والمادة واكتب اسم الدرس ليولّد الذكاء الاصطناعي الفائق 4 أسئلة
                      تفاعلية مع التصحيح والتفسير الفوري.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {printModalOpen &&
        generatedExam &&
        createPortal(
          <div
            className="print-modal-root fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="print-modal-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
              <div className="no-print px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExamTab('paper')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      examTab === 'paper'
                        ? 'bg-slate-900 dark:bg-slate-700 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    ورقة الموضوع
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamTab('solution')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      examTab === 'solution'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    التصحيح النموذجي
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة الورقة A4</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintModalOpen(false)}
                    aria-label="إغلاق المعاينة"
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="print-modal-body flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-100/70 dark:bg-slate-950">
                <article className="print-paper-sheet max-w-3xl mx-auto bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-6 sm:p-8 space-y-6">
                  <header className="space-y-3">
                    <div className="text-center space-y-0.5">
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        الجمهورية الجزائرية الديمقراطية الشعبية
                      </p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        وزارة التربية الوطنية
                      </p>
                    </div>

                    <div className="border-2 border-slate-900 dark:border-slate-600 rounded-lg px-4 py-3 text-center space-y-1.5 bg-slate-50/50 dark:bg-slate-800/50">
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {getStageLabel(exStage)} · {getLevelLabel(exLevel)} · {getTermLabel(exTerm)}
                      </p>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
                        {generatedExam.title}
                        {examTab === 'solution' ? ' — التصحيح النموذجي وسلّم التنقيط' : ''}
                      </h2>
                      <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <span>المادة: {getSubjectLabel(exSubject)}</span>
                        <span>·</span>
                        <span>{getExamTypeLabel(exType)}</span>
                        <span>·</span>
                        <span>المدة: {generatedExam.duration}</span>
                        <span>·</span>
                        <span>{generatedExam.coefficient}</span>
                      </div>
                    </div>

                    {examTab === 'paper' && (
                      <div className="border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-800 dark:text-slate-200">
                        <div>اللقب والاسم: .......................</div>
                        <div>القسم: ................</div>
                        <div>الرقم: ..........</div>
                        <div className="font-mono tabular-nums font-bold sm:text-left">
                          العلامة: ..... / {exStage === 'primary' ? 10 : 20}
                        </div>
                      </div>
                    )}
                  </header>

                  <div className="space-y-5">
                    {(examTab === 'solution'
                      ? generatedExam.solutionSections
                      : generatedExam.sections
                    ).map((sec, idx) => (
                      <section
                        key={idx}
                        className="pb-4 border-b border-slate-200 dark:border-slate-800 last:border-b-0 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 underline decoration-slate-300 dark:decoration-slate-600 underline-offset-4">
                            {sec.heading}
                          </h3>
                          <span className="text-xs font-mono tabular-nums font-bold text-slate-800 dark:text-emerald-300 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded shrink-0">
                            {sec.points}
                          </span>
                        </div>
                        <ul className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200 leading-7">
                          {sec.lines.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>

                  <footer className="pt-4 border-t border-slate-300 dark:border-slate-700 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <span>
                      {examTab === 'solution'
                        ? `المجموع الكلي: ${exStage === 'primary' ? 10 : 20} / ${exStage === 'primary' ? 10 : 20}`
                        : 'انتهى الموضوع — بالتوفيق للجميع'}
                    </span>
                    <span className="font-mono tabular-nums">صفحة 1 / 1 · عبد الهادي للتعليم</span>
                  </footer>
                </article>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
