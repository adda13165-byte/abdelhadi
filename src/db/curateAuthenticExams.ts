import 'dotenv/config';
import { asc, isNull } from 'drizzle-orm';
import { createPool, db } from './index.ts';
import { exams } from './schema.ts';
import { ACADEMIC_YEARS, LEVELS, SUBJECTS, WILAYAS } from '../shared/curriculum.ts';

interface UnitTopic {
  termId: 't1' | 't2' | 't3' | 'national';
  topic: string;
  stream?: string;
}

const TEACHERS = [
  'الأستاذ محمد بن علي',
  'الأستاذة سارة بوعلام',
  'الأستاذ كريم منصوري',
  'الأستاذة نوال قاسمي',
  'الأستاذ يوسف حماني',
  'الأستاذة أمينة زروقي',
  'الأستاذ رشيد بلقاسم',
  'الأستاذة ليلى مزياني',
  'الأستاذ عبد القادر طالبي',
  'الأستاذة سميرة حداد',
  'الأستاذ عادل بوزيد',
  'الأستاذة فاطمة شريف',
  'الأستاذ حمزة بودراع',
  'الأستاذة سلمى مرابط',
  'الأستاذ إلياس خالدي',
  'الأستاذة مريم بن عيسى',
];

const SCHOOL_NAMES_BY_STAGE: Record<'primary' | 'middle' | 'secondary', string[]> = {
  primary: [
    'ابتدائية الشهيد ديدوش مراد',
    'ابتدائية العربي بن مهيدي',
    'ابتدائية حسيبة بن بوعلي',
    'ابتدائية مفدي زكريا',
    'ابتدائية الأمير عبد القادر',
    'ابتدائية الإخوة بوعكاز',
    'ابتدائية الشيخ الإبراهيمي',
    'ابتدائية زبيدة ولد قابلية',
  ],
  middle: [
    'متوسطة الشيخ عبد الحميد بن باديس',
    'متوسطة العربي بن مهيدي',
    'متوسطة أحمد زبانة',
    'متوسطة محمد بوضياف',
    'متوسطة الأمير عبد القادر',
    'متوسطة ديدوش مراد',
    'متوسطة الشهيد زيغود يوسف',
    'متوسطة العقيد عميروش',
  ],
  secondary: [
    'ثانوية حسيبة بن بوعلي',
    'ثانوية عبان رمضان',
    'ثانوية عقبة بن نافع',
    'ثانوية محمد بوضياف',
    'ثانوية العقيد لطفي',
    'ثانوية عمر راسم',
    'ثانوية ابن خلدون',
    'ثانوية الشيخ بوعمامة',
  ],
};

