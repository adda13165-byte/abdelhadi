import {
  Bookmark,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Pencil,
  Printer,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import { ExamItem } from '../types/exam.ts';
import {
  getExamTypeLabel,
  getLevelShortLabel,
  getSubjectLabel,
  getTermLabel,
} from '../shared/curriculum.ts';

interface ExamCardProps {
  exam: ExamItem;
  onPreview: (exam: ExamItem, initialTab?: 'paper' | 'solution' | 'reviews') => void;
  onPrint: (exam: ExamItem) => void;
  onShare: (exam: ExamItem) => void;
  onToggleSave: (exam: ExamItem) => void;
  onEdit: (exam: ExamItem) => void;
  onDelete: (exam: ExamItem) => void;
  isDeleting?: boolean;
  isSavingBookmark?: boolean;
}

export function ExamCard({
  exam,
  onPreview,
  onPrint,
  onShare,
  onToggleSave,
  onEdit,
  onDelete,
  isDeleting = false,
  isSavingBookmark = false,
}: ExamCardProps) {
  const levelLabel = getLevelShortLabel(exam.levelId);
  const subjectLabel = getSubjectLabel(exam.subjectId);
  const termLabel = getTermLabel(exam.termId);
  const typeLabel = getExamTypeLabel(exam.examType);

  return (
    <article className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-300 dark:hover:border-emerald-700/80 hover:shadow-md dark:hover:shadow-slate-950/60">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="text-slate-800 dark:text-emerald-400 font-semibold">{levelLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{subjectLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{termLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{exam.wilaya}</span>
          </p>

          <button
            type="button"
            onClick={() => onToggleSave(exam)}
            disabled={isSavingBookmark}
            aria-label={exam.isSaved ? 'إزالة من المحفوظات' : 'حفظ في المحفوظات'}
            title={exam.isSaved ? 'محفوظ في قائمتك' : 'حفظ للمراجعة'}
            className={`p-2 rounded-lg transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
              exam.isSaved
                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${exam.isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
          <button
            type="button"
            onClick={() => onPreview(exam, 'paper')}
            className="text-right hover:text-emerald-800 dark:hover:text-emerald-400 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 rounded"
          >
            {exam.title}
          </button>
        </h3>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>{typeLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{exam.academicYear}</span>
          <span aria-hidden="true">·</span>
          <span>{exam.institution}</span>
          <span aria-hidden="true">·</span>
          <span>{exam.teacherName}</span>
          <span aria-hidden="true">·</span>
          {exam.hasSolution ? (
            <button
              type="button"
              onClick={() => onPreview(exam, 'solution')}
              className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold hover:underline whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>مع الحل النموذجي</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>الموضوع فقط</span>
            </span>
          )}
        </div>
      </div>

      <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
              {exam.downloads.toLocaleString('en-US')}
            </span>
            <span>تحميل</span>
          </span>

          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>

          <button
            type="button"
            onClick={() => onPreview(exam, 'reviews')}
            title="عرض التقييمات أو إضافة مراجعة"
            className="inline-flex items-center gap-1 hover:text-amber-600 dark:hover:text-amber-400 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-700 rounded"
          >
            <Star
              className={`w-3.5 h-3.5 shrink-0 ${
                exam.reviewCount > 0
                  ? 'text-amber-500 fill-amber-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
            {exam.reviewCount > 0 ? (
              <>
                <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                  {exam.averageRating.toFixed(1)}
                </span>
                <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
                  ({exam.reviewCount.toLocaleString('en-US')})
                </span>
              </>
            ) : (
              <span>قيّم الموضوع</span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {exam.isOwner && (
            <>
              <button
                type="button"
                onClick={() => onEdit(exam)}
                aria-label="تعديل الموضوع"
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>تعديل</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(exam)}
                disabled={isDeleting}
                aria-label="حذف الموضوع"
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'جاري الحذف' : 'حذف'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onShare(exam)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>مشاركة</span>
          </button>

          <button
            type="button"
            onClick={() => onPreview(exam, 'paper')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>معاينة</span>
          </button>

          <button
            type="button"
            onClick={() => onPrint(exam)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة</span>
          </button>
        </div>
      </div>
    </article>
  );
}
