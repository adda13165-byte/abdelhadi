import { useMemo, useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import { ExamStats } from '../types/exam.ts';

interface PlatformUpdateItem {
  id: string;
  date: string;
  category: 'الذكاء الاصطناعي الفائق' | 'الملخصات الملونة' | 'بنك المواضيع';
  title: string;
  summary: string;
  targetHref: string;
  actionLabel: string;
}

const CATEGORIES = ['الكل', 'الذكاء الاصطناعي الفائق', 'الملخصات الملونة', 'بنك المواضيع'] as const;

export function UpdatesSection({ stats }: { stats?: ExamStats | null }) {
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('الكل');

  const updates = useMemo<PlatformUpdateItem[]>(() => {
    const totalCount = (stats?.totalExams ?? 2000).toLocaleString('en-US');
    const solCount = (stats?.withSolutions ?? 1700).toLocaleString('en-US');
    const wilayaCount = (stats?.wilayaCount ?? 24).toLocaleString('en-US');

    return [
      {
        id: 'upd-1',
        date: 'نوفمبر 2026',
        category: 'الذكاء الاصطناعي الفائق',
        title: 'إطلاق محرك الذكاء الاصطناعي الفائق: شرح، صانع امتحانات، واختبار تفاعلي',
        summary:
          'توليد فوري لمواضيع فروض واختبارات رسمية بمقاس A4 مع التصحيح النموذجي وسلّم التنقيط، إضافة إلى اختبارات اختيار من متعدد بالتعليل التربوي وإمكانية تخصيص أي موضوع داخل العارض.',
        targetHref: '#ai-assistant',
        actionLabel: 'جرب الذكاء الاصطناعي الفائق',
      },
      {
        id: 'upd-2',
        date: 'نوفمبر 2026',
        category: 'الملخصات الملونة',
        title: 'ملخصات ملونة لجميع الدروس والمواد عبر 12 مستوى دراسياً',
        summary:
          'تغطية شاملة لجميع المواد الدراسية العشر في الابتدائي والمتوسط والثانوي ضمن بطاقات مراجعة رباعية الألوان (التعاريف، القوانين، مثال محلول، والأخطاء الشائعة) مع بحث سريع وتصفية حسب الفصل وطباعة نظيفة.',
        targetHref: '#summaries',
        actionLabel: 'تصفح الملخصات الملونة',
      },
      {
        id: 'upd-3',
        date: 'أكتوبر 2026',
        category: 'بنك المواضيع',
        title: `توثيق ${totalCount} موضوعاً أصلياً منها ${solCount} بالتصحيح النموذجي`,
        summary: `مواضيع أصلية ومطابقة للمنهاج الرسمي لوزارة التربية الوطنية عبر 12 مستوى دراسياً و${wilayaCount} ولاية جزائرية، من الأولى ابتدائي إلى البكالوريا وشهادة التعليم المتوسط.`,
        targetHref: '#catalog',
        actionLabel: 'استعراض بنك المواضيع',
      },
      {
        id: 'upd-4',
        date: 'أكتوبر 2026',
        category: 'بنك المواضيع',
        title: 'البحث المتقدم، الوضع الليلي المريح، والمشاركة المباشرة',
        summary:
          'تصفية دقيقة باسم الأستاذ والمؤسسة التربوية والسنة الدراسية، مع وضع مظلم مريح للدراسة الليلية وإشعارات منبثقة ومشاركة فورية للرابط المباشر لكل موضوع.',
        targetHref: '#catalog',
        actionLabel: 'استخدام البحث المتقدم',
      },
    ];
  }, [stats]);

  const visibleUpdates = useMemo(() => {
    if (activeCategory === 'الكل') return updates;
    return updates.filter((item) => item.category === activeCategory);
  }, [updates, activeCategory]);

  return (
    <section
      id="updates"
      className="no-print bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-14 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
              سجل التطوير والبيانات الحية
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              آخر تحديثات عبد الهادي للتعليم
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              تتبع المستجدات الفعلية في بنك المواضيع، الملخصات الملونة، وأدوات الذكاء الاصطناعي
              الفائق.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-xl w-fit">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === cat
                    ? 'bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleUpdates.map((item) => (
            <article
              key={item.id}
              className="bg-slate-50/70 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 transition-all duration-150 hover:-translate-y-0.5 hover:bg-white dark:hover:bg-slate-900 hover:border-emerald-300 dark:hover:border-emerald-700/80 hover:shadow-sm"
            >
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.date}</span>
                </p>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <a
                  href={item.targetHref}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 dark:text-emerald-400 hover:underline"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowUpLeft className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