// Authentic curriculum units per subject and level
const SUBJECT_LEVEL_TOPICS: Record<string, Record<string, UnitTopic[]>> = {
  math: {
    '1ap': [
      { termId: 't1', topic: 'الأعداد من 0 إلى 19 ومقارنة الكميات' },
      { termId: 't2', topic: 'الأعداد إلى 69 والجمع دون احتفاظ' },
      { termId: 't3', topic: 'الأعداد إلى 99 والطرح وتعيين المسالك' },
    ],
    '2ap': [
      { termId: 't1', topic: 'الأعداد إلى 199 والتفكيك إلى مئات وعشرات ووحدات' },
      { termId: 't2', topic: 'الجمع بالاحتفاظ والطرح العمودي وقياس الأطوال' },
      { termId: 't3', topic: 'الأعداد إلى 999 وجداول الضرب البسيطة والزوايا' },
    ],
    '3ap': [
      { termId: 't1', topic: 'الأعداد إلى 9999 ومقارنة السعات والكتل' },
      { termId: 't2', topic: 'الضرب في عدد من رقم واحد والأشكال الهندسية المستوية' },
      { termId: 't3', topic: 'القسمة المتساوية والمحيط وقراءة الساعة' },
    ],
    '4ap': [
      { termId: 't1', topic: 'الأعداد الكبيرة والعمليات الأربع وتحويل الأطوال' },
      { termId: 't2', topic: 'الكسور البسيطة والعشرية والتناظر والمثلثات' },
      { termId: 't3', topic: 'التناسبية وحساب المساحات وحل المشكلات' },
    ],
    '5ap': [
      { termId: 't1', topic: 'الكسور العشرية والأعداد العشرية والجمع والطرح' },
      { termId: 't2', topic: 'التناسبية والنسب المئوية ومحيط ومساحة المضلعات' },
      { termId: 't3', topic: 'المجسمات والحجوم وحل الوضعيات الإدماجية المركبة' },
      { termId: 'national', topic: 'امتحان نهاية مرحلة التعليم الابتدائي في الكسور والتناسبية والهندسة' },
    ],
    '1am': [
      { termId: 't1', topic: 'الأعداد الطبيعية والعشرية والكتابات الكسرية' },
      { termId: 't2', topic: 'المستقيمات المتوازية والمتعامدة والزوايا والتناظر المحوري' },
      { termId: 't3', topic: 'الأعداد النسبية والحساب الحرفي وتنظيم المعطيات' },
    ],
    '2am': [
      { termId: 't1', topic: 'سلاسل العمليات والكسور والأعداد النسبية' },
      { termId: 't2', topic: 'المثلثات والدائرة المحيطة والزوايا المتبادلة والتناظر المركزي' },
      { termId: 't3', topic: 'المعادلات من الدرجة الأولى والتناسبية والموشور القائم' },
    ],
    '3am': [
      { termId: 't1', topic: 'الأعداد الناطقة والقوى ذات أسس صحيحة نسبية' },
      { termId: 't2', topic: 'مبرهنة فيثاغورس وجيب تمام زاوية حادة والعمليات على الحروف' },
      { termId: 't3', topic: 'المتباينات والمعادلات والمجسمات (الهرم ومخروط الدوران)' },
    ],
    '4am': [
      { termId: 't1', topic: 'القاسم المشترك الأكبر PGCD والجذور التربيعية ومبرهنة طالس' },
      { termId: 't2', topic: 'الحساب الحرفي والمتطابقات الشهيرة والمعادلات والمتراجحات' },
      { termId: 't3', topic: 'الأشعة والمعالم والدوال الخطية والتآلفية والدوران' },
      { termId: 'national', topic: 'موضوع شهادة التعليم المتوسط (BEM) في الجذور وطالس والدوال التآلفية' },
    ],
    '1as': [
      { termId: 't1', topic: 'الأعداد والحساب والمجالات والقيمة المطلقة والحصر', stream: 'جذع مشترك علوم وتكنولوجيا' },
      { termId: 't2', topic: 'عموميات على الدوال المرجعية والدوال المثلثية', stream: 'جذع مشترك علوم وتكنولوجيا' },
      { termId: 't3', topic: 'الحساب الشعاعي ومعادلة مستقيم والهندسة المستوية', stream: 'جذع مشترك علوم وتكنولوجيا' },
    ],
    '2as': [
      { termId: 't1', topic: 'الاشتقاقية وتطبيقاتها وكثيرات الحدود', stream: 'شعبة علوم تجريبية / رياضيات' },
      { termId: 't2', topic: 'المرجح في المستوي والزوايا الموجهة والتحاكي', stream: 'شعبة علوم تجريبية / رياضيات' },
      { termId: 't3', topic: 'المتتاليات العددية والاحتمالات والهندسة في الفضاء', stream: 'شعبة علوم تجريبية / رياضيات' },
    ],
    '3as': [
      { termId: 't1', topic: 'النهايات والاستمرارية والدوال الأسية واللوغاريتمية', stream: 'شعبة علوم تجريبية' },
      { termId: 't2', topic: 'المتتاليات العددية والحساب التكاملي والأعداد المركبة', stream: 'شعبة رياضيات وتقني رياضي' },
      { termId: 't3', topic: 'الاحتمالات الشرطية والهندسة الفضائية والقسمة الإقليدية', stream: 'شعبة علوم تجريبية / تسيير' },
      { termId: 'national', topic: 'موضوع بكالوريا الجزائر الرسمي في الدوال الأسية والمتتاليات والاحتمالات', stream: 'شعبة علوم تجريبية' },
    ],
  },
  physics: {
    '1ap': [
      { termId: 't1', topic: 'التنفس والحركة والأدوات الكهربائية البسيطة' },
      { termId: 't2', topic: 'حالات المادة الصلبة والسائلة والغازية وتغيراتها' },
      { termId: 't3', topic: 'المصباح اليدوي وأجسام تطفو وأجسام تغوص' },
    ],
    '2ap': [
      { termId: 't1', topic: 'الهواء والضوء والظل في المحيط القريب' },
      { termId: 't2', topic: 'انصهار الجليد وتجمد الماء ودورة الماء البسيطة' },
      { termId: 't3', topic: 'الأجسام المغناطيسية والأدوات الميكانيكية اليومية' },
    ],
    '3ap': [
      { termId: 't1', topic: 'الكتل والموازين والدارة الكهربائية البسيطة' },
      { termId: 't2', topic: 'الماء النقي والماء المالح والمخاليط المتجانسة' },
      { termId: 't3', topic: 'انتشار الضوء وتبدد الزمن والروزنامة' },
    ],
    '4ap': [
      { termId: 't1', topic: 'تحولات الماء بالتسخين والتبريد ودورة الماء في الطبيعة' },
      { termId: 't2', topic: 'إنارة مصباحين بالبطارية والنواقل والعوازل الكهربائية' },
      { termId: 't3', topic: 'دوران الأرض حول نفسها وحول الشمس وفصول السنة' },
    ],
    '5ap': [
      { termId: 't1', topic: 'الاحتراقات في الهواء ومخاطر الغازات والتهوية' },
      { termId: 't2', topic: 'الدارة الكهربائية المنزلية وقواعد الأمن الكهربائي' },
      { termId: 't3', topic: 'توازن الرافعة والبكرة وتحويلات الطاقة البسيطة' },
      { termId: 'national', topic: 'التقويم الشامل في التربية العلمية والتكنولوجية — الأمن الكهربائي والماء' },
    ],
    '1am': [
      { termId: 't1', topic: 'الدارة الكهربائية البسيطة وربط المصابيح على التسلسل والتفرع' },
      { termId: 't2', topic: 'القياسات الفيزيائية (الأطوال، الحجوم، الكتلة الحجمية، درجة الحرارة)' },
      { termId: 't3', topic: 'الضوء الهندسي، الظل والظليل، والكسوف والخسوف' },
    ],
    '2am': [
      { termId: 't1', topic: 'التحول الفيزيائي والتحول الكيميائي وانحفاظ الكتلة' },
      { termId: 't2', topic: 'حركة نقطة مادية، المسار والسرعة ونقل الحركة' },
      { termId: 't3', topic: 'الحقل المغناطيسي المتولد عن تيار كهربائي والمغناطيس' },
    ],
    '3am': [
      { termId: 't1', topic: 'التفاعل الكيميائي، نموذج الجزيء وموازنة المعادلة الكيميائية' },
      { termId: 't2', topic: 'السلسلة الوظيفية والطاقوية والاستطاعة الكهربائية' },
      { termId: 't3', topic: 'الألوان والأضواء وتركيب وطرح الألوان' },
    ],
    '4am': [
      { termId: 't1', topic: 'التكهرب والشحنة الكهربائية والتيار المتناوب والأمن الكهربائي' },
      { termId: 't2', topic: 'الشاردة والمحلول الشاردي وتفاعلات المعادن مع الأحماض والأملاح' },
      { termId: 't3', topic: 'الميكانيك: المقاربة الأولية للقوة وتوازن جسم صلب خاضع لقوتين أو ثلاث' },
      { termId: 'national', topic: 'موضوع شهادة التعليم المتوسط (BEM) في الشوارد والميكانيك والأمن الكهربائي' },
    ],
    '1as': [
      { termId: 't1', topic: 'بنية وهندسة أفراد بعض الأنواع الكيميائية والكميات المولية', stream: 'جذع مشترك علوم' },
      { termId: 't2', topic: 'القوة والحركات المستقيمة والمنحنية ومبدأ القصور', stream: 'جذع مشترك علوم' },
      { termId: 't3', topic: 'انكسار الضوء وتماسك المادة والكتل المولية الغازية', stream: 'جذع مشترك علوم' },
    ],
    '2as': [
      { termId: 't1', topic: 'الطاقة الحركية والكامنة ومبدأ انحفاظ الطاقة', stream: 'شعبة علوم تجريبية / تقني رياضي' },
      { termId: 't2', topic: 'تعيين كمية المادة عن طريق الناقلية ومعايرة الأكسدة والإرجاع', stream: 'شعبة علوم تجريبية / تقني رياضي' },
      { termId: 't3', topic: 'المجالات المغناطيسية والأمواج والمكثفات الابتدائية', stream: 'شعبة علوم تجريبية / رياضيات' },
    ],
    '3as': [
      { termId: 't1', topic: 'المتابعة الزمنية لتحول كيميائي والتحولات النووية', stream: 'شعبة علوم تجريبية' },
      { termId: 't2', topic: 'الظواهر الكهربائية (RC و RL) والأحماض والأسس pH', stream: 'شعبة تقني رياضي ورياضيات' },
      { termId: 't3', topic: 'تطور جملة ميكانيكية (الأقمار، السقوط الشاقولي، القذيفة) والأسترة', stream: 'شعبة علوم تجريبية' },
      { termId: 'national', topic: 'موضوع بكالوريا الجزائر الرسمي في المتابعة الزمنية وRC والميكانيك', stream: 'شعبة علوم تجريبية' },
    ],
  },
  science: {
    '1ap': [
      { termId: 't1', topic: 'الحواس الخمس وأهميتها في اكتشاف المحيط' },
      { termId: 't2', topic: 'النظافة الجسدية والغذاء الصحي المتوازن' },
      { termId: 't3', topic: 'عالم الحيوانات الأليفة والنباتات في حديقتنا' },
    ],
    '2ap': [
      { termId: 't1', topic: 'إنتاش البذور وشروط نمو النبات الأخضر' },
      { termId: 't2', topic: 'تنفس الإنسان ونبضات القلب عند المجهود' },
      { termId: 't3', topic: 'حماية البيئة والمحافظة على الماء والغابة' },
    ],
    '3ap': [
      { termId: 't1', topic: 'المجموعات الغذائية وتنوع أنماط التنقل عند الحيوانات' },
      { termId: 't2', topic: 'التكاثر بالبذور والفسائل والمحافظة على النبات' },
      { termId: 't3', topic: 'دورة حياة بعض الحيوانات والتوازن البيئي' },
    ],
    '4ap': [
      { termId: 't1', topic: 'الجهاز الهضمي والتنفس ودوران الدم عند الإنسان' },
      { termId: 't2', topic: 'حاجيات النبات الأخضر للأملاح المعدنية والضوء' },
      { termId: 't3', topic: 'أنواع التربة ومصادر التلوث وطرق مكافحته' },
    ],
    '5ap': [
      { termId: 't1', topic: 'التغذية المتوازنة ونشاط العضلات والتنفس عند الجهد' },
      { termId: 't2', topic: 'التكاثر النباتي والإلقاح وحماية التنوع البيولوجي' },
      { termId: 't3', topic: 'استغلال الطاقة النظيفة والمحافظة على الغابات' },
      { termId: 'national', topic: 'التقويم الشامل في العلوم الطبيعية — التغذية والوسط البيئي' },
    ],
    '1am': [
      { termId: 't1', topic: 'التغذية المتوازنة عند الإنسان ومبادئ التغذية عند النبات الأخضر' },
      { termId: 't2', topic: 'التنفس والتخمر عند الكائنات الحية والإطراح عند الإنسان' },
      { termId: 't3', topic: 'الخلية كوحدة بناء الكائن الحي والتكاثر الجنسي' },
    ],
    '2am': [
      { termId: 't1', topic: 'الوسط الحي والعلاقات الغذائية والسلاسل والشبكات' },
      { termId: 't2', topic: 'تكيف الكائنات الحية مع أوساطها وإعمار الأوساط' },
      { termId: 't3', topic: 'المستحاثات وتنوع الأوساط الجيولوجية' },
    ],
    '3am': [
      { termId: 't1', topic: 'الزلازل والبراكين وتكتونية الصفائح في حوض المتوسط' },
      { termId: 't2', topic: 'تشكل الصخور والمناظر الطبيعية والموارد الجوفية في الجزائر' },
      { termId: 't3', topic: 'التربة ثروة طبيعية هشة وحمايتها من التصحر والانجراف' },
    ],
    '4am': [
      { termId: 't1', topic: 'التغذية عند الإنسان: الهضم وامتصاص المغذيات واستعمالها' },
      { termId: 't2', topic: 'الاتصال العصبي والاستجابة المناعية النوعية واللانوعية' },
      { termId: 't3', topic: 'انتقال الصفات الوراثية والأمراض الوراثية والانقسام المنصف' },
      { termId: 'national', topic: 'موضوع شهادة التعليم المتوسط (BEM) في الهضم والمناعة والاتصال العصبي' },
    ],
    '1as': [
      { termId: 't1', topic: 'استعمال المادة وتحويل الطاقة (التنفس والتخمر والانقسام الخيطي)', stream: 'جذع مشترك علوم' },
      { termId: 't2', topic: 'التركيب الضوئي وتدفق المادة والطاقة في النظام البيئي', stream: 'جذع مشترك علوم' },
      { termId: 't3', topic: 'التحكم العصبي والهرموني في وتيرة القلب والتنفس', stream: 'جذع مشترك علوم' },
    ],
    '2as': [
      { termId: 't1', topic: 'التنظيم العصبي والهرموني (التحلون) وبنية الـ ADN', stream: 'شعبة علوم تجريبية' },
      { termId: 't2', topic: 'الانقسام المنصف والتنوع البيولوجي للأنماط الظاهرية', stream: 'شعبة علوم تجريبية' },
      { termId: 't3', topic: 'الجغرافيا الحيوية والبنية التكتونية لحوض البحر المتوسط', stream: 'شعبة علوم تجريبية' },
    ],
    '3as': [
      { termId: 't1', topic: 'آليات تركيب البروتين (النسخ والترجمة) والعلاقة بين البنية والوظيفة', stream: 'شعبة علوم تجريبية' },
      { termId: 't2', topic: 'النشاط الإنزيمي للبروتينات ودور البروتينات في الدفاع عن الذات (المناعة)', stream: 'شعبة علوم تجريبية' },
      { termId: 't3', topic: 'الاتصال العصبي (النقل المشبكي) والتحولات الطاقوية (التركيب الضوئي والتنفس)', stream: 'شعبة علوم تجريبية' },
      { termId: 'national', topic: 'موضوع بكالوريا الجزائر الرسمي في تركيب البروتين والمناعة والمشبك', stream: 'شعبة علوم تجريبية' },
    ],
  },
  arabic: {
    '1ap': [
      { termId: 't1', topic: 'الحروف الهجائية مع الحركات القصيرة والمدود' },
      { termId: 't2', topic: 'تركيب الكلمات بالتنوين والشدة وتكوين جملة اسمية' },
      { termId: 't3', topic: 'فهم المقروء البسيط وكتابة جملة وصفية قصيرة' },
    ],
    '2ap': [
      { termId: 't1', topic: 'التاء المربوطة والمفتوحة واللام الشمسية والقمرية' },
      { termId: 't2', topic: 'الجملة الفعلية وأسماء الإشارة والضمائر المنفصلة' },
      { termId: 't3', topic: 'القراءة السليمة وبناء فقرة عن التعاون والطبيعة' },
    ],
    '3ap': [
      { termId: 't1', topic: 'أقسام الكلمة والفاعل والمفعول به وعلامات الترقيم' },
      { termId: 't2', topic: 'جمع المذكر والمؤنث السالم وجمع التكسير وهمزة الوصل والقطع' },
      { termId: 't3', topic: 'الأسلوب الإنشائي والتعبير الكتابي عن التراث الوطني' },
    ],
    '4ap': [
      { termId: 't1', topic: 'الفعل الماضي والمضارع والأمر والمضاف إليه' },
      { termId: 't2', topic: 'كان وأخواتها وإن وأخواتها والهمزة المتوسطة' },
      { termId: 't3', topic: 'الفعل الصحيح والمعتل وتلخيص نص سردي' },
    ],
    '5ap': [
      { termId: 't1', topic: 'جمع التكسير وإعراب الأفعال الخمسة والنعت والحال' },
      { termId: 't2', topic: 'نصب وجزم الفعل المضارع والهمزة المتطرفة والألف اللينة' },
      { termId: 't3', topic: 'المبني للمجهول والمجرد والمزيد والوضعية الإدماجية الحجاجية' },
      { termId: 'national', topic: 'موضوع امتحان نهاية مرحلة التعليم الابتدائي في اللغة العربية' },
    ],
    '1am': [
      { termId: 't1', topic: 'النعت الحقيقي والسببي والضمير المستتر والمتصل' },
      { termId: 't2', topic: 'المفعول المطلق ونائب الفاعل والتشبيه وأركانه' },
      { termId: 't3', topic: 'الأسماء الموصولة والجموع والنص الوصفي والسردي' },
    ],
    '2am': [
      { termId: 't1', topic: 'الاسم المنقوص والمقصور والممدود وحروف العطف' },
      { termId: 't2', topic: 'الفعل المعتل (المثال، الأجوف، الناقص) والجناس والطباق' },
      { termId: 't3', topic: 'الحروف المشبهة بالفعل والنصوص الحوارية والتوجيهية' },
    ],
    '3am': [
      { termId: 't1', topic: 'بناء الفعل الماضي والمضارع والأمر واسم الفاعل والمفعول' },
      { termId: 't2', topic: 'أفعال الشروع والمقاربة والرجاء والاستعارة المكنية والتصريحية' },
      { termId: 't3', topic: 'الممنوع من الصرف والشرط وجزمه والنمط التفسيري والحجاجي' },
    ],
    '4am': [
      { termId: 't1', topic: 'عطف النسق والبدل وعطف البيان والعدد وأحواله' },
      { termId: 't2', topic: 'الجملة الواقعة مفعولاً به ونعتاً وحالاً ومضافاً إليه' },
      { termId: 't3', topic: 'المحسنات البديعية والصور البيانية والنمط الحجاجي التفسيري' },
      { termId: 'national', topic: 'موضوع شهادة التعليم المتوسط (BEM) في اللغة العربية وآدابها' },
    ],
    '1as': [
      { termId: 't1', topic: 'الأدب الجاهلي (المديح والفخر والحماسة) وبناء الأفعال', stream: 'جذع مشترك آداب وعلوم' },
      { termId: 't2', topic: 'أدب صدر الإسلام والخطابة والكتابة الفنية', stream: 'جذع مشترك آداب وعلوم' },
      { termId: 't3', topic: 'النقائض في العصر الأموي وإعراب الجمل البسيطة', stream: 'جذع مشترك آداب وعلوم' },
    ],
    '2as': [
      { termId: 't1', topic: 'النزعة العقلية والفلسفية في الشعر العباسي وفن الترسّل', stream: 'شعبة آداب وفلسفة' },
      { termId: 't2', topic: 'الحكمة والوصف عند أبي تمام والمتنبي وأساليب التوكيد والشرط', stream: 'جميع الشعب' },
      { termId: 't3', topic: 'الموشحات الأندلسية وشعر الطبيعة وإعراب أدوات الشرط', stream: 'شعبة آداب ولغات' },
    ],
    '3as': [
      { termId: 't1', topic: 'شعر المديح النبوي والزهد وعصر الضعف والنثر العلمي المتأدب', stream: 'جميع الشعب' },
      { termId: 't2', topic: 'أدب المهجر (النزعة الإنسانية) والشعر السياسي التحرري والالتزام', stream: 'شعبة آداب وفلسفة ولغات' },
      { termId: 't3', topic: 'فن المقال في الأدب الحديث والقصة والمسرحية وإعراب الجمل ولو ولولا', stream: 'جميع الشعب' },
      { termId: 'national', topic: 'موضوع بكالوريا الجزائر الرسمي في اللغة العربية وآدابها — الثورة والالتزام', stream: 'شعبة آداب وفلسفة' },
    ],
  },
  french: {
    '1ap': [
      { termId: 't1', topic: 'Découverte des lettres et salutations en classe' },
      { termId: 't2', topic: 'Les voyelles, les syllabes simples et les couleurs' },
      { termId: 't3', topic: 'Lecture de mots usuels et l’alphabet français' },
    ],
    '2ap': [
      { termId: 't1', topic: 'Les sons complexes (ou, on, ch) et la famille' },
      { termId: 't2', topic: 'Les animaux familiers et la phrase simple' },
      { termId: 't3', topic: 'Les jours de la semaine et les fournitures scolaires' },
    ],
    '3ap': [
      { termId: 't1', topic: 'Ma classe, les présentations et le groupe nominal' },
      { termId: 't2', topic: 'Les sons complexes, le féminin/masculin et les fruits' },
      { termId: 't3', topic: 'Mon environnement, les saisons et les verbes être/avoir' },
    ],
    '4ap': [
      { termId: 't1', topic: 'Mon quartier, mon école et l’adjectif qualificatif' },
      { termId: 't2', topic: 'Les fêtes familiales, le présent du 1er groupe et le pluriel' },
      { termId: 't3', topic: 'La protection de l’environnement et le futur simple' },
    ],
    '5ap': [
      { termId: 't1', topic: 'Les animaux du désert (le fennec) et les compléments' },
      { termId: 't2', topic: 'Les métiers, le passé composé et l’impératif présent' },
      { termId: 't3', topic: 'Les catastrophes naturelles et les gestes éco-citoyens' },
      { termId: 'national', topic: 'Examen de fin de cycle primaire — Compréhension et production écrite' },
    ],
    '1am': [
      { termId: 't1', topic: 'Le texte explicatif : l’hygiène corporelle et l’alimentation saine' },
      { termId: 't2', topic: 'Les progrès de la science et les énergies renouvelables' },
      { termId: 't3', topic: 'La protection de la nature et le texte prescriptif' },
    ],
    '2am': [
      { termId: 't1', topic: 'Le conte merveilleux et la formule d’ouverture' },
      { termId: 't2', topic: 'La fable (La Fontaine) et la morale de l’histoire' },
      { termId: 't3', topic: 'La légende du patrimoine algérien et le passé simple' },
    ],
    '3am': [
      { termId: 't1', topic: 'Le fait divers, la brève de presse et la voix passive' },
      { termId: 't2', topic: 'Le récit historique et la commémoration du 1er Novembre' },
      { termId: 't3', topic: 'La biographie d’une figure nationale et la description d’un lieu' },
    ],
    '4am': [
      { termId: 't1', topic: 'Le texte argumentatif : thèse, arguments et connecteurs logiques' },
      { termId: 't2', topic: 'Le plaidoyer pour le tourisme en Algérie et l’expression de la cause' },
      { termId: 't3', topic: 'La solidarité, la citoyenneté et la proposition subordonnée' },
      { termId: 'national', topic: 'Sujet officiel du BEM — Le texte argumentatif et la citoyenneté' },
    ],
    '1as': [
      { termId: 't1', topic: 'La vulgarisation scientifique et les procédés explicatifs', stream: 'Tronc commun Sciences et Lettres' },
      { termId: 't2', topic: 'L’interview et la lettre ouverte dans la presse', stream: 'Tronc commun Sciences et Lettres' },
      { termId: 't3', topic: 'La nouvelle réaliste et les temps du récit', stream: 'Tronc commun Sciences et Lettres' },
    ],
    '2as': [
      { termId: 't1', topic: 'Le discours objectivé et la démonstration scientifique', stream: 'Toutes filières' },
      { termId: 't2', topic: 'Le plaidoyer et le réquisitoire sur les réseaux sociaux', stream: 'Toutes filières' },
      { termId: 't3', topic: 'La nouvelle d’anticipation et le reportage touristique', stream: 'Lettres et Langues' },
    ],
    '3as': [
      { termId: 't1', topic: 'Le texte historique : la Guerre de Libération Nationale et la mémoire', stream: 'Toutes filières' },
      { termId: 't2', topic: 'Le débat d’idées : la thèse et l’antithèse avec concession', stream: 'Toutes filières' },
      { termId: 't3', topic: 'L’appel exhortatif pour la solidarité humanitaire et la paix', stream: 'Lettres et Langues' },
      { termId: 'national', topic: 'Sujet officiel du Baccalauréat — Texte historique et débat d’idées', stream: 'Toutes filières' },
    ],
  },
  english: {
    '1ap': [
      { termId: 't1', topic: 'Greetings, My Family and Numbers 1 to 10' },
      { termId: 't2', topic: 'My School Objects and Basic Colours' },
      { termId: 't3', topic: 'My Pets and Simple Action Verbs' },
    ],
    '2ap': [
      { termId: 't1', topic: 'My Classroom, Days of the Week and Toys' },
      { termId: 't2', topic: 'My Home, Rooms and Healthy Food' },
      { termId: 't3', topic: 'Seasons, Weather and Farm Animals' },
    ],
    '3ap': [
      { termId: 't1', topic: 'Me, My Family and My Friends — Present Simple' },
      { termId: 't2', topic: 'My School, My Timetable and My Pets' },
      { termId: 't3', topic: 'My Home, Toys and My Fancy Birthday Party' },
    ],
    '4ap': [
      { termId: 't1', topic: 'Family, Jobs, Occupations and Personal Pronouns' },
      { termId: 't2', topic: 'School Facilities, Sports and Free Time Activities' },
      { termId: 't3', topic: 'Animals in Danger and Healthy Eating Habits' },
    ],
    '5ap': [
      { termId: 't1', topic: 'Jobs, Hobbies and Describing People' },
      { termId: 't2', topic: 'Travelling, Algerian Cities and Means of Transport' },
      { termId: 't3', topic: 'Health, Environment Protection and Future Plans' },
      { termId: 'national', topic: 'Primary School Final Assessment — Reading and Writing' },
    ],
    '1am': [
      { termId: 't1', topic: 'Me and My Friends — Introducing Myself and Family' },
      { termId: 't2', topic: 'Me and My Daily Activities — Telling Time and School' },
      { termId: 't3', topic: 'Me and the World — Algeria’s Flag, Currency and Holidays' },
    ],
    '2am': [
      { termId: 't1', topic: 'Me, My Friends and My Family — Physical Appearance & House' },
      { termId: 't2', topic: 'Me and My Shopping — Food, Quantities and Healthy Diet' },
      { termId: 't3', topic: 'Me and My Travels — Past Simple and Tourist Destinations' },
    ],
    '3am': [
      { termId: 't1', topic: 'Me, My Abilities, My Interests and Personality' },
      { termId: 't2', topic: 'Me and Lifestyles — Past Habits (Used to) vs Present' },
      { termId: 't3', topic: 'Me and the Scientific World — Algerian Scholars and Nature' },
    ],
    '4am': [
      { termId: 't1', topic: 'Me, Universal Landmarks and Outstanding Figures in History' },
      { termId: 't2', topic: 'Me, My Personality and Life Experiences (Present Perfect)' },
      { termId: 't3', topic: 'Me, My Community and Citizenship — Charity Work' },
      { termId: 'national', topic: 'BEM Official Examination Paper — Tassili, Landmarks and Citizenship' },
    ],
    '1as': [
      { termId: 't1', topic: 'Getting Through — Intercultural Communication and Emailing', stream: 'Scientific & Literary Streams' },
      { termId: 't2', topic: 'Our Findings Show — Scientific Reports and Inventions', stream: 'Scientific Stream' },
      { termId: 't3', topic: 'Back to Nature — Pollution, Climate Change and Renewable Energy', stream: 'All Streams' },
    ],
    '2as': [
      { termId: 't1', topic: 'Signs of the Time & Make Peace — Past vs Present Habits', stream: 'All Streams' },
      { termId: 't2', topic: 'Waste Not, Want Not — Natural Resources Conservation', stream: 'Scientific & Management' },
      { termId: 't3', topic: 'Science or Fiction & No Man Is an Island — Disasters', stream: 'All Streams' },
    ],
    '3as': [
      { termId: 't1', topic: 'Exploring the Past — Ancient Civilizations & Ethics in Business', stream: 'Foreign Languages & Philosophy' },
      { termId: 't2', topic: 'Safety First & Are We Alone? — Advertising and Astronomy', stream: 'Scientific & Maths Streams' },
      { termId: 't3', topic: 'Keep Cool! — Feelings, Education Systems and Global Solidarity', stream: 'All Streams' },
      { termId: 'national', topic: 'BAC Official Paper — Ancient Civilizations, Ethics & Astronomy', stream: 'All Streams' },
    ],
  },
  islamic: {
    '1ap': [
      { termId: 't1', topic: 'سورة الفاتحة وسورة الإخلاص وآداب الاستئذان' },
      { termId: 't2', topic: 'أركان الإسلام الخمسة والصدق والأمانة' },
      { termId: 't3', topic: 'سورة الناس وسورة الفلق والرفق بالحيوان' },
    ],
    '2ap': [
      { termId: 't1', topic: 'سورة الكوثر وسورة الماعون وآداب التحية' },
      { termId: 't2', topic: 'الوضوء والصلوات الخمس وأركان الإيمان' },
      { termId: 't3', topic: 'نسب الرسول ﷺ ونشأته وبر الوالدين' },
    ],
    '3ap': [
      { termId: 't1', topic: 'سورة التكاثر وسورة العاديات والإحسان إلى الجار' },
      { termId: 't2', topic: 'الإيمان بالملائكة والكتب السماوية وصلاة الجماعة' },
      { termId: 't3', topic: 'نزول الوحي وبداية الدعوة وآداب المسجد' },
    ],
    '4ap': [
      { termId: 't1', topic: 'سورة العلق وسورة التين والزكاة وفوائدها الاجتماعية' },
      { termId: 't2', topic: 'الصوم وحكمته ومواقف من سيرة الصحابة الكرام' },
      { termId: 't3', topic: 'التسامح وصلة الرحم وصلح الحديبية' },
    ],
    '5ap': [
      { termId: 't1', topic: 'سورة البلد وسورة الفجر والإيمان باليوم الآخر' },
      { termId: 't2', topic: 'الحج أركانه وحكمته والاجتهاد في طلب العلم' },
      { termId: 't3', topic: 'حجة الوداع وخطبتها الجامعة وقيم المساواة' },
      { termId: 'national', topic: 'التقويم الشامل في التربية الإسلامية — السيرة والعبادات والأخلاق' },
    ],
    '1am': [
      { termId: 't1', topic: 'سورة الطارق والطهارة وأنواع المياه ومبطلات الوضوء' },
      { termId: 't2', topic: 'الإيمان بالله ودلائل قدرته والصدق في القول والعمل' },
      { termId: 't3', topic: 'مولد النبي ﷺ وطفولته والوقت وفضل استثماره' },
    ],
    '2am': [
      { termId: 't1', topic: 'سورة الانفطار والزكاة ومصارفها الثمانية' },
      { termId: 't2', topic: 'الهجرة النبوية وبناء المسجد والوثيقة المدنية' },
      { termId: 't3', topic: 'العفة والحياء والتعاون على البر والتقوى' },
    ],
    '3am': [
      { termId: 't1', topic: 'سورة عبس والصبر والشكر والإيثار في حياة الصحابة' },
      { termId: 't2', topic: 'أولي العزم من الرسل وغزوة بدر وفتح مكة' },
      { termId: 't3', topic: 'المسارعة في الخيرات وحرمة الغش والاعتداء' },
    ],
    '4am': [
      { termId: 't1', topic: 'سورة النبأ والإيمان باليوم الآخر والقضاء والقدر' },
      { termId: 't2', topic: 'الحج أحكامه ومقاصده وصلة الرحم وبر الوالدين' },
      { termId: 't3', topic: 'حجة الوداع ووفاة الرسول ﷺ ومواقف الخلفاء الراشدين' },
      { termId: 'national', topic: 'موضوع شهادة التعليم المتوسط (BEM) في العلوم الإسلامية' },
    ],
    '1as': [
      { termId: 't1', topic: 'القرآن الكريم وخصائصه والتكافل الاجتماعي في الإسلام', stream: 'جذع مشترك' },
      { termId: 't2', topic: 'العلم والحث على التفكير العلمي والعفة والطهارة الأخلاقية', stream: 'جذع مشترك' },
      { termId: 't3', topic: 'مظاهر عناية الإسلام بالأسرة وحقوق الجار', stream: 'جذع مشترك' },
    ],
    '2as': [
      { termId: 't1', topic: 'خصائص الشريعة الإسلامية والعمل والإنتاج والتشريع المكي والمدني', stream: 'جميع الشعب' },
      { termId: 't2', topic: 'أسباب النزول وتصنيف علوم القرآن والغزو الفكري', stream: 'جميع الشعب' },
      { termId: 't3', topic: 'الغش في المعاملات وأثر التمسك بالسنة في الوحدة', stream: 'جميع الشعب' },
    ],
    '3as': [
      { termId: 't1', topic: 'العقيدة الإسلامية ووسائل القرآن في تثبيتها ومقاصد الشريعة', stream: 'جميع الشعب' },
      { termId: 't2', topic: 'مصادر التشريع (الإجماع، القياس، المصالح المرسلة) والمساواة أمام القضاء', stream: 'جميع الشعب' },
      { termId: 't3', topic: 'الربا والمعاملات المالية الجائزة والميراث وأركانه والوقف', stream: 'جميع الشعب' },
      { termId: 'national', topic: 'موضوع بكالوريا الجزائر الرسمي في العلوم الإسلامية — المقاصد والمعاملات', stream: 'جميع الشعب' },
    ],
  },
  history_geo: {
    '1ap': [
      { termId: 't1', topic: 'الهوية الوطنية، العلم الوطني والنشيد الوطني' },
      { termId: 't2', topic: 'الحدث الزمني القريب (الأمس، اليوم، الغد) ومحيطي القريب' },
      { termId: 't3', topic: 'الأعياد الوطنية والدينية ومواقع في حيّي' },
    ],
    '2ap': [
      { termId: 't1', topic: 'التسلسل الزمني لعائلتي ومدرستي' },
      { termId: 't2', topic: 'المعلم التاريخي في ولايتي والاتجاهات الأربع' },
      { termId: 't3', topic: 'تحديد الموقع على مخطط بسيط للمدرسة والحي' },
    ],
    '3ap': [
      { termId: 't1', topic: 'الآثار القديمة في الجزائر (تيمقاد، جميلة، تيبازة)' },
      { termId: 't2', topic: 'العصور التاريخية (ما قبل التاريخ والعصر القديم)' },
      { termId: 't3', topic: 'التضاريس والمناخ في محيطي والنشاط الاقتصادي المحلي' },
    ],
    '4ap': [
      { termId: 't1', topic: 'التاريخ الوطني من الفتوحات الإسلامية إلى الدولة الرستمية والمرابطية' },
      { termId: 't2', topic: 'الدولة الزيانية والجزائر في العهد العثماني' },
      { termId: 't3', topic: 'الموقع الفلكي والجغرافي للجزائر والموارد الطبيعية والمائية' },
    ],
    '5ap': [
      { termId: 't1', topic: 'المعالم التاريخية الكبرى والاحتلال الفرنسي للجزائر 1830' },
      { termId: 't2', topic: 'المقاومات الشعبية وثورة الفاتح من نوفمبر 1954 إلى الاستقلال 1962' },
      { termId: 't3', topic: 'الأقاليم المناخية والنباتية بالجزائر والتوزع السكاني' },
      { termId: 'national', topic: 'التقويم الشامل في التاريخ والجغرافيا — الثورة التحريرية وتضاريس الجزائر' },
    ],
    '1am': [
      { termId: 't1', topic: 'عصور ما قبل التاريخ والممالك الأمازيغية (نوميديا وماسينيسا)' },
      { termId: 't2', topic: 'الاحتلال الثلاثي لشمال إفريقيا والحضارات القديمة (المصرية والرافدية)' },
      { termId: 't3', topic: 'المجموعة الشمسية وخطوط الطول ودوائر العرض والبيئات الجغرافية' },
    ],
    '2am': [
      { termId: 't1', topic: 'قيام الدولة الإسلامية وفتح بلاد المغرب والأندلس' },
      { termId: 't2', topic: 'الدويلات المستقلة في المغرب الإسلامي (الرستمية، المرابطية، الموحدية)' },
      { termId: 't3', topic: 'قارة آسيا: التضاريس والمناخ الموسمي والنمو الديموغرافي والاقتصادي' },
    ],
    '3am': [
      { termId: 't1', topic: 'تأسيس الدولة الجزائرية الحديثة في العهد العثماني والأسطول البحري' },
      { termId: 't2', topic: 'النهضة الأوروبية والثورة الصناعية والكشوفات الجغرافية' },
      { termId: 't3', topic: 'أوقيانوسيا والقارة الإفريقية: الموارد الطبيعية وتحديات التنمية' },
    ],
    '4am': [
      { termId: 't1', topic: 'الاحتلال الفرنسي للجزائر 1830 والمقاومة الشعبية المنظمة (الأمير عبد القادر)' },
      { termId: 't2', topic: 'الحركة الوطنية الجزائرية (1919-1953) ومجازر 8 ماي 1945' },
      { termId: 't3', topic: 'الثورة التحريرية (1954-1962) والسكان والتنمية الاقتصادية في الجزائر' },
      { termId: 'national', topic: 'موضوع شهادة التعليم المتوسط (BEM) في التاريخ والجغرافيا' },
    ],
    '1as': [
      { termId: 't1', topic: 'العالم الإسلامي في العصر الحديث وموقع الجزائر في الحوض المتوسطي', stream: 'جذع مشترك' },
      { termId: 't2', topic: 'التحولات الأوروبية وبداية التغلغل الاستعماري وأدوات الجغرافيا', stream: 'جذع مشترك' },
      { termId: 't3', topic: 'العلاقات الدولية وتباين التوزيع السكاني والبيئي في العالم', stream: 'جذع مشترك' },
    ],
    '2as': [
      { termId: 't1', topic: 'الحركة الاستعمارية الأوروبية في إفريقيا وآسيا ومقاومتها', stream: 'جميع الشعب' },
      { termId: 't2', topic: 'المقاومة السياسية في الجزائر والسياسة الاستعمارية (القوانين الاستثنائية)', stream: 'جميع الشعب' },
      { termId: 't3', topic: 'الإمكانات الطبيعية والبشرية للجزائر والتخطيط والتنمية', stream: 'جميع الشعب' },
    ],
    '3as': [
      { termId: 't1', topic: 'الحرب الباردة وبروز العالم الثالث والتعايش السلمي والتقدم والتخلف', stream: 'جميع الشعب' },
      { termId: 't2', topic: 'الثورة الجزائرية الكبرى (1954-1962) ومؤتمر الصومام والاتحاد الأوروبي', stream: 'جميع الشعب' },
      { termId: 't3', topic: 'حركات التحرر العالمية، التنينات الآسيوية والجزائر في الاقتصاد العالمي', stream: 'شعبة آداب وتسيير' },
      { termId: 'national', topic: 'موضوع بكالوريا الجزائر الرسمي في التاريخ والجغرافيا — الحرب الباردة والثورة', stream: 'جميع الشعب' },
    ],
  },
  philosophy: {
    '1ap': [
      { termId: 't1', topic: 'التربية المدنية: آداب الحديث واحترام الآخر في القسم' },
      { termId: 't2', topic: 'الصدق والأمانة والتعاون مع الأصدقاء' },
      { termId: 't3', topic: 'النظافة والنظام في المدرسة والحي' },
    ],
    '2ap': [
      { termId: 't1', topic: 'الحقوق والواجبات البسيطة للتلميذ داخل الأسرة والمدرسة' },
      { termId: 't2', topic: 'قيمة العمل الجماعي ونبذ العنف' },
      { termId: 't3', topic: 'الرفق بالبيئة واحترام القوانين' },
    ],
    '3ap': [
      { termId: 't1', topic: 'التربية المدنية: الهوية والاختلاف والاحترام المتبادل' },
      { termId: 't2', topic: 'العمل التطوعي والتضامن في المحيط المدرسي' },
      { termId: 't3', topic: 'حماية الممتلكات العمومية والالتزام بالنظام' },
    ],
    '4ap': [
      { termId: 't1', topic: 'التربية المدنية: التراث الثقافي الوطني وأهمية الحوار' },
      { termId: 't2', topic: 'الحقوق والواجبات المدرسية والتمييز العادل' },
      { termId: 't3', topic: 'المؤسسات الخدماتية في البلدية والمواطنة الإيجابية' },
    ],
    '5ap': [
      { termId: 't1', topic: 'التربية المدنية: المؤسسات الوطنية والخدمات العمومية' },
      { termId: 't2', topic: 'حرية التعبير المسؤول وآداب الحوار البنّاء' },
      { termId: 't3', topic: 'حماية الطفل والمواطنة والمساهمة في تنمية الحي' },
      { termId: 'national', topic: 'التقويم الشامل في التربية المدنية — المواطنة والحوار' },
    ],
    '1am': [
      { termId: 't1', topic: 'التربية المدنية: التنوع الثقافي ونبذ التمييز العنصري' },
      { termId: 't2', topic: 'الحياة الديمقراطية في المدرسة والحوار الهادئ' },
      { termId: 't3', topic: 'مؤسسات الدولة الجزائرية وسيادة القانون' },
    ],
    '2am': [
      { termId: 't1', topic: 'التربية المدنية: الحوار الاجتماعي ومستوياته وشروطه' },
      { termId: 't2', topic: 'الجمعيات الثقافية والرياضية ودور المجتمع المدني' },
      { termId: 't3', topic: 'حرية التعبير واحترام الرأي المخالف ووسائل الإعلام' },
    ],
    '3am': [
      { termId: 't1', topic: 'التربية المدنية: التراث الوطني والعالمي وسبل حمايته' },
      { termId: 't2', topic: 'الهوية الوطنية والشخصية الجزائرية عبر التاريخ' },
      { termId: 't3', topic: 'حقوق الإنسان والطفل والمنظمات الدولية' },
    ],
    '4am': [
      { termId: 't1', topic: 'التربية المدنية: السلطات الثلاث والقضاء والصلح والوساطة' },
      { termId: 't2', topic: 'الدستور الجزائري، النقابات والأحزاب السياسية وحقوق المواطن' },
      { termId: 't3', topic: 'التفكير النقدي والمسؤولية المدنية والعمل التطوعي' },
      { termId: 'national', topic: 'موضوع شهادة التعليم المتوسط (BEM) في التربية المدنية والمنهجية' },
    ],
    '1as': [
      { termId: 't1', topic: 'التفكير الفلسفي ونشأته في الحضارة اليونانية والإسلامية', stream: 'جذع مشترك آداب' },
      { termId: 't2', topic: 'الأحكام القبلية والشك المنهجي وأهمية السؤال الفلسفي', stream: 'جذع مشترك آداب' },
      { termId: 't3', topic: 'التفكير المنطقي ومبادئ العقل الأرسطية', stream: 'جذع مشترك آداب' },
    ],
    '2as': [
      { termId: 't1', topic: 'المشكلة العلمية والإشكالية الفلسفية والمنطق الصوري', stream: 'شعبة آداب وفلسفة' },
      { termId: 't2', topic: 'المذاهب الفلسفية الكبرى: العقلانية والتجريبية والبراغماتية', stream: 'شعبة آداب وفلسفة' },
      { termId: 't3', topic: 'الفلسفة الإسلامية: التوفيق بين الحكمة والشريعة (ابن رشد والغزالي)', stream: 'شعبة آداب وفلسفة' },
    ],
    '3as': [
      { termId: 't1', topic: 'إدراك العالم الخارجي: الإحساس والإدراك، اللغة والفكر، الذاكرة والخيال', stream: 'شعبة آداب وفلسفة' },
      { termId: 't2', topic: 'الأخلاق والموضوعية، الحرية والمسؤولية، والأنظمة الاقتصادية والسياسية', stream: 'شعبة آداب وفلسفة' },
      { termId: 't3', topic: 'فلسفة العلوم: الرياضيات، العلوم التجريبية والبيولوجيا والعلوم الإنسانية', stream: 'شعبة علوم تجريبية / رياضيات' },
      { termId: 'national', topic: 'موضوع بكالوريا الجزائر الرسمي في الفلسفة — المقالة الجدلية والاستقصاء بالوضع', stream: 'شعبة آداب وفلسفة وعلوم' },
    ],
  },
  informatics: {
    '1ap': [
      { termId: 't1', topic: 'التعرف على الحاسوب والأجهزة الرقمية المحيطة' },
      { termId: 't2', topic: 'استعمال الفأرة ولوحة المفاتيح بأمان' },
      { termId: 't3', topic: 'الرسم الرقمي البسيط وحفظ الرسومات' },
    ],
    '2ap': [
      { termId: 't1', topic: 'تشغيل وإطفاء الحاسوب والأيقونات الأساسية' },
      { termId: 't2', topic: 'كتابة حروف وكلمات بسيطة في محرر النصوص' },
      { termId: 't3', topic: 'الاستخدام الآمن للشاشات واحترام الوقت' },
    ],
    '3ap': [
      { termId: 't1', topic: 'وحدات الإدخال ووحدات الإخراج وتنظيم الملفات' },
      { termId: 't2', topic: 'تنسيق النصوص وتغيير حجم الخط واللون' },
      { termId: 't3', topic: 'تنظيم المجلدات وحفظ الأعمال المدرسية' },
    ],
    '4ap': [
      { termId: 't1', topic: 'العتاد والبرمجيات ونظام التشغيل والمجلدات' },
      { termId: 't2', topic: 'إنشاء الجداول وإدراج الصور في معالج النصوص' },
      { termId: 't3', topic: 'أساسيات التفكير البرمجي عبر لبنات Scratch' },
    ],
    '5ap': [
      { termId: 't1', topic: 'برمجة الحركات والحلقات البسيطة في Scratch' },
      { termId: 't2', topic: 'إعداد عروض تقديمية مدرسية وإدراج الوسائط' },
      { termId: 't3', topic: 'الأمان الرقمي وحماية الخصوصية وكلمات المرور' },
      { termId: 'national', topic: 'التقويم الشامل في المعلوماتية — البرمجة المرئية والأمان الرقمي' },
    ],
    '1am': [
      { termId: 't1', topic: 'تطور الحاسوب ومكوناته الأساسية ووحدات قياس الذاكرة (Octet/Mo/Go)' },
      { termId: 't2', topic: 'بيئة نظام التشغيل وإدارة الملفات والمجلدات' },
      { termId: 't3', topic: 'معالج النصوص (Word): التنسيق والجداول والصور' },
    ],
    '2am': [
      { termId: 't1', topic: 'تحرير النصوص المتقدم وإدراج الأشكال والرموز الرياضية' },
      { termId: 't2', topic: 'المجدول (Excel): الجداول والصيغ الحسابية البسيطة' },
      { termId: 't3', topic: 'العروض التقديمية (PowerPoint) وتنسيق الشرائح' },
    ],
    '3am': [
      { termId: 't1', topic: 'المجدول المتقدم: الدوال الإحصائية والشرطية والتمثيلات البيانية' },
      { termId: 't2', topic: 'الشبكات المعلوماتية (LAN/WAN) وبروتوكولات البحث عبر الإنترنت' },
      { termId: 't3', topic: 'بدايات الخوارزميات والبرمجة البسيطة وحماية المعطيات' },
    ],
    '4am': [
      { termId: 't1', topic: 'تصميم الخوارزميات وبنية التحليل والتنفيذ' },
      { termId: 't2', topic: 'التعليمات الشرطية والتكرارية والمخططات الانسيابية' },
      { termId: 't3', topic: 'مبادئ تصميم صفحات الويب (HTML) والموسوعة الرقمية الآمنة' },
      { termId: 'national', topic: 'التقويم الشامل في المعلوماتية — الخوارزميات وتصميم الويب' },
    ],
    '1as': [
      { termId: 't1', topic: 'العتاد وتقنيات المعلومات وأنظمة التشغيل ومصادر البرمجيات', stream: 'جذع مشترك علوم وآداب' },
      { termId: 't2', topic: 'الخوارزميات والمخطط الانسيابي (Organigramme) والمتغيرات', stream: 'جذع مشترك علوم' },
      { termId: 't3', topic: 'البنى الشرطية والتكرارية (Si/Pour/TantQue) وإنشاء صفحات HTML', stream: 'جذع مشترك علوم' },
    ],
    '2as': [
      { termId: 't1', topic: 'الجبر المنطقي (البوابات المنطقية ET/OU/NON) وجداول الحقيقة', stream: 'شعبة تقني رياضي وعلوم' },
      { termId: 't2', topic: 'النظام الثنائي والست عشري وتمثيل الأعداد في الذاكرة', stream: 'شعبة علوم وتقني رياضي' },
      { termId: 't3', topic: 'تصميم المواقع التفاعلية (HTML/CSS) والمصفوفات والدوال الفرعية', stream: 'جميع الشعب' },
    ],
    '3as': [
      { termId: 't1', topic: 'قواعد البيانات العلائقية (MCD/MLD) ولغة الاستعلام SQL', stream: 'شعبة تسيير واقتصاد وتقني' },
      { termId: 't2', topic: 'هيكلة الشبكات، العنونة IP، والأمن السيبراني والتشفير', stream: 'جميع الشعب' },
      { termId: 't3', topic: 'تطوير البرمجيات، الخوارزميات المتقدمة وتكامل الأنظمة المعلوماتية', stream: 'شعبة تقني رياضي' },
      { termId: 'national', topic: 'الموضوع التقييمي الشامل في الإعلام الآلي — قواعد البيانات SQL والخوارزميات', stream: 'جميع الشعب' },
    ],
  },
};

