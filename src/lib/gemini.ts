import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('مفتاح Gemini API غير مهيأ على الخادم.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL_ID = 'gemini-4-hydrogen';

export interface ExplainQuestionParams {
  question: string;
  levelLabel: string;
  subjectLabel: string;
  examTitle?: string;
  contextText?: string;
}

export async function explainQuestionWithAi(params: ExplainQuestionParams): Promise<string> {
  const ai = getAiClient();

  const systemInstruction = [
    'أنت أستاذ خبير في المنهاج الدراسي الجزائري (الابتدائي، المتوسط BEM، الثانوي BAC).',
    'اشرح للتلميذ السؤال أو التمرين بطريقة واضحة، منظمة، ودقيقة علمياً باللغة العربية الفصحى المبسطة.',
    'إذا كانت المادة هي اللغة الفرنسية أو الإنجليزية، اكتب الحل باللغة المستهدفة مع شرح موجز بالعربية.',
    'نظّم إجابتك في نقاط واضحة: 1) الفكرة الأساسية والقاعدة، 2) خطوات الحل بالتفصيل، 3) نصيحة لتفادي الأخطاء الشائعة.',
    'لا تستخدم تنسيقات معقدة غير مقروءة ولا تخترع معطيات ناقصة.',
  ].join('\n');

  const promptParts = [
    `المستوى الدراسي: ${params.levelLabel}`,
    `المادة: ${params.subjectLabel}`,
  ];
  if (params.examTitle) {
    promptParts.push(`عنوان الموضوع: ${params.examTitle}`);
  }
  if (params.contextText) {
    promptParts.push(`محتوى التمرين / السند:\n${params.contextText}`);
  }
  promptParts.push(`سؤال التلميذ:\n${params.question}`);

  const response = await ai.models.generateContent({
    model: MODEL_ID,
    contents: promptParts.join('\n\n'),
    config: {
      systemInstruction,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('لم يُرجع المساعد الذكي أي إجابة، يرجى إعادة المحاولة.');
  }
  return text;
}

export interface AiGeneratedSummary {
  title: string;
  overview: string;
  definitions: string[];
  formulas: string[];
  workedExample: {
    problem: string;
    steps: string[];
    answer: string;
  };
  pitfalls: string[];
}

export interface GenerateSummaryParams {
  stageLabel: string;
  levelLabel: string;
  subjectLabel: string;
  lessonTitle: string;
}

export async function generateColorfulSummaryWithAi(
  params: GenerateSummaryParams,
): Promise<AiGeneratedSummary> {
  const ai = getAiClient();

  const prompt = [
    'أنت أستاذ جزائري متخصص في إعداد ملخصات المراجعة النهائية حسب المنهاج الرسمي لوزارة التربية الوطنية.',
    `أعدّ ملخصاً مركزاً ودقيقاً للدرس التالي:`,
    `- الطور: ${params.stageLabel}`,
    `- المستوى: ${params.levelLabel}`,
    `- المادة: ${params.subjectLabel}`,
    `- عنوان الدرس: ${params.lessonTitle}`,
    'اجعل الملخص عملياً وقابلاً للمراجعة السريعة مع تعاريف دقيقة، قوانين أو قواعد منهجية، مثال تطبيقي محلول، وأخطاء شائعة.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: MODEL_ID,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'عنوان منسق للدرس' },
          overview: { type: Type.STRING, description: 'فكرة عامة موجزة للدرس في جملتين' },
          definitions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'من 3 إلى 4 تعاريف أو مفاهيم أساسية',
          },
          formulas: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'من 3 إلى 4 قوانين أو قواعد أو خطوات منهجية',
          },
          workedExample: {
            type: Type.OBJECT,
            properties: {
              problem: { type: Type.STRING, description: 'نص مثال تطبيقي مناسب للمستوى' },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'خطوات الحل بالترتيب',
              },
              answer: { type: Type.STRING, description: 'النتيجة النهائية المختصرة' },
            },
            required: ['problem', 'steps', 'answer'],
          },
          pitfalls: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'من 2 إلى 3 أخطاء شائعة يقع فيها التلاميذ في الامتحان',
          },
        },
        required: ['title', 'overview', 'definitions', 'formulas', 'workedExample', 'pitfalls'],
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error('تعذر توليد الملخص بالذكاء الاصطناعي.');
  }

  try {
    return JSON.parse(raw) as AiGeneratedSummary;
  } catch {
    throw new Error('تعذر قراءة صيغة الملخص المولّد، يرجى المحاولة مجدداً.');
  }
}

