import { Bell, CheckCheck, Eye, SlidersHorizontal, X } from 'lucide-react';
import { NotificationItem } from '../types/exam.ts';

interface NotificationsModalProps {
  notifications: NotificationItem[];
  unreadCount: number;
  onClose: () => void;
  onOpenPreferences: () => void;
  onMarkAllRead: () => Promise<void>;
  onSelectNotification: (notification: NotificationItem) => void;
}

function formatArabicDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-DZ', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function NotificationsModal({
  notifications,
  unreadCount,
  onClose,
  onOpenPreferences,
  onMarkAllRead,
  onSelectNotification,
}: NotificationsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2 id="notifications-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
              التنبيهات ({unreadCount.toLocaleString('en-US')} غير مقروء)
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التنبيهات"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900">
          <button
            type="button"
            onClick={onOpenPreferences}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>إعدادات المواد والأطوار</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">لا توجد تنبيهات حالياً</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                حدد موادك المفضلة أو الأطوار التعليمية التي تتابعها لتتلقى إشعارات فورية فور نشر
                مواضيع جديدة.
              </p>
              <button
                type="button"
                onClick={onOpenPreferences}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
              >
                اختيار المواد والأطوار
              </button>
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`px-6 py-4 flex items-start justify-between gap-4 transition-colors ${
                  item.isRead
                    ? 'bg-white dark:bg-slate-900'
                    : 'bg-emerald-50/40 dark:bg-emerald-950/30'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-emerald-800 dark:text-emerald-400">{item.title}</span>
                    {!item.isRead && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">جديد</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatArabicDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {item.message}
                  </p>
                </div>

                {item.exam && (
                  <button
                    type="button"
                    onClick={() => onSelectNotification(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>معاينة</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