// Target distribution per subject: 15 each for 1ap-4ap, 1am-3am, 1as-2as (9 * 15 = 135)
// plus 21 for 5ap, 22 for 4am, 22 for 3as = 200 per subject -> 2,000 total!
const LEVEL_QUOTAS: Array<{ levelId: string; stageId: 'primary' | 'middle' | 'secondary'; count: number }> = [
  { levelId: '1ap', stageId: 'primary', count: 15 },
  { levelId: '2ap', stageId: 'primary', count: 15 },
  { levelId: '3ap', stageId: 'primary', count: 15 },
  { levelId: '4ap', stageId: 'primary', count: 15 },
  { levelId: '5ap', stageId: 'primary', count: 21 },
  { levelId: '1am', stageId: 'middle', count: 15 },
  { levelId: '2am', stageId: 'middle', count: 15 },
  { levelId: '3am', stageId: 'middle', count: 15 },
  { levelId: '4am', stageId: 'middle', count: 22 },
  { levelId: '1as', stageId: 'secondary', count: 15 },
  { levelId: '2as', stageId: 'secondary', count: 15 },
  { levelId: '3as', stageId: 'secondary', count: 22 },
];

const SUBJECT_ARABIC_NAMES: Record<string, string> = Object.fromEntries(
  SUBJECTS.map((s) => [s.id, s.label]),
);

