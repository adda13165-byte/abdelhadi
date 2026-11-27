import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Filter,
  LogOut,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useAuth } from './context/AuthContext.tsx';
import { ExamCard } from './components/ExamCard.tsx';
import { ExamViewerModal } from './components/ExamViewerModal.tsx';
import { ExamFormModal } from './components/ExamFormModal.tsx';
import { PreferencesModal } from './components/PreferencesModal.tsx';
import { NotificationsModal } from './components/NotificationsModal.tsx';
import { NotificationToast } from './components/NotificationToast.tsx';
import { ShareModal } from './components/ShareModal.tsx';
import { SiteSettingsModal } from './components/SiteSettingsModal.tsx';
import { SummariesSection } from './components/SummariesSection.tsx';
import { AiTutorSection } from './components/AiTutorSection.tsx';
import { UpdatesSection } from './components/UpdatesSection.tsx';
import {
  ExamFormValues,
  ExamItem,
  ExamStats,
  NotificationItem,
  UserPreferences,
} from './types/exam.ts';
import {
  ACADEMIC_YEARS,
  EXAM_TYPES,
  getStageLabel,
  getSubjectLabel,
  LEVELS,
  STAGES,
  SUBJECTS,
  TERMS,
  WILAYAS,
} from './shared/curriculum.ts';

type WorkspaceTab = 'all' | 'saved' | 'mine';

