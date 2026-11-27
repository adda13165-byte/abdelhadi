import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Printer,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ExamItem, ExamReviewItem, ExamReviewsResponse } from '../types/exam.ts';
import { buildPaperContent, ExamSectionContent } from '../data/paperTemplates.ts';
import {
  getLevelLabel,
  getSubjectLabel,
  getTermLabel,
  isSafeResourceUrl,
} from '../shared/curriculum.ts';

interface ExamViewerModalProps {
  exam: ExamItem;
  initialTab?: 'paper' | 'solution' | 'reviews';
  autoPrint?: boolean;
  isSignedIn: boolean;
  onSignIn: () => Promise<boolean>;
  getToken: () => Promise<string | null>;
  onRatingUpdated?: (examId: number, averageRating: number, reviewCount: number) => void;
  onClose: () => void;
  onShare: (exam: ExamItem) => void;
  onDownloadRecorded: (exam: ExamItem) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'ضعيف',
  2: 'مقبول',
  3: 'جيد',
  4: 'جيد جداً',
  5: 'ممتاز',
};

export function ExamViewerModal({
  exam,
  initialTab = 'paper',
  autoPrint = false,
  isSignedIn,
  onSignIn,
  getToken,
  onRatingUpdated,
  onClose,
  onShare,
  onDownloadRecorded,
}: ExamViewerModalProps) {
  const [activeTab, setActiveTab] = useState<'paper' | 'solution' | 'reviews'>(
    initialTab === 'reviews'
      ? 'reviews'
      : initialTab === 'solution' && exam.hasSolution
        ? 'solution'
        : 'paper',
  );
  const [includeSolutionInPrint, setIncludeSolutionInPrint] = useState(false);

  // Ratings & reviews state
  const [reviews, setReviews] = useState<ExamReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState<number>(exam.averageRating ?? 0);
  const [reviewCount, setReviewCount] = useState<number>(exam.reviewCount ?? 0);
  const [userReview, setUserReview] = useState<ExamReviewItem | null>(null);
  const [loadingReviews, setLoadingReviews] = useState<boolean>(false);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [deletingReviewId, setDeletingReviewId] = useState<number | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  // Bespoke AI paper override for exact title matching
  const [customAiPaper, setCustomAiPaper] = useState<{
    duration: string;
    coefficient: string;
    sections: ExamSectionContent[];
    solutionSections: ExamSectionContent[];
  } | null>(null);
  const [generatingPaper, setGeneratingPaper] = useState(false);
  const [paperError, setPaperError] = useState<string | null>(null);

  // In-viewer AI explainer state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('اشرح لي خطوات حل التمرين الأول بالتفصيل.');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const basePaper = buildPaperContent(exam);
  const paper = customAiPaper
    ? {
        ...basePaper,
        duration: customAiPaper.duration || basePaper.duration,
        coefficient: customAiPaper.coefficient || basePaper.coefficient,
        sections: customAiPaper.sections,
        solutionSections: customAiPaper.solutionSections,
      }
    : basePaper;

  const isInternalPaper = exam.pdfUrl.startsWith('/paper/');
  const activeUrl = activeTab === 'solution' && exam.solUrl ? exam.solUrl : exam.pdfUrl;
  const isSafeExternal = !activeUrl.startsWith('/paper/') && isSafeResourceUrl(activeUrl);

  useEffect(() => {
    if (!autoPrint) return;
    const timer = window.setTimeout(() => {
      if (isSafeExternal) {
        window.open(activeUrl, '_blank', 'noopener,noreferrer');
      } else {
        window.print();
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [autoPrint, isSafeExternal, activeUrl]);

  useEffect(() => {
    let active = true;
    setReviewError(null);
    setReviewSuccess(null);
    setReviews([]);
    setUserReview(null);
    setSelectedRating(5);
    setReviewComment('');
    setAverageRating(exam.averageRating ?? 0);
    setReviewCount(exam.reviewCount ?? 0);

    const loadReviews = async () => {
      setLoadingReviews(true);
      try {
        const headers: HeadersInit = {};
        if (isSignedIn) {
          const token = await getToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch(`/api/exams/${exam.id}/reviews`, { headers });
        if (!res.ok) return;
        const data = (await res.json()) as ExamReviewsResponse;
        if (!active) return;
        setReviews(data.reviews);
        setAverageRating(data.averageRating);
        setReviewCount(data.reviewCount);
        setUserReview(data.userReview);
        if (data.userReview) {
          setSelectedRating(data.userReview.rating);
          setReviewComment(data.userReview.comment);
        } else {
          setSelectedRating(5);
          setReviewComment('');
        }
      } catch {
        // Ignore silent fetch errors when offline
      } finally {
        if (active) setLoadingReviews(false);
      }
    };
    void loadReviews();
    return () => {
      active = false;
    };
  }, [exam.id, isSignedIn, getToken]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(null);

    let token = await getToken();
    if (!token) {
      const ok = await onSignIn();
      if (!ok) return;
      token = await getToken();
      if (!token) {
        setReviewError('يرجى تسجيل الدخول لحفظ التقييم.');
        return;
      }
    }

    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/exams/${exam.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: selectedRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر حفظ التقييم.');
      }

      const savedReview = data.review as ExamReviewItem;
      setUserReview(savedReview);
      setAverageRating(data.averageRating);
      setReviewCount(data.reviewCount);
      setReviews((prev) => {
        const withoutMine = prev.filter((item) => item.id !== savedReview.id && !item.isOwner);
        return [savedReview, ...withoutMine];
      });
      setReviewSuccess(userReview ? 'تم تحديث تقييمك ومراجعتك بنجاح.' : 'شكراً لك! تم نشر تقييمك بنجاح.');
      onRatingUpdated?.(exam.id, data.averageRating, data.reviewCount);
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : 'تعذر حفظ التقييم.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    setReviewError(null);
    setReviewSuccess(null);
    const token = await getToken();
    if (!token) {
      setReviewError('يرجى تسجيل الدخول.');
      return;
    }

    setDeletingReviewId(reviewId);
    try {
      const res = await fetch(`/api/exams/${exam.id}/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر حذف المراجعة.');
      }

      setUserReview(null);
      setSelectedRating(5);
      setReviewComment('');
      setAverageRating(data.averageRating);
      setReviewCount(data.reviewCount);
      setReviews((prev) => prev.filter((item) => item.id !== reviewId));
      setReviewSuccess('تم حذف مراجعتك.');
      onRatingUpdated?.(exam.id, data.averageRating, data.reviewCount);
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : 'تعذر حذف المراجعة.');
    } finally {
      setDeletingReviewId(null);
    }
  };

  const handlePrintOrDownload = () => {
    onDownloadRecorded(exam);
    if (isSafeExternal) {
      window.open(activeUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    window.print();
  };

  const handleGenerateExactPaper = async () => {
    setPaperError(null);
    setGeneratingPaper(true);
    try {
      const res = await fetch('/api/ai/generate-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageId: exam.stageId,
          levelId: exam.levelId,
          subjectId: exam.subjectId,
          termId: exam.termId,
          examType: exam.examType,
          topicFocus: exam.title,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر توليد نسخة مخصصة لهذا العنوان.');
      }
      setCustomAiPaper({
        duration: data.paper.duration,
        coefficient: data.paper.coefficient,
        sections: data.paper.sections,
        solutionSections: data.paper.solutionSections,
      });
    } catch (err: unknown) {
      setPaperError(
        err instanceof Error ? err.message : 'تعذر توليد الموضوع بالذكاء الاصطناعي الفائق.',
      );
    } finally {
      setGeneratingPaper(false);
    }
  };

  const handleAskAiOnExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    const trimmed = aiQuestion.trim();
    if (trimmed.length < 4) {
      setAiError('يرجى كتابة السؤال المراد شرحه.');
      return;
    }

    const contextText = paper.sections
      .map((sec) => `${sec.heading} (${sec.points})\n${sec.lines.join('\n')}`)
      .join('\n\n')
      .slice(0, 3200);

    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          levelId: exam.levelId,
          subjectId: exam.subjectId,
          examTitle: exam.title,
          contextText,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر الحصول على شرح الذكاء الاصطناعي.');
      }
      setAiAnswer(data.explanation);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'تعذر الاتصال بالمساعد الذكي.');
    } finally {
      setAiLoading(false);
    }
  };

  const renderSections = (sections: typeof paper.sections, forceDirLtr: boolean) => (
    <div className="space-y-6" dir={forceDirLtr ? 'ltr' : 'rtl'}>
      {sections.map((section, index) => (
        <section
          key={index}
          className="space-y-2.5 pb-5 border-b border-slate-200 dark:border-slate-800 last:border-b-0 last:pb-0"
        >
          <div className="flex items-center justify-between gap-4">
            <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 underline decoration-slate-300 dark:decoration-slate-600 underline-offset-4">
              {section.heading}
            </h4>
            <span className="text-xs font-mono tabular-nums font-bold text-slate-800 dark:text-emerald-300 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded shrink-0">
              {section.points}
            </span>
          </div>
          <ul className="space-y-2 text-sm text-slate-800 dark:text-slate-200 leading-7">
            {section.lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );

  return createPortal(
    <div
      className="print-modal-root fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-viewer-title"
    >
      <div className="print-modal-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        <div className="no-print px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {getLevelLabel(exam.levelId)} · {getSubjectLabel(exam.subjectId)} ·{' '}
              {getTermLabel(exam.termId)} · ولاية {exam.wilaya}
              {customAiPaper ? ' · نسخة مخصصة بالذكاء الفائق' : ''}
            </p>
            <h2
              id="exam-viewer-title"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5"
            >
              {exam.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المعاينة"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="no-print px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/95">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('paper')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'paper'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>نص الموضوع</span>
              </button>

              {(exam.hasSolution || customAiPaper) && (
                <button
                  type="button"
                  onClick={() => setActiveTab('solution')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'solution'
                      ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>التصحيح النموذجي</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'reviews'
                    ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${reviewCount > 0 ? 'fill-amber-400 text-amber-500' : ''}`} />
                <span className="tabular-nums">
                  التقييمات ({reviewCount.toLocaleString('en-US')})
                </span>
              </button>
            </div>

            {isInternalPaper && (exam.hasSolution || customAiPaper) && activeTab === 'paper' && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSolutionInPrint}
                  onChange={(e) => setIncludeSolutionInPrint(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-emerald-700 focus:ring-emerald-600"
                />
                <span>تضمين الحل عند الطباعة</span>
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isInternalPaper && (
              <button
                type="button"
                onClick={() => void handleGenerateExactPaper()}
                disabled={generatingPaper}
                title="توليد تمارين جديدة مطابقة تماماً لعنوان هذا الموضوع عبر الذكاء الاصطناعي الفائق"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingPaper ? 'animate-spin' : ''}`} />
                <span>{generatingPaper ? 'جاري التوليد...' : 'نموذج جديد بالذكاء الفائق'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setAiOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                aiOpen
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>شرح التمرين</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(exam)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>

            {isSafeExternal && (
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onDownloadRecorded(exam)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح الرابط الأصلي</span>
              </a>
            )}

            <button
              type="button"
              onClick={handlePrintOrDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isInternalPaper ? (
                <>
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة / حفظ PDF</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل الملف</span>
                </>
              )}
            </button>
          </div>
        </div>

        {paperError && (
          <div className="no-print px-6 py-2.5 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-800 dark:text-rose-200">
            {paperError}
          </div>
        )}

        {/* AI Assistant Drawer inside Exam Viewer */}
        {aiOpen && (
          <div className="no-print px-6 py-4 bg-emerald-50/60 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-800/70 space-y-3">
            <form onSubmit={(e) => void handleAskAiOnExam(e)} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="اسأل عن أي تمرين أو خطوة حل في هذا الموضوع..."
                className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:border-emerald-700"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{aiLoading ? 'جاري الشرح...' : 'اشرح التمرين'}</span>
              </button>
            </form>

            {aiError && <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{aiError}</p>}

            {aiAnswer && (
              <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 rounded-xl p-4 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-7 whitespace-pre-wrap max-h-56 overflow-y-auto">
                {aiAnswer}
              </div>
            )}
          </div>
        )}

        <div className="print-modal-body flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-100/80 dark:bg-slate-950">
          {activeTab === 'reviews' ? (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Rating Overview Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="text-center min-w-[76px]">
                    <p className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                      {reviewCount > 0 ? averageRating.toFixed(1) : '—'}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      من 5 نجوم
                    </p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1" aria-label={`متوسط التقييم ${averageRating} من 5`}>
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <Star
                          key={starVal}
                          className={`w-4 h-4 ${
                            reviewCount > 0 && starVal <= Math.round(averageRating)
                              ? 'text-amber-500 fill-amber-400'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                      {reviewCount > 0
                        ? `بناءً على ${reviewCount.toLocaleString('en-US')} ${reviewCount === 1 ? 'مراجعة' : 'مراجعات'}`
                        : 'لا توجد تقييمات لهذا الموضوع بعد'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('paper')}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  العودة إلى نص الموضوع
                </button>
              </div>

              {/* Interactive Rating + Short Review Form */}
              <form
                onSubmit={(e) => void handleSubmitReview(e)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {userReview ? 'تعديل تقييمك ومراجعتك' : 'قيّم هذا الموضوع واكتب مراجعة قصيرة'}
                  </h3>
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {RATING_LABELS[hoverRating || selectedRating]} ({hoverRating || selectedRating}/5)
                  </span>
                </div>

                <div className="flex items-center gap-1.5" role="radiogroup" aria-label="اختر التقييم بالنجوم">
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const active = starVal <= (hoverRating || selectedRating);
                    return (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setSelectedRating(starVal)}
                        onMouseEnter={() => setHoverRating(starVal)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`تقييم ${starVal} من 5 نجوم`}
                        className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            active
                              ? 'text-amber-500 fill-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="exam-review-comment"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      مراجعة قصيرة (اختياري — مثال: وضوح الأسئلة، مطابقة المنهاج، جودة التصحيح)
                    </label>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                      {reviewComment.length}/500
                    </span>
                  </div>
                  <textarea
                    id="exam-review-comment"
                    rows={3}
                    maxLength={500}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="شارك زملاءك والأساتذة رأيك المختصر حول هذا الموضوع..."
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-xl focus:outline-none focus:border-emerald-700 resize-none"
                  />
                </div>

                {reviewError && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{reviewError}</p>
                )}
                {reviewSuccess && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {reviewSuccess}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {!isSignedIn ? (
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                    >
                      تسجيل الدخول لحفظ التقييم
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="px-5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
                    >
                      {submittingReview
                        ? 'جاري الحفظ...'
                        : userReview
                          ? 'تحديث التقييم'
                          : 'نشر التقييم والمراجعة'}
                    </button>
                  )}

                  {userReview && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteReview(userReview.id)}
                      disabled={deletingReviewId === userReview.id}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{deletingReviewId === userReview.id ? 'جاري الحذف...' : 'حذف مراجعتي'}</span>
                    </button>
                  )}
                </div>
              </form>

              {/* Reviews Feed */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  آراء التلاميذ والأساتذة ({reviewCount.toLocaleString('en-US')})
                </h4>

                {loadingReviews ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    جاري تحميل المراجعات...
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    كن أول من يقيّم هذا الموضوع ويفيد زملاءه برأيه.
                  </div>
                ) : (
                  reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {rev.authorName}
                          </span>
                          {rev.isOwner && (
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              · مراجعتك
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-0.5" aria-label={`${rev.rating} من 5 نجوم`}>
                            {[1, 2, 3, 4, 5].map((starVal) => (
                              <Star
                                key={starVal}
                                className={`w-3.5 h-3.5 ${
                                  starVal <= rev.rating
                                    ? 'text-amber-500 fill-amber-400'
                                    : 'text-slate-300 dark:text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                            {new Date(rev.updatedAt).toLocaleDateString('ar-DZ')}
                          </span>
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                          {rev.comment}
                        </p>
                      )}
                    </article>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="print-paper-sheet bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-6 sm:p-10 max-w-3xl mx-auto space-y-6">
            {/* Official Algerian Ministry Exam Header */}
            <header className="space-y-4">
              <div className="text-center space-y-0.5">
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {paper.headerMinistry}
                </p>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  وزارة التربية الوطنية
                </p>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 border-y border-slate-300 dark:border-slate-700 py-2.5">
                <div className="space-y-0.5 text-right">
                  <p className="font-semibold">{paper.headerDirectorate}</p>
                  <p>المؤسسة التربوية: {exam.institution}</p>
                </div>
                <div className="space-y-0.5 text-left">
                  <p className="font-mono tabular-nums font-semibold">
                    السنة الدراسية: {exam.academicYear}
                  </p>
                  <p>إعداد الأستاذ(ة): {exam.teacherName}</p>
                </div>
              </div>

              <div className="border-2 border-slate-900 dark:border-slate-600 rounded-lg px-4 py-3 text-center space-y-1.5 bg-slate-50/50 dark:bg-slate-800/50">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {activeTab === 'solution'
                    ? `التصحيح النموذجي وسلّم التنقيط — ${exam.title}`
                    : exam.title}
                </h3>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>{paper.coefficient}</span>
                  {paper.streamLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{paper.streamLabel}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>المدة: {paper.duration}</span>
                </div>
              </div>

              {isInternalPaper && activeTab === 'paper' && (
                <div className="border border-slate-300 dark:border-slate-700 rounded-lg px-4 py-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-800 dark:text-slate-200">
                  <div>اللقب والاسم: .......................</div>
                  <div>القسم: ................</div>
                  <div>رقم التسجيل: ..........</div>
                  <div className="font-mono tabular-nums font-bold sm:text-left">
                    العلامة: ..... / {paper.totalScale}
                  </div>
                </div>
              )}

              {isInternalPaper && activeTab === 'paper' && (
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 text-center">
                  ملاحظة: يُطلب تنظيم ورقة الإجابة والالتزام بخط واضح مع كتابة جميع خطوات الحل.
                </p>
              )}
            </header>

            {isSafeExternal ? (
              <div className="py-10 text-center space-y-4">
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-lg mx-auto">
                  هذا الموضوع مرتبط بملف خارجي موثق. يمكنك فتحه مباشرة أو تحميله عبر الرابط الآمن أدناه.
                </p>
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onDownloadRecorded(exam)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>فتح ملف {activeTab === 'solution' ? 'التصحيح النموذجي' : 'الموضوع'}</span>
                </a>
              </div>
            ) : (
              <>
                {renderSections(
                  activeTab === 'solution' ? paper.solutionSections : paper.sections,
                  paper.isLtrSubject,
                )}

                <footer className="pt-4 border-t border-slate-300 dark:border-slate-700 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>
                    {activeTab === 'solution'
                      ? `المجموع الكلي: ${paper.totalScale} / ${paper.totalScale}`
                      : 'انتهى الموضوع — بالتوفيق للجميع'}
                  </span>
                  <span className="font-mono tabular-nums">صفحة 1 / 1 · عبد الهادي للتعليم — موضوع أصلي</span>
                </footer>

                {includeSolutionInPrint &&
                  (exam.hasSolution || customAiPaper) &&
                  activeTab === 'paper' &&
                  paper.solutionSections.length > 0 && (
                    <div className="hidden print:block print-page-break pt-6 space-y-6">
                      <header className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
                        <p className="text-xs font-bold text-slate-800">
                          {paper.headerMinistry} · وزارة التربية الوطنية
                        </p>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          التصحيح النموذجي وسلّم التنقيط: {exam.title}
                        </h3>
                      </header>
                      {renderSections(paper.solutionSections, paper.isLtrSubject)}
                      <footer className="pt-4 border-t border-slate-300 flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>المجموع الكلي: {paper.totalScale} / {paper.totalScale}</span>
                        <span className="font-mono tabular-nums">صفحة 2 / 2 · عبد الهادي للتعليم — التصحيح الأصلي</span>
                      </footer>
                    </div>
                  )}
              </>
            )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