const LEVEL_ARABIC_SHORT: Record<string, string> = Object.fromEntries(
  LEVELS.map((l) => [l.id, l.shortLabel]),
);

function buildAuthenticTitle(params: {
  subjectId: string;
  levelId: string;
  stageId: 'primary' | 'middle' | 'secondary';
  unit: UnitTopic;
  examType: 'test' | 'assignment' | 'official';
  academicYear: string;
  wilaya: string;
  institution: string;
  variantIdx: number;
}): string {
  const subjectName = SUBJECT_ARABIC_NAMES[params.subjectId] ?? params.subjectId;
  const levelShort = LEVEL_ARABIC_SHORT[params.levelId] ?? params.levelId;
  const streamSuffix = params.unit.stream ? ` (${params.unit.stream})` : '';

  if (params.unit.termId === 'national') {
    const sessionYear = params.academicYear.split('-')[1] ?? '2025';
    const cleanTopic = params.unit.topic
      .replace(/^موضوع بكالوريا الجزائر الرسمي في [^-—]+[-—]?\s*/u, '')
      .replace(/^موضوع شهادة التعليم المتوسط \(BEM\) في [^-—]+[-—]?\s*/u, '')
      .replace(/^امتحان نهاية مرحلة التعليم الابتدائي في\s*/u, '')
      .replace(/^موضوع امتحان نهاية مرحلة التعليم الابتدائي في\s*/u, '')
      .trim();

    if (params.levelId === '3as') {
      return cleanTopic
        ? `بكالوريا الجزائر دورة جوان ${sessionYear} في ${subjectName}${streamSuffix} — ${cleanTopic}`
        : `بكالوريا الجزائر دورة جوان ${sessionYear} في ${subjectName}${streamSuffix} (${params.wilaya})`;
    }
    if (params.levelId === '4am') {
      return cleanTopic
        ? `شهادة التعليم المتوسط (BEM) دورة جوان ${sessionYear} في ${subjectName} — ${cleanTopic}`
        : `شهادة التعليم المتوسط (BEM) دورة جوان ${sessionYear} في ${subjectName} (${params.wilaya})`;
    }
    if (params.levelId === '5ap') {
      return `امتحان نهاية مرحلة التعليم الابتدائي ${sessionYear} في ${subjectName} — ولاية ${params.wilaya}`;
    }
    return `الموضوع التجريبي الشامل في ${subjectName} (${levelShort}) — ${params.institution}`;
  }

  const termPrefixMap: Record<'t1' | 't2' | 't3', string> = {
    t1: 'الفصل الأول',
    t2: 'الفصل الثاني',
    t3: 'الفصل الثالث',
  };
  const trimesterOrdinalMap: Record<'t1' | 't2' | 't3', string> = {
    t1: 'الثلاثي الأول',
    t2: 'الثلاثي الثاني',
    t3: 'الثلاثي الثالث',
  };
  const termName = termPrefixMap[params.unit.termId];
  const trimesterName = trimesterOrdinalMap[params.unit.termId];

  const examKindOptions: Record<'test' | 'assignment' | 'official', string[]> = {
    test: [`اختبار ${termName}`, `امتحان ${termName}`, `اختبار ${trimesterName}`],
    assignment: [`الفرض المحروس الأول (${termName})`, `فرض ${termName}`, `الفرض المحروس الثاني (${termName})`],
    official: [`الموضوع التحضيري لاختبار ${termName}`, `تقويم ${termName}`],
  };

  const kindChoices = examKindOptions[params.examType];
  const kindLabel = kindChoices[params.variantIdx % kindChoices.length];

  // Alternate authentic school / wilaya / year differentiators cleanly without artificial "(نموذج N)"
  const qualifier =
    params.variantIdx % 2 === 0
      ? `${params.institution} (${params.wilaya})`
      : `ولاية ${params.wilaya} · ${params.academicYear}`;

  return `${kindLabel} في ${subjectName}${streamSuffix} - ${params.unit.topic} — ${qualifier}`;
}