export default function App() {
  const { user, loading: authLoading, authError, clearAuthError, signIn, signOut, getToken } =
    useAuth();

  const [exams, setExams] = useState<ExamItem[]>([]);
  const [stats, setStats] = useState<ExamStats | null>(null);
  const [loadingExams, setLoadingExams] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ type: 'error' | 'info'; text: string } | null>(
    null,
  );

  // Filter & navigation state
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('all');
  const [stageId, setStageId] = useState<string>('');
  const [levelId, setLevelId] = useState<string>('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [termId, setTermId] = useState<string>('');
  const [examType, setExamType] = useState<string>('');
  const [wilaya, setWilaya] = useState<string>('');
  const [academicYear, setAcademicYear] = useState<string>('');
  const [teacherInput, setTeacherInput] = useState<string>('');
  const [teacherQuery, setTeacherQuery] = useState<string>('');
  const [institutionInput, setInstitutionInput] = useState<string>('');
  const [institutionQuery, setInstitutionQuery] = useState<string>('');
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState<boolean>(true);
  const [hasSolutionOnly, setHasSolutionOnly] = useState<boolean>(false);
  const [searchInput, setSearchInput] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'downloads'>('newest');
  const [page, setPage] = useState<number>(1);
  const [totalResults, setTotalResults] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Modals & row mutations
  const [viewerState, setViewerState] = useState<{
    exam: ExamItem;
    initialTab: 'paper' | 'solution' | 'reviews';
    autoPrint?: boolean;
  } | null>(null);
  const [shareExam, setShareExam] = useState<ExamItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [savingBookmarkId, setSavingBookmarkId] = useState<number | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const deepLinkHandledRef = useRef(false);

  // Notifications & Preferences state
  const [preferences, setPreferences] = useState<UserPreferences>({
    preferredStages: [],
    preferredSubjects: [],
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [toasts, setToasts] = useState<NotificationItem[]>([]);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [siteSettingsOpen, setSiteSettingsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('abdelhadi-site-settings');
      if (!raw) return false;
      return Boolean(JSON.parse(raw).darkMode);
    } catch {
      return false;
    }
  });
  const [largeReadingText, setLargeReadingText] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('abdelhadi-site-settings');
      if (!raw) return false;
      return Boolean(JSON.parse(raw).largeReadingText);
    } catch {
      return false;
    }
  });
  const seenToastIdsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.classList.toggle('reading-lg', largeReadingText);
    try {
      localStorage.setItem(
        'abdelhadi-site-settings',
        JSON.stringify({ darkMode, largeReadingText }),
      );
    } catch {
      // Ignore storage write errors in restricted contexts
    }
  }, [darkMode, largeReadingText]);

  const availableLevels = useMemo(
    () => (stageId ? LEVELS.filter((l) => l.stageId === stageId) : LEVELS),
    [stageId],
  );

  // Reset incompatible level when stage changes
  useEffect(() => {
    if (levelId && stageId && !LEVELS.some((l) => l.id === levelId && l.stageId === stageId)) {
      setLevelId('');
    }
  }, [stageId, levelId]);

  // Debounce search and advanced text inputs
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setTeacherQuery(teacherInput.trim());
      setInstitutionQuery(institutionInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput, teacherInput, institutionInput]);

  // Reset to page 1 when filters or tab change
  useEffect(() => {
    setPage(1);
  }, [
    workspaceTab,
    stageId,
    levelId,
    subjectId,
    termId,
    examType,
    wilaya,
    academicYear,
    teacherQuery,
    institutionQuery,
    hasSolutionOnly,
    searchQuery,
    sortBy,
  ]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/exams/stats');
      if (!res.ok) return;
      const data = (await res.json()) as ExamStats;
      setStats(data);
    } catch {
      // Non-critical stats banner failure
    }
  }, []);

  const fetchExams = useCallback(async () => {
    if (authLoading) return;

    if ((workspaceTab === 'saved' || workspaceTab === 'mine') && !user) {
      setExams([]);
      setTotalResults(0);
      setTotalPages(1);
      setLoadingExams(false);
      setFetchError(null);
      return;
    }

    setLoadingExams(true);
    setFetchError(null);

    try {
      const params = new URLSearchParams();
      if (stageId) params.set('stageId', stageId);
      if (levelId) params.set('levelId', levelId);
      if (subjectId) params.set('subjectId', subjectId);
      if (termId) params.set('termId', termId);
      if (examType) params.set('examType', examType);
      if (wilaya) params.set('wilaya', wilaya);
      if (academicYear) params.set('academicYear', academicYear);
      if (teacherQuery) params.set('teacherName', teacherQuery);
      if (institutionQuery) params.set('institution', institutionQuery);
      if (hasSolutionOnly) params.set('hasSolution', 'true');
      if (searchQuery) params.set('search', searchQuery);
      if (sortBy === 'downloads') params.set('sort', 'downloads');
      if (workspaceTab === 'saved') params.set('savedOnly', 'true');
      if (workspaceTab === 'mine') params.set('mineOnly', 'true');
      params.set('page', String(page));
      params.set('limit', '24');

      const headers: HeadersInit = {};
      const token = await getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(`/api/exams?${params.toString()}`, { headers });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'تعذر تحميل قائمة المواضيع.');
      }

      const data = (await res.json()) as {
        exams: ExamItem[];
        total: number;
        page: number;
        totalPages: number;
      };
      setExams(data.exams);
      setTotalResults(data.total);
      setTotalPages(data.totalPages);
    } catch (err: unknown) {
      setFetchError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل البيانات.');
    } finally {
      setLoadingExams(false);
    }
  }, [
    authLoading,
    user,
    workspaceTab,
    stageId,
    levelId,
    subjectId,
    termId,
    examType,
    wilaya,
    academicYear,
    teacherQuery,
    institutionQuery,
    hasSolutionOnly,
    searchQuery,
    sortBy,
    page,
    getToken,
  ]);

  const fetchPreferences = useCallback(async () => {
    if (!user) {
      setPreferences({ preferredStages: [], preferredSubjects: [] });
      return;
    }
    const token = await getToken();
    if (!token) return;

    try {
      const res = await fetch('/api/preferences', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as UserPreferences;
        setPreferences(data);
      }
    } catch {
      // Non-critical background preference fetch
    }
  }, [user, getToken]);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setToasts([]);
      seenToastIdsRef.current.clear();
      return;
    }
    const token = await getToken();
    if (!token) return;

    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: NotificationItem[];
        unreadCount: number;
      };
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);

      const newUnread = data.notifications.filter(
        (item) => !item.isRead && !seenToastIdsRef.current.has(item.id),
      );
      if (newUnread.length > 0) {
        newUnread.forEach((item) => seenToastIdsRef.current.add(item.id));
        setToasts((prev) => [...newUnread, ...prev].slice(0, 2));
      }
    } catch {
      // Non-critical background poll
    }
  }, [user, getToken]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    void fetchExams();
  }, [fetchExams]);

  useEffect(() => {
    if (authLoading) return;
    void fetchPreferences();
    void fetchNotifications();

    if (!user) return;
    const interval = window.setInterval(() => {
      void fetchNotifications();
    }, 15000);
    return () => window.clearInterval(interval);
  }, [authLoading, user, fetchPreferences, fetchNotifications]);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.slice(0, -1));
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  // Open exam automatically when visiting a shared direct link (/e/<id> or /?exam=<id>)
  useEffect(() => {
    if (authLoading || deepLinkHandledRef.current) return;
    const pathMatch = window.location.pathname.match(/^\/e\/(\d+)\/?$/);
    const rawId = pathMatch?.[1] ?? new URLSearchParams(window.location.search).get('exam');
    if (!rawId || !/^\d+$/.test(rawId)) {
      deepLinkHandledRef.current = true;
      return;
    }

    deepLinkHandledRef.current = true;
    const loadSharedExam = async () => {
      try {
        const headers: HeadersInit = {};
        const token = await getToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch(`/api/exams/${rawId}`, { headers });
        if (!res.ok) {
          setActionBanner({
            type: 'error',
            text: 'الموضوع المشارك غير متوفر أو تم حذفه.',
          });
          return;
        }
        const data = (await res.json()) as { exam?: ExamItem };
        if (data.exam) {
          setViewerState({ exam: data.exam, initialTab: 'paper' });
        }
      } catch {
        setActionBanner({
          type: 'error',
          text: 'تعذر فتح الرابط المباشر للموضوع.',
        });
      }
    };

    void loadSharedExam();
  }, [authLoading, getToken]);

  const resetFilters = () => {
    setStageId('');
    setLevelId('');
    setSubjectId('');
    setTermId('');
    setExamType('');
    setWilaya('');
    setAcademicYear('');
    setTeacherInput('');
    setTeacherQuery('');
    setInstitutionInput('');
    setInstitutionQuery('');
    setHasSolutionOnly(false);
    setSearchInput('');
    setSearchQuery('');
    setSortBy('newest');
  };

  const handleOpenAddModal = async () => {
    setActionBanner(null);
    if (!user) {
      const signedInUser = await signIn();
      if (!signedInUser) return;
    }
    setEditingExam(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: ExamFormValues) => {
    const token = await getToken();
    if (!token) {
      throw new Error('انتهت الجلسة، يرجى تسجيل الدخول مجدداً.');
    }

    const isEditing = Boolean(editingExam);
    const url = isEditing ? `/api/exams/${editingExam!.id}` : '/api/exams';
    const method = isEditing ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || 'تعذر حفظ الموضوع.');
    }

    setFormOpen(false);
    setEditingExam(null);
    setActionBanner({
      type: 'info',
      text: isEditing ? 'تم تحديث الموضوع بنجاح.' : 'تم نشر الموضوع بنجاح في بنك الاختبارات.',
    });
    await Promise.all([fetchExams(), fetchStats(), fetchNotifications()]);
  };

  const handleSavePreferences = async (nextPrefs: UserPreferences) => {
    const token = await getToken();
    if (!token) {
      throw new Error('يرجى تسجيل الدخول لحفظ التفضيلات.');
    }

    const res = await fetch('/api/preferences', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(nextPrefs),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || 'تعذر حفظ التفضيلات.');
    }

    const saved = (await res.json()) as UserPreferences;
    setPreferences(saved);
    setPreferencesOpen(false);
    setActionBanner({
      type: 'info',
      text: 'تم حفظ تفضيلات التنبيهات بنجاح. ستصلك إشعارات منبثقة عند إضافة مواضيع مطابقة.',
    });
  };

  const handleMarkNotificationRead = async (notificationId: number) => {
    const token = await getToken();
    if (!token) return;
    try {
      const res = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((item) => (item.id === notificationId ? { ...item, isRead: true } : item)),
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Non-critical
    }
  };

  const handleMarkAllRead = async () => {
    const token = await getToken();
    if (!token) return;
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
        setUnreadCount(0);
        setToasts([]);
      }
    } catch {
      // Non-critical
    }
  };

  const handleOpenNotificationExam = (notification: NotificationItem) => {
    setToasts((prev) => prev.filter((item) => item.id !== notification.id));
    setNotificationsOpen(false);
    if (!notification.isRead) {
      void handleMarkNotificationRead(notification.id);
    }
    if (notification.exam) {
      const existing = exams.find((e) => e.id === notification.exam!.id);
      const fullExam: ExamItem = {
        ...notification.exam,
        isSaved: existing?.isSaved ?? false,
        isOwner: existing?.isOwner ?? false,
        averageRating: existing?.averageRating ?? notification.exam.averageRating ?? 0,
        reviewCount: existing?.reviewCount ?? notification.exam.reviewCount ?? 0,
      };
      setViewerState({ exam: fullExam, initialTab: 'paper' });
    }
  };

  const handleDeleteExam = async (exam: ExamItem) => {
    const token = await getToken();
    if (!token) {
      setActionBanner({ type: 'error', text: 'يرجى تسجيل الدخول لحذف الموضوع.' });
      return;
    }

    setDeletingId(exam.id);
    setActionBanner(null);

    try {
      const res = await fetch(`/api/exams/${exam.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'تعذر حذف الموضوع.');
      }

      setExams((prev) => prev.filter((item) => item.id !== exam.id));
      setActionBanner({ type: 'info', text: 'تم حذف الموضوع بنجاح.' });
      void fetchStats();
    } catch (err: unknown) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حذف الموضوع.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const recordDownload = async (exam: ExamItem) => {
    try {
      const res = await fetch(`/api/exams/${exam.id}/download`, { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { id: number; downloads: number };
        setExams((prev) =>
          prev.map((item) =>
            item.id === data.id ? { ...item, downloads: data.downloads } : item,
          ),
        );
        setViewerState((prev) =>
          prev && prev.exam.id === data.id
            ? { ...prev, exam: { ...prev.exam, downloads: data.downloads } }
            : prev,
        );
        void fetchStats();
      }
    } catch {
      // Ignore silent telemetry errors
    }
  };

  const handleCardPrint = (exam: ExamItem) => {
    void recordDownload(exam);
    setViewerState({ exam, initialTab: 'paper', autoPrint: true });
  };

  const handleToggleSave = async (exam: ExamItem) => {
    setActionBanner(null);
    let currentToken = await getToken();
    if (!currentToken) {
      const signedInUser = await signIn();
      if (!signedInUser) return;
      currentToken = await signedInUser.getIdToken();
    }

    setSavingBookmarkId(exam.id);
    try {
      const res = await fetch(`/api/exams/${exam.id}/save`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'تعذر تحديث قائمة المحفوظات.');
      }

      const data = (await res.json()) as { saved: boolean };
      setExams((prev) => {
        if (workspaceTab === 'saved' && !data.saved) {
          return prev.filter((item) => item.id !== exam.id);
        }
        return prev.map((item) =>
          item.id === exam.id ? { ...item, isSaved: data.saved } : item,
        );
      });
    } catch (err: unknown) {
      setActionBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حفظ الموضوع.',
      });
    } finally {
      setSavingBookmarkId(null);
    }
  };

  const advancedFilterCount = [academicYear, teacherQuery, institutionQuery, searchQuery].filter(
    Boolean,
  ).length;

  const hasActiveFilters = Boolean(
    stageId ||
      levelId ||
      subjectId ||
      termId ||
      examType ||
      wilaya ||
      academicYear ||
      teacherQuery ||
      institutionQuery ||
      hasSolutionOnly ||
      searchQuery,
  );

  const stageMaxCount = useMemo(() => {
    if (!stats || stats.byStage.length === 0) return 1;
    return Math.max(...stats.byStage.map((s) => s.count), 1);
  }, [stats]);

  const subjectMaxCount = useMemo(() => {
    if (!stats || stats.bySubject.length === 0) return 1;
    return Math.max(...stats.bySubject.map((s) => s.count), 1);
  }, [stats]);

  const jumpToCatalog = (selectedStage?: string) => {
    setWorkspaceTab('all');
    if (selectedStage !== undefined) {
      setStageId(selectedStage);
    }
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const jumpToSaved = async () => {
    if (!user) {
      const signedIn = await signIn();
      if (!signedIn) return;
    }
    setWorkspaceTab('saved');
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            عبد الهادي للتعليم
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => jumpToCatalog()}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-emerald-700 dark:decoration-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              بنك المواضيع
            </button>
            <a
              href="#summaries"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-emerald-700 dark:decoration-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              الملخصات الملونة
            </a>
            <a
              href="#ai-assistant"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-emerald-700 dark:decoration-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              الذكاء الفائق
            </a>
            <a
              href="#updates"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-emerald-700 dark:decoration-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              التحديثات
            </a>
            <button
              type="button"
              onClick={jumpToSaved}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 decoration-emerald-700 dark:decoration-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              المحفوظات
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSiteSettingsOpen(true)}
              aria-label="إعدادات الموقع والوضع المظلم"
              title="إعدادات الموقع"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-200/80 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span className="hidden sm:inline">الإعدادات</span>
              {darkMode ? (
                <Moon className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-600" />
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة موضوع</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signIn()}
                disabled={authLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <span>تسجيل الدخول</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="no-print flex-1">
        {/* Hero Split Section */}
        <section className="bg-linear-to-bl from-emerald-50/75 via-white to-amber-50/30 dark:from-emerald-950/35 dark:via-slate-950 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-400">
                    منصة عبد الهادي للتعليم · الابتدائي · المتوسط (BEM) · الثانوي (BAC)
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 dark:text-white leading-tight text-balance">
                    بنك الفروض والاختبارات، الملخصات الملونة، والذكاء الاصطناعي الفائق
                  </h1>
                  <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    بوابة دراسية جزائرية متكاملة تضم آلاف المواضيع الواقعية الجاهزة للطباعة مع
                    الحلول، ملخصات ملونة لجميع الدروس والمستويات، ومحرك ذكاء اصطناعي فائق للشرح
                    وتوليد الامتحانات والاختبارات التفاعلية.
                  </p>
                </div>

                {/* Primary Hero Search */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    jumpToCatalog();
                  }}
                  className="flex flex-col sm:flex-row gap-2.5 max-w-2xl"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="ابحث عن مادة، درس، أستاذ، أو ولاية (مثال: الدوال، قسنطينة)..."
                      className="w-full pr-10 pl-4 py-3 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-300 dark:border-slate-700 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0"
                  >
                    بحث في البنك
                  </button>
                </form>

                {/* Quick Stage & Feature Jump */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">وصول سريع:</span>
                  {STAGES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => jumpToCatalog(s.id)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-200 dark:hover:border-emerald-700 hover:text-emerald-800 dark:hover:text-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {s.label}
                    </button>
                  ))}
                  <a
                    href="#summaries"
                    className="px-3.5 py-1.5 text-xs font-semibold text-sky-900 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/70 hover:bg-sky-100 dark:hover:bg-sky-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    الملخصات الملونة
                  </a>
                  <a
                    href="#ai-assistant"
                    className="px-3.5 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    الذكاء الاصطناعي الفائق
                  </a>
                  <a
                    href="#updates"
                    className="px-3.5 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    آخر التحديثات
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                {heroImgFailed ? (
                  <div className="h-full min-h-64 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center p-8 text-center gap-3">
                    <BookOpen className="w-10 h-10 text-emerald-700 dark:text-emerald-400" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      مكتبة شاملة للمواضيع والحلول النموذجية
                    </p>
                  </div>
                ) : (
                  <div className="relative h-full min-h-64 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-sm dark:shadow-black/40">
                    <img
                      src="/src/assets/images/hero_algerian_study_desk_1795763592071.jpg"
                      alt="مكتب دراسي جزائري يضم مواضيع اختبارات في الرياضيات والفيزياء وكتب المراجعة"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full lg:h-full object-cover dark:brightness-90 transition-all"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-linear-to-t from-slate-950/85 via-slate-950/25 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-5 text-white space-y-1">
                      <p className="text-xs font-semibold text-emerald-300">
                        الابتدائي · المتوسط · الثانوي
                      </p>
                      <p className="text-sm font-bold leading-snug">
                        مواضيع مطبوعة · ملخصات ملونة · شرح فوري بالذكاء الاصطناعي
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Full-width 4-column KPI strip below split */}
            <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">إجمالي المواضيع المتاحة</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                  {(stats?.totalExams ?? exams.length).toLocaleString('en-US')}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">مواضيع مرفقة بالحل النموذجي</p>
                <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-1">
                  {(stats?.withSolutions ?? 0).toLocaleString('en-US')}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">مجموع التحميلات والمعاينات</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                  {(stats?.totalDownloads ?? 0).toLocaleString('en-US')}
                </p>
              </div>
              <div className="rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">الولايات المساهمة</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums mt-1">
                  {(stats?.wilayaCount ?? 0).toLocaleString('en-US')}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Main Exam Catalog & Filter Workspace */}
        <section id="catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          {/* Workspace Toolbar: Stage Segmented Tabs + Account/Saved Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceTab('all');
                  setStageId('');
                }}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  workspaceTab === 'all' && stageId === ''
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                جميع الأطوار
              </button>
              {STAGES.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setWorkspaceTab('all');
                    setStageId(stage.id);
                  }}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    workspaceTab === 'all' && stageId === stage.id
                      ? 'bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {stage.shortLabel}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    workspaceTab === 'all'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  كل البنك
                </button>
                <button
                  type="button"
                  onClick={() => void jumpToSaved()}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    workspaceTab === 'saved'
                      ? 'bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>محفوظاتي</span>
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab('mine')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      workspaceTab === 'mine'
                        ? 'bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    مساهماتي
                  </button>
                )}
              </div>

              {user && (
                <div className="flex flex-wrap items-center gap-2 pr-2 border-r border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Bell className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>التنبيهات</span>
                    {unreadCount > 0 && (
                      <span className="font-mono tabular-nums font-bold text-emerald-800 dark:text-emerald-300">
                        ({unreadCount.toLocaleString('en-US')})
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreferencesOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>تفضيلات التنبيهات</span>
                  </button>

                  <span className="truncate max-w-32 font-medium text-slate-800 dark:text-slate-200">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    title="تسجيل الخروج"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>خروج</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {(authError || actionBanner) && (
            <div
              className={`p-3.5 rounded-xl border text-sm flex items-center justify-between gap-4 ${
                authError || actionBanner?.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              <span>{authError || actionBanner?.text}</span>
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setActionBanner(null);
                }}
                className="text-xs font-semibold underline shrink-0"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* Two-column Filters + Results Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Filter Sidebar */}
            <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>تصفية النتائج</span>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>إعادة ضبط</span>
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="filter-level" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  السنة الدراسية
                </label>
                <select
                  id="filter-level"
                  value={levelId}
                  onChange={(e) => setLevelId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                >
                  <option value="">كل المستويات</option>
                  {availableLevels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  المادة الدراسية
                </label>
                <select
                  id="filter-subject"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                >
                  <option value="">جميع المواد</option>
                  {SUBJECTS.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-term" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  الفصل الدراسي
                </label>
                <select
                  id="filter-term"
                  value={termId}
                  onChange={(e) => setTermId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                >
                  <option value="">كل الفصول</option>
                  {TERMS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-type" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  نوع الموضوع
                </label>
                <select
                  id="filter-type"
                  value={examType}
                  onChange={(e) => setExamType(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                >
                  <option value="">الكل (فروض واختبارات)</option>
                  {EXAM_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-wilaya" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  الولاية
                </label>
                <select
                  id="filter-wilaya"
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                >
                  <option value="">جميع الولايات</option>
                  {WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={hasSolutionOnly}
                    onChange={(e) => setHasSolutionOnly(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 dark:bg-slate-950 text-emerald-700 dark:text-emerald-500 focus:ring-emerald-600"
                  />
                  <span>مرفق بالحل النموذجي فقط</span>
                </label>
              </div>

              <div>
                <label htmlFor="filter-sort" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  الترتيب حسب
                </label>
                <select
                  id="filter-sort"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value === 'downloads' ? 'downloads' : 'newest')
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                >
                  <option value="newest">الأحدث إضافة</option>
                  <option value="downloads">الأكثر تحميلاً</option>
                </select>
              </div>
            </aside>

            {/* Results Column */}
            <div className="lg:col-span-9 space-y-4">
              {/* Advanced Search Panel */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setAdvancedSearchOpen((prev) => !prev)}
                    aria-expanded={advancedSearchOpen}
                    className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-emerald-800 dark:hover:text-emerald-400 transition-colors"
                  >
                    <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>البحث المتقدم</span>
                    {advancedFilterCount > 0 && (
                      <span className="text-xs font-mono tabular-nums text-emerald-800 dark:text-emerald-400">
                        ({advancedFilterCount.toLocaleString('en-US')} مفعل)
                      </span>
                    )}
                    {advancedSearchOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                    )}
                  </button>

                  {advancedFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAcademicYear('');
                        setTeacherInput('');
                        setTeacherQuery('');
                        setInstitutionInput('');
                        setInstitutionQuery('');
                        setSearchInput('');
                        setSearchQuery('');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>مسح البحث المتقدم</span>
                    </button>
                  )}
                </div>

                {advancedSearchOpen && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label
                        htmlFor="adv-keyword"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        عنوان الموضوع أو الدرس
                      </label>
                      <input
                        id="adv-keyword"
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="مثال: الدوال، التكامل..."
                        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adv-teacher"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        اسم الأستاذ
                      </label>
                      <input
                        id="adv-teacher"
                        type="search"
                        value={teacherInput}
                        onChange={(e) => setTeacherInput(e.target.value)}
                        placeholder="مثال: بن علي، بوعلام..."
                        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adv-institution"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        المؤسسة التربوية
                      </label>
                      <input
                        id="adv-institution"
                        type="search"
                        value={institutionInput}
                        onChange={(e) => setInstitutionInput(e.target.value)}
                        placeholder="مثال: ثانوية الأمير، متوسطة..."
                        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="adv-year"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        السنة الدراسية
                      </label>
                      <select
                        id="adv-year"
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500"
                      >
                        <option value="">كل السنوات الدراسية</option>
                        {ACADEMIC_YEARS.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <span>
                    إجمالي النتائج:{' '}
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                      {totalResults.toLocaleString('en-US')}
                    </strong>{' '}
                    موضوع
                    {totalPages > 1 && (
                      <span className="text-xs text-slate-500 dark:text-slate-400 mr-2 font-mono tabular-nums">
                        (صفحة {page.toLocaleString('en-US')} من{' '}
                        {totalPages.toLocaleString('en-US')})
                      </span>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>مساهمة بموضوع جديد</span>
                </button>
              </div>

              {fetchError ? (
                <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-xl p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">{fetchError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchExams()}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 rounded-lg transition-colors"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              ) : loadingExams ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 animate-pulse"
                    >
                      <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-5 w-11/12 bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-3 w-1/2 bg-slate-100 dark:bg-slate-800/70 rounded" />
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between">
                        <div className="h-8 w-20 bg-slate-100 dark:bg-slate-800/70 rounded-lg" />
                        <div className="h-8 w-36 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : exams.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {workspaceTab === 'saved'
                      ? 'لا توجد مواضيع محفوظة في قائمتك بعد'
                      : workspaceTab === 'mine'
                        ? 'لم تقم بنشر أي موضوع بعد'
                        : 'لم يتم العثور على مواضيع مطابقة لخيارات البحث'}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {workspaceTab === 'saved'
                      ? 'اضغط على أيقونة الحفظ في أي اختبار لإضافته هنا والرجوع إليه بسرعة.'
                      : 'جرب تخفيف شروط التصفية أو مسح البحث لعرض جميع الاختبارات المتوفرة.'}
                  </p>
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>عرض جميع المواضيع</span>
                    </button>
                  ) : workspaceTab !== 'all' ? (
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('all')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
                    >
                      استعراض بنك المواضيع
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {exams.map((exam) => (
                      <ExamCard
                        key={exam.id}
                        exam={exam}
                        onPreview={(item, tab) =>
                          setViewerState({ exam: item, initialTab: tab ?? 'paper' })
                        }
                        onPrint={handleCardPrint}
                        onShare={(item) => setShareExam(item)}
                        onToggleSave={(item) => void handleToggleSave(item)}
                        onEdit={(item) => {
                          setEditingExam(item);
                          setFormOpen(true);
                        }}
                        onDelete={(item) => void handleDeleteExam(item)}
                        isDeleting={deletingId === exam.id}
                        isSavingBookmark={savingBookmarkId === exam.id}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        صفحة {page.toLocaleString('en-US')} من {totalPages.toLocaleString('en-US')} ·{' '}
                        {totalResults.toLocaleString('en-US')} موضوع جاهز للطباعة
                      </p>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => {
                            setPage((p) => Math.max(1, p - 1));
                            document
                              .getElementById('catalog')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        >
                          السابق
                        </button>

                        <button
                          type="button"
                          disabled={page >= totalPages}
                          onClick={() => {
                            setPage((p) => Math.min(totalPages, p + 1));
                            document
                              .getElementById('catalog')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        >
                          التالي
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* Curriculum & Statistics Overview */}
        <section id="stats" className="bg-white dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                توزيع المواضيع حسب الأطوار والمواد
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                إحصائيات حية محدثة مباشرة من قاعدة بيانات البنك لتتبع تغطية الفروض والاختبارات في
                الجزائر.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">الأطوار التعليمية</h3>
                <div className="space-y-4">
                  {STAGES.map((stage) => {
                    const row = stats?.byStage.find((s) => s.stageId === stage.id);
                    const count = row?.count ?? 0;
                    const downloads = row?.downloads ?? 0;
                    const pct = Math.round((count / stageMaxCount) * 100);
                    return (
                      <div key={stage.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <button
                            type="button"
                            onClick={() => jumpToCatalog(stage.id)}
                            className="font-semibold text-slate-800 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400"
                          >
                            {getStageLabel(stage.id)}
                          </button>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {count.toLocaleString('en-US')} موضوع ·{' '}
                            {downloads.toLocaleString('en-US')} تحميل
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-700 dark:bg-emerald-500 rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">توزيع المواد الدراسية</h3>
                <div className="space-y-3.5">
                  {(stats?.bySubject ?? []).map((row) => {
                    const pct = Math.round((row.count / subjectMaxCount) * 100);
                    return (
                      <div key={row.subjectId} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <button
                            type="button"
                            onClick={() => {
                              setWorkspaceTab('all');
                              setSubjectId(row.subjectId);
                              document
                                .getElementById('catalog')
                                ?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="font-semibold text-slate-800 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400"
                          >
                            {getSubjectLabel(row.subjectId)}
                          </button>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {row.count.toLocaleString('en-US')} موضوع
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-slate-800 dark:bg-sky-500 rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {(!stats || stats.bySubject.length === 0) && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد بيانات مواد حالياً.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* Colorful Lesson Summaries Across All 12 Levels */}
        <SummariesSection />

        {/* AI Tutor Section */}
        <AiTutorSection />

        {/* Updates & Changelog Section */}
        <UpdatesSection stats={stats} />
      </main>

      <footer className="no-print bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>abdelhadi · عبد الهادي للتعليم — بنك الفروض والاختبارات والملخصات الملونة في الجزائر</span>
          </p>
          <div className="flex items-center gap-4">
            <span>التعليم الابتدائي · التعليم المتوسط (BEM) · التعليم الثانوي (BAC)</span>
            <button
              type="button"
              onClick={() => setSiteSettingsOpen(true)}
              className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
            >
              إعدادات الموقع
            </button>
          </div>
        </div>
      </footer>

      {siteSettingsOpen && (
        <SiteSettingsModal
          darkMode={darkMode}
          onToggleDarkMode={setDarkMode}
          largeReadingText={largeReadingText}
          onToggleLargeReadingText={setLargeReadingText}
          onClose={() => setSiteSettingsOpen(false)}
          isSignedIn={Boolean(user)}
          onOpenNotificationPreferences={() => {
            setSiteSettingsOpen(false);
            setPreferencesOpen(true);
          }}
        />
      )}

      {viewerState && (
        <ExamViewerModal
          exam={viewerState.exam}
          initialTab={viewerState.initialTab}
          autoPrint={viewerState.autoPrint}
          isSignedIn={Boolean(user)}
          onSignIn={async () => {
            const signedInUser = await signIn();
            return Boolean(signedInUser);
          }}
          getToken={getToken}
          onRatingUpdated={(examId, averageRating, reviewCount) => {
            setExams((prev) =>
              prev.map((item) =>
                item.id === examId ? { ...item, averageRating, reviewCount } : item,
              ),
            );
            setViewerState((prev) =>
              prev && prev.exam.id === examId
                ? { ...prev, exam: { ...prev.exam, averageRating, reviewCount } }
                : prev,
            );
          }}
          onClose={() => setViewerState(null)}
          onShare={(item) => setShareExam(item)}
          onDownloadRecorded={(item) => void recordDownload(item)}
        />
      )}

      {shareExam && <ShareModal exam={shareExam} onClose={() => setShareExam(null)} />}

      {formOpen && (
        <ExamFormModal
          editingExam={editingExam}
          onClose={() => {
            setFormOpen(false);
            setEditingExam(null);
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      {preferencesOpen && (
        <PreferencesModal
          initialPreferences={preferences}
          onClose={() => setPreferencesOpen(false)}
          onSave={handleSavePreferences}
        />
      )}

      {notificationsOpen && (
        <NotificationsModal
          notifications={notifications}
          unreadCount={unreadCount}
          onClose={() => setNotificationsOpen(false)}
          onOpenPreferences={() => {
            setNotificationsOpen(false);
            setPreferencesOpen(true);
          }}
          onMarkAllRead={handleMarkAllRead}
          onSelectNotification={handleOpenNotificationExam}
        />
      )}

      <NotificationToast
        toasts={toasts}
        onDismiss={(id) => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
          void handleMarkNotificationRead(id);
        }}
        onOpenExam={handleOpenNotificationExam}
      />
    </div>
  );
}
