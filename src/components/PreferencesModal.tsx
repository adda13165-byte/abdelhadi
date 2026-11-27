import React, { useState } from 'react';
import { Bell, Check, X } from 'lucide-react';
import { STAGES, SUBJECTS } from '../shared/curriculum.ts';
import { UserPreferences } from '../types/exam.ts';

interface PreferencesModalProps {
  initialPreferences: UserPreferences;
  onClose: () => void;
  onSave: (prefs: UserPreferences) => Promise<void>;
}

export function PreferencesModal({
  initialPreferences,
  onClose,
  onSave,
}: PreferencesModalProps) {
  const [selectedStages, setSelectedStages] = useState<string[]>(
    initialPreferences.preferredStages,
  );
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    initialPreferences.preferredSubjects,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleStage = (id: string) => {
    setSelectedStages((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSubject = (id: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave({
        preferredStages: selectedStages,
        preferredSubjects: selectedSubjects,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ التفضيلات.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preferences-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2 id="preferences-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
              تفضيلات التنبيهات
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            اختر الأطوار التعليمية والمواد الدراسية التي تهمك لتصلك تنبيهات فورية عند نشر أي فرض أو
            اختبار جديد مطابق لاختياراتك.
          </p>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-800 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">الأطوار التعليمية المتابعة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STAGES.map((stage) => {
                const active = selectedStages.includes(stage.id);
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => toggleStage(stage.id)}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-700 dark:border-emerald-500 text-emerald-900 dark:text-emerald-200'
                        : 'bg-white dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span>{stage.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">المواد الدراسية المفضلة</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SUBJECTS.map((subject) => {
                const active = selectedSubjects.includes(subject.id);
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => toggleSubject(subject.id)}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-700 dark:border-emerald-500 text-emerald-900 dark:text-emerald-200'
                        : 'bg-white dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{subject.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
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
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ التفضيلات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