async function curateAuthenticExams() {
  const existingRows = await db
    .select({ id: exams.id })
    .from(exams)
    .where(isNull(exams.userId))
    .orderBy(asc(exams.id));

  console.log(`Found ${existingRows.length} seeded rows (user_id IS NULL).`);
  if (existingRows.length === 0) {
    console.log('No rows to curate.');
    process.exit(0);
  }

  const ids: number[] = [];
  const titles: string[] = [];
  const stageIds: string[] = [];
  const levelIds: string[] = [];
  const subjectIds: string[] = [];
  const termIds: string[] = [];
  const wilayas: string[] = [];
  const pdfUrls: string[] = [];
  const solUrls: Array<string | null> = [];
  const hasSolutions: boolean[] = [];
  const examTypes: string[] = [];
  const academicYears: string[] = [];
  const teacherNames: string[] = [];
  const institutions: string[] = [];
  const downloadsList: number[] = [];

  let rowCursor = 0;

  for (let sIdx = 0; sIdx < SUBJECTS.length; sIdx++) {
    const subject = SUBJECTS[sIdx];
    const levelMap = SUBJECT_LEVEL_TOPICS[subject.id];
    if (!levelMap) {
      throw new Error(`Missing SUBJECT_LEVEL_TOPICS for ${subject.id}`);
    }

    for (let lIdx = 0; lIdx < LEVEL_QUOTAS.length; lIdx++) {
      const quota = LEVEL_QUOTAS[lIdx];
      const units = levelMap[quota.levelId];
      if (!units || units.length === 0) {
        throw new Error(`Missing units for ${subject.id} / ${quota.levelId}`);
      }

      const schoolList = SCHOOL_NAMES_BY_STAGE[quota.stageId];

      for (let i = 0; i < quota.count; i++) {
        if (rowCursor >= existingRows.length) break;
        const targetId = existingRows[rowCursor].id;
        rowCursor++;

        const unit = units[i % units.length];
        const wilaya = WILAYAS[(targetId * 7 + sIdx * 3 + lIdx * 5 + i) % WILAYAS.length];
        const academicYear = ACADEMIC_YEARS[(targetId + i + sIdx) % ACADEMIC_YEARS.length];
        const teacherName = TEACHERS[(targetId * 3 + i + sIdx) % TEACHERS.length];
        const institution = schoolList[(targetId + lIdx + i) % schoolList.length];

        let examType: 'test' | 'assignment' | 'official';
        if (unit.termId === 'national') {
          examType = 'official';
        } else {
          examType = i % 3 === 1 ? 'assignment' : i % 5 === 4 ? 'official' : 'test';
        }

        const hasSolution = (targetId + i) % 8 !== 0; // ~87.5% with model solutions
        const title = buildAuthenticTitle({
          subjectId: subject.id,
          levelId: quota.levelId,
          stageId: quota.stageId,
          unit,
          examType,
          academicYear,
          wilaya,
          institution,
          variantIdx: i,
        }).slice(0, 250);

        const pdfUrl = `/paper/${subject.id}-${quota.levelId}-${unit.termId}-${targetId}`;
        const solUrl = hasSolution ? `${pdfUrl}-sol` : null;
        const downloads = 120 + ((targetId * 37 + i * 19 + sIdx * 11) % 3400);

        ids.push(targetId);
        titles.push(title);
        stageIds.push(quota.stageId);
        levelIds.push(quota.levelId);
        subjectIds.push(subject.id);
        termIds.push(unit.termId);
        wilayas.push(wilaya);
        pdfUrls.push(pdfUrl);
        solUrls.push(solUrl);
        hasSolutions.push(hasSolution);
        examTypes.push(examType);
        academicYears.push(academicYear);
        teacherNames.push(teacherName);
        institutions.push(institution);
        downloadsList.push(downloads);
      }
    }
  }

  const pool = createPool();
  const result = await pool.query(
    `
    UPDATE exams AS e
    SET
      title = v.title,
      stage_id = v.stage_id,
      level_id = v.level_id,
      subject_id = v.subject_id,
      term_id = v.term_id,
      wilaya = v.wilaya,
      pdf_url = v.pdf_url,
      sol_url = v.sol_url,
      has_solution = v.has_solution,
      exam_type = v.exam_type,
      academic_year = v.academic_year,
      teacher_name = v.teacher_name,
      institution = v.institution,
      downloads = v.downloads
    FROM UNNEST(
      $1::int[],
      $2::varchar[],
      $3::varchar[],
      $4::varchar[],
      $5::varchar[],
      $6::varchar[],
      $7::varchar[],
      $8::varchar[],
      $9::varchar[],
      $10::boolean[],
      $11::varchar[],
      $12::varchar[],
      $13::varchar[],
      $14::varchar[],
      $15::int[]
    ) AS v(
      id,
      title,
      stage_id,
      level_id,
      subject_id,
      term_id,
      wilaya,
      pdf_url,
      sol_url,
      has_solution,
      exam_type,
      academic_year,
      teacher_name,
      institution,
      downloads
    )
    WHERE e.id = v.id
    `,
    [
      ids,
      titles,
      stageIds,
      levelIds,
      subjectIds,
      termIds,
      wilayas,
      pdfUrls,
      solUrls,
      hasSolutions,
      examTypes,
      academicYears,
      teacherNames,
      institutions,
      downloadsList,
    ],
  );

  console.log(`Updated ${result.rowCount} authentic exam rows cleanly.`);
  await pool.end();
}

curateAuthenticExams().catch((err) => {
  console.error('Curation failed:', err);
  process.exit(1);
});
