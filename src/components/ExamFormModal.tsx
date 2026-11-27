import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ExamFormValues, ExamItem } from '../types/exam.ts';
import {
  ACADEMIC_YEARS,
  EXAM_TYPES,
  isSafeResourceUrl,
  LEVELS,
  STAGES,
  SUBJECTS,
  TERMS,
  WILAYAS,
} from '../shared/curriculum.ts';

interface ExamFormModalProps {
  editingExam: ExamItem | null;
  onClose: () => void;
  onSubmit: (values: ExamFormValues) => Promise<void>;
}

export function ExamFormModal({ editingExam, onClose, onSubmit }: ExamFormModalProps) {
  const initialStage = editingExam?.stageId ?? 'secondary';
  const initialLevel =
    editingExam?.levelId ??
    LEVELS.find((l) => l.stageId === initialStage)?.id ??
    '3as';

  const [values, setValues] = useState<ExamFormValues>({
    title: editingExam?.title ?? '',
    stageId: initialStage,
    levelId: initialLevel,
    subjectId: editingExam?.subjectId ?? 'math',
    termId: editingExam?.termId ?? 't1',
    wilaya: editingExam?.wilaya ?? 'الجزائر',
    pdfUrl: editingExam?.pdfUrl ?? '',
    solUrl: editingExam?.solUrl ?? '',
    hasSolution: editingExam?.hasSolution ?? false,
    examType: editingExam?.examType ?? 'test',
    academicYear: editingExam?.academicYear ?? ACADEMIC_YEARS[0],
    teacherName: editingExam?.teacherName ?? '',
    institution: editingExam?.institution ?? '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stageLevels = LEVELS.filter((l) => l.stageId === values.stageId);

  useEffect(() => {
    if (!stageLevels.some((l) => l.id === values.levelId)) {
      setValues((prev) => ({
        ...prev,
        levelId: stageLevels[0]?.id ?? '',
      }));
    }
  }, [values.stageId, values.levelId, stageLevels]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (values.title.trim().length < 5) {
      setError('يرجى إدخال عنوان واضح لا يقل عن 5 أحرف.');
      return;
    }

    const pdfCandidate = values.pdfUrl.trim();
    if (!isSafeResourceUrl(pdfCandidate)) {
      setError('رابط ملف الموضوع (PDF) غير صالح. يجب أن يبدأ بـ https:// أو /paper/.');
      return;
    }

    const solCandidate = values.solUrl.trim();
    if (solCandidate && !isSafeResourceUrl(solCandidate)) {
      setError('رابط الحل النموذجي غير صالح. يجب أن يبدأ بـ https:// أو /paper/.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...values,
        title: values.title.trim(),
        teacherName: values.teacherName.trim() || 'أستاذ المادة',
        institution: values.institution.trim() || 'مؤسسة تربوية وطنية',
        pdfUrl: pdfCandidate,
        solUrl: solCandidate,
        hasSolution: Boolean(solCandidate) || values.hasSolution,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الموضوع.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 dark:focus:border-emerald-500';
  const selectClass =
    'w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500';
  const labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-form-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
          <h2 id="exam-form-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {editingExam ? 'تعديل بيانات الموضوع' : 'إضافة فرض أو اختبار جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-800 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="exam-title" className={labelClass}>
              عنوان الموضوع
            </label>
            <input
              id="exam-title"
              type="text"
              required
              maxLength={255}
              placeholder="مثال: اختبار الفصل الأول في الرياضيات - الدوال الأسية"
              value={values.title}
              onChange={(e) => setValues((prev) => ({ ...prev, title: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="exam-stage" className={labelClass}>
                الطور التعليمي
              </label>
              <select
                id="exam-stage"
                value={values.stageId}
                onChange={(e) => setValues((prev) => ({ ...prev, stageId: e.target.value }))}
                className={selectClass}
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exam-level" className={labelClass}>
                المستوى الدراسي
              </label>
              <select
                id="exam-level"
                value={values.levelId}
                onChange={(e) => setValues((prev) => ({ ...prev, levelId: e.target.value }))}
                className={selectClass}
              >
                {stageLevels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exam-subject" className={labelClass}>
                المادة
              </label>
              <select
                id="exam-subject"
                value={values.subjectId}
                onChange={(e) => setValues((prev) => ({ ...prev, subjectId: e.target.value }))}
                className={selectClass}
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exam-term" className={labelClass}>
                الفصل الدراسي
              </label>
              <select
                id="exam-term"
                value={values.termId}
                onChange={(e) => setValues((prev) => ({ ...prev, termId: e.target.value }))}
                className={selectClass}
              >
                {TERMS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exam-wilaya" className={labelClass}>
                الولاية
              </label>
              <select
                id="exam-wilaya"
                value={values.wilaya}
                onChange={(e) => setValues((prev) => ({ ...prev, wilaya: e.target.value }))}
                className={selectClass}
              >
                {WILAYAS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exam-type" className={labelClass}>
                نوع الموضوع
              </label>
              <select
                id="exam-type"
                value={values.examType}
                onChange={(e) => setValues((prev) => ({ ...prev, examType: e.target.value }))}
                className={selectClass}
              >
                {EXAM_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exam-teacher" className={labelClass}>
                اسم الأستاذ (اختياري)
              </label>
              <input
                id="exam-teacher"
                type="text"
                maxLength={120}
                placeholder="مثال: أ. محمد بن علي"
                value={values.teacherName}
                onChange={(e) => setValues((prev) => ({ ...prev, teacherName: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="exam-institution" className={labelClass}>
                المؤسسة التربوية (اختياري)
              </label>
              <input
                id="exam-institution"
                type="text"
                maxLength={160}
                placeholder="مثال: ثانوية الأمير عبد القادر"
                value={values.institution}
                onChange={(e) => setValues((prev) => ({ ...prev, institution: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="exam-year" className={labelClass}>
                السنة الدراسية
              </label>
              <select
                id="exam-year"
                value={values.academicYear}
                onChange={(e) => setValues((prev) => ({ ...prev, academicYear: e.target.value }))}
                className={selectClass}
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={values.hasSolution || values.solUrl.trim().length > 0}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, hasSolution: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-950 text-emerald-700 dark:text-emerald-500 focus:ring-emerald-600"
                />
                <span>يتضمن الحل النموذجي</span>
              </label>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="exam-pdf-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                رابط ملف الموضوع (PDF)
              </label>
              <button
                type="button"
                onClick={() =>
                  setValues((prev) => ({
                    ...prev,
                    pdfUrl: `/paper/${prev.levelId}-${prev.subjectId}-${prev.termId}`,
                  }))
                }
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                توليد ورقة اختبار تفاعلية
              </button>
            </div>
            <input
              id="exam-pdf-url"
              type="text"
              dir="ltr"
              required
              placeholder="https://example.com/exam.pdf"
              value={values.pdfUrl}
              onChange={(e) => setValues((prev) => ({ ...prev, pdfUrl: e.target.value }))}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="exam-sol-url" className={labelClass}>
              رابط الحل النموذجي (اختياري)
            </label>
            <input
              id="exam-sol-url"
              type="text"
              dir="ltr"
              placeholder="https://example.com/solution.pdf"
              value={values.solUrl}
              onChange={(e) => setValues((prev) => ({ ...prev, solUrl: e.target.value }))}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting ? 'جاري الحفظ...' : editingExam ? 'حفظ التعديلات' : 'نشر الموضوع'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
