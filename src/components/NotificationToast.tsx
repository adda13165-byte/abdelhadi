import { Bell, Eye, X } from 'lucide-react';
import { NotificationItem } from '../types/exam.ts';

interface NotificationToastProps {
  toasts: NotificationItem[];
  onDismiss: (notificationId: number) => void;
  onOpenExam: (notification: NotificationItem) => void;
}

export function NotificationToast({
  toasts,
  onDismiss,
  onOpenExam,
}: NotificationToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-5 left-5 z-50 flex flex-col gap-3 w-[calc(100vw-2.5rem)] max-w-sm"
      role="status"
      aria-live="polite"
    >
      {toasts.slice(0, 2).map((toast) => (
        <div
          key={toast.id}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-lg flex items-start gap-3 transition-transform duration-150"
        >
          <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 shrink-0">
            <Bell className="w-4 h-4" />
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-400">
                {toast.title}
              </p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="إغلاق التنبيه"
                className="p-1 -mt-1 -ml-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
              {toast.message}
            </p>
            {toast.exam && (
              <button
                type="button"
                onClick={() => onOpenExam(toast)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline pt-0.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>معاينة الموضوع الآن</span>
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
