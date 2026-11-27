import { Bell, Check, Moon, Settings, Sun, Type, X } from 'lucide-react';

interface SiteSettingsModalProps {
  darkMode: boolean;
  onToggleDarkMode: (next: boolean) => void;
  largeReadingText: boolean;
  onToggleLargeReadingText: (next: boolean) => void;
  onClose: () => void;
  onOpenNotificationPreferences?: () => void;
  isSignedIn: boolean;
}

export function SiteSettingsModal({
  darkMode,
  onToggleDarkMode,
  largeReadingText,
  onToggleLargeReadingText,
  onClose,
  onOpenNotificationPreferences,
  isSignedIn,
}: SiteSettingsModalProps) {
  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/55 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-settings-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2
              id="site-settings-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              إعدادات الموقع
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق إعدادات الموقع"
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Dark Mode / Night Study Switcher */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Moon className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>الوضع المظلم (الدراسة الليلية)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  يغيّر ألوان الخلفية والنصوص إلى درجات داكنة مريحة لتسهيل المراجعة الليلية وتقليل
                  إجهاد العين.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                aria-label="تفعيل أو إيقاف الوضع المظلم"
                onClick={() => onToggleDarkMode(!darkMode)}
                className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                  darkMode ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    darkMode ? '-translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => onToggleDarkMode(false)}
                className={`p-3.5 rounded-xl border text-right transition-all space-y-2 ${
                  !darkMode
                    ? 'bg-emerald-50/70 border-emerald-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    <span>الوضع النهاري</span>
                  </span>
                  {!darkMode && <Check className="w-3.5 h-3.5 text-emerald-700" />}
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2 space-y-1">
                  <div className="h-2 w-2/3 rounded bg-slate-800" />
                  <div className="h-1.5 w-full rounded bg-slate-200" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onToggleDarkMode(true)}
                className={`p-3.5 rounded-xl border text-right transition-all space-y-2 ${
                  darkMode
                    ? 'bg-emerald-950/50 border-emerald-500 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                    <Moon className="w-3.5 h-3.5 text-emerald-400" />
                    <span>الوضع المظلم</span>
                  </span>
                  {darkMode && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-950 p-2 space-y-1">
                  <div className="h-2 w-2/3 rounded bg-slate-100" />
                  <div className="h-1.5 w-full rounded bg-slate-700" />
                </div>
              </button>
            </div>
          </div>

          {/* Reading Font Size */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Type className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>حجم خط القراءة والمراجعة</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تكبير الخط لتسهيل قراءة نصوص المواضيع والملخصات الطويلة.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onToggleLargeReadingText(false)}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                  !largeReadingText
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 text-emerald-900 dark:text-emerald-300'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                حجم قياسي مريح
              </button>
              <button
                type="button"
                onClick={() => onToggleLargeReadingText(true)}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                  largeReadingText
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 text-emerald-900 dark:text-emerald-300'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                خط كبير للدراسة الليلية
              </button>
            </div>
          </div>

          {isSignedIn && onOpenNotificationPreferences && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  تنبيهات المواد والأطوار
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  تخصيص الإشعارات المنبثقة عند إضافة مواضيع جديدة.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNotificationPreferences();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap shrink-0"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>تعديل التنبيهات</span>
              </button>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            تُحفظ الإعدادات تلقائياً على جهازك؛ وتبقى أوراق الطباعة A4 بيضاء نظيفة.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors shrink-0"
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
}