export interface AiExamSection {
  heading: string;
  points: string;
  lines: string[];
}

export interface AiGeneratedExamPaper {
  title: string;
  duration: string;
  coefficient: string;
  sections: AiExamSection[];
  solutionSections: AiExamSection[];
}

export async function generateFullExamWithAi(params: {
  stageLabel: string;
  levelLabel: string;
  subjectLabel: string;
  termLabel: string;
  examTypeLabel: string;
  topicFocus: string;
}): Promise<AiGeneratedExamPaper> {
  const ai = getAiClient();

  const prompt = [
    'أنت أستاذ مفتش في وزارة التربية الوطنية الجزائرية.',
    'صمّم موضوع امتحان حقيقي كامل جاهز للطباعة وفق المنهاج الجزائري الرسمي مع التصحيح النموذجي وسلّم التنقيط:',
    `- الطور: ${params.stageLabel}`,
    `- المستوى: ${params.levelLabel}`,
    `- المادة: ${params.subjectLabel}`,
    `- الفصل / المناسبة: ${params.termLabel}`,
    `- النوع: ${params.examTypeLabel}`,
    `- المحاور المطلوبة: ${params.topicFocus}`,
    'اجعل التمارين متدرجة الصعوبة ومناسبة تماماً للمستوى، مع تصحيح دقيق ومفصل بالخطوات.',
    'إذا كانت المادة اللغة الفرنسية أو الإنجليزية فاجعل نص الموضوع والتصحيح باللغة المستهدفة.',
  ].join('\n');

  const sectionSchema = {
    type: Type.OBJECT,
    properties: {
      heading: { type: Type.STRING },
      points: { type: Type.STRING },
      lines: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ['heading', 'points', 'lines'],
  };

  const response = await ai.models.generateContent({
    model: MODEL_ID,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'عنوان رسمي للموضوع' },
          duration: { type: Type.STRING, description: 'المدة الزمنية المناسبة مثل: ساعتان (02 سا)' },
          coefficient: { type: Type.STRING, description: 'المستوى والمعامل أو الفصل' },
          sections: {
            type: Type.ARRAY,
            items: sectionSchema,
            description: 'من 2 إلى 3 تمارين أو أجزاء مع وضعية إدماجية',
          },
          solutionSections: {
            type: Type.ARRAY,
            items: sectionSchema,
            description: 'التصحيح النموذجي المفصل لكل تمرين بنفس الترتيب',
          },
        },
        required: ['title', 'duration', 'coefficient', 'sections', 'solutionSections'],
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error('تعذر توليد الموضوع بالذكاء الاصطناعي.');
  }

  try {
    return JSON.parse(raw) as AiGeneratedExamPaper;
  } catch {
    throw new Error('تعذر معالجة صيغة الموضوع المولّد.');
  }
}

export interface AiQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AiGeneratedQuiz {
  title: string;
  questions: AiQuizQuestion[];
}

export async function generateInteractiveQuizWithAi(params: {
  levelLabel: string;
  subjectLabel: string;
  topicTitle: string;
}): Promise<AiGeneratedQuiz> {
  const ai = getAiClient();

  const prompt = [
    'أنت أستاذ خبير في التقويم التربوي بالمنهاج الجزائري.',
    `أنشئ اختباراً تفاعلياً قصيراً (4 أسئلة اختيار من متعدد) لاختبار فهم التلميذ:`,
    `- المستوى: ${params.levelLabel}`,
    `- المادة: ${params.subjectLabel}`,
    `- الموضوع أو الدرس: ${params.topicTitle}`,
    'كل سؤال يجب أن يحتوي على 4 خيارات دقيقة وإجابة واحدة صحيحة (correctIndex من 0 إلى 3) وتعليل تربوي موجز.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: MODEL_ID,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['title', 'questions'],
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error('تعذر إنشاء الاختبار التفاعلي.');
  }

  try {
    return JSON.parse(raw) as AiGeneratedQuiz;
  } catch {
    throw new Error('تعذر قراءة أسئلة الاختبار المولّد.');
  }
}
