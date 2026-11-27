import { useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { ExamItem } from '../types/exam.ts';
import { getLevelShortLabel, getSubjectLabel, getTermLabel } from '../shared/curriculum.ts';

interface ShareModalProps {
  exam: ExamItem;
  onClose: () => void;
}

export function ShareModal({ exam, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/e/${exam.id}`;
  const shareText = `${exam.title} — ${getLevelShortLabel(exam.levelId)} · ${getSubjectLabel(exam.subjectId)} (${getTermLabel(exam.termId)}) على منصة abdelhadi · عبد الهادي للتعليم`;

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);

  const socialChannels = [
    {
      label: 'واتساب',
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      className:
        'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60',
    },
    {
      label: 'تيليجرام',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      className:
        'bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300 border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60',
    },
    {
      label: 'فيسبوك',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      className:
        'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60',
    },
    {
      label: 'منصة X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      className:
        'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700',
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const input = document.getElementById('share-direct-url') as HTMLInputElement | null;
      if (input) {
        input.select();
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      }
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: exam.title,
        text: shareText,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2 min-w-0">
            <Share2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <h2
              id="share-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100 truncate"
            >
              مشاركة الموضوع
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {getLevelShortLabel(exam.levelId)} · {getSubjectLabel(exam.subjectId)} ·{' '}
              {exam.wilaya}
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {exam.title}
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="share-direct-url"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              الرابط المباشر للموضوع
            </label>
            <div className="flex items-center gap-2">
              <input
                id="share-direct-url"
                type="text"
                readOnly
                dir="ltr"
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:border-emerald-700"
              />
              <button
                type="button"
                onClick={() => void handleCopy()}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  copied
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'تم النسخ' : 'نسخ الرابط'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              المشاركة عبر التطبيقات
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {socialChannels.map((channel) => (
                <a
                  key={channel.label}
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-3 py-2 text-xs font-semibold text-center border rounded-lg transition-colors whitespace-nowrap ${channel.className}`}
                >
                  {channel.label}
                </a>
              ))}
            </div>
          </div>

          {canNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة عبر تطبيقات الجهاز</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
