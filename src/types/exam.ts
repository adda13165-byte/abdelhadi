export interface ExamItem {
  id: number;
  title: string;
  stageId: string;
  levelId: string;
  subjectId: string;
  termId: string;
  wilaya: string;
  pdfUrl: string;
  solUrl: string | null;
  hasSolution: boolean;
  downloads: number;
  examType: string;
  academicYear: string;
  teacherName: string;
  institution: string;
  userId: number | null;
  createdAt: string;
  isSaved: boolean;
  isOwner: boolean;
  averageRating: number;
  reviewCount: number;
}

export interface ExamReviewItem {
  id: number;
  examId: number;
  rating: number;
  comment: string;
  authorName: string;
  isOwner: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExamReviewsResponse {
  averageRating: number;
  reviewCount: number;
  userReview: ExamReviewItem | null;
  reviews: ExamReviewItem[];
}

export interface ExamStats {
  totalExams: number;
  withSolutions: number;
  totalDownloads: number;
  wilayaCount: number;
  byStage: Array<{
    stageId: string;
    count: number;
    downloads: number;
  }>;
  bySubject: Array<{
    subjectId: string;
    count: number;
  }>;
}

export interface ExamFormValues {
  title: string;
  stageId: string;
  levelId: string;
  subjectId: string;
  termId: string;
  wilaya: string;
  pdfUrl: string;
  solUrl: string;
  hasSolution: boolean;
  examType: string;
  academicYear: string;
  teacherName: string;
  institution: string;
}

export interface UserPreferences {
  preferredStages: string[];
  preferredSubjects: string[];
}

export interface NotificationItem {
  id: number;
  examId: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  exam:
    | (Omit<ExamItem, 'isSaved' | 'isOwner' | 'averageRating' | 'reviewCount'> & {
        averageRating?: number;
        reviewCount?: number;
      })
    | null;
}
