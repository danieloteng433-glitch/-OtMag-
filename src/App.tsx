import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BarChart3,
  BookOpen,
  Camera,
  ClipboardList,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  FolderDown,
  FolderUp,
  LogOut,
  Moon,
  Send,
  Settings,
  Shield,
  Sun,
  Users,
  WifiOff,
} from 'lucide-react';
import { AdminAccessPanel } from './components/AdminAccessPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { PWAInstallModal } from './components/PWAInstallModal';
import { StepClassSetup } from './components/steps/StepClassSetup';
import { StepLessonNotes } from './components/steps/StepLessonNotes';
import { StepPerformance } from './components/steps/StepPerformance';
import { StepReviewPrint } from './components/steps/StepReviewPrint';
import { StepScores } from './components/steps/StepScores';
import { StepStudents } from './components/steps/StepStudents';
import { StepSubmitPortal } from './components/steps/StepSubmitPortal';
import { WebAccessGate } from './components/WebAccessGate';
import {
  auth,
  consumeRedirectSignIn,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
} from './firebase';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  canReviewSubmissions,
  encodeEmailKey,
  normalizeEmail,
  resolveAccessDecision,
} from './utils/accessControl';
import { formatFriendlyError } from './utils/errorFormat';
import {
  buildSampleStudents,
  clampScore,
  createDefaultConfig,
} from './utils/grading';
import {
  LIMITS,
  ROLE_LABELS,
  type AccessRequestRecord,
  type ApprovalStatus,
  type ApprovedUserRecord,
  type LessonNote,
  type LessonSubmissionRecord,
  type OtMagBackupData,
  type PortalRole,
  type RequestableRole,
  type SchoolConfig,
  type StudentRecord,
  type SubmissionStatus,
  type TeachingExercise,
  type WorkflowStep,
} from './utils/otmagTypes';
import { detectRuntimeMode } from './utils/runtimeEnv';

const STORAGE_KEY = 'otmag_workspace_v2';
const THEME_KEY = 'otmag_theme_v2';

const WORKFLOW_STEPS: Array<{
  step: WorkflowStep;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { step: 1, label: 'Class setup', icon: Settings },
  { step: 2, label: 'Student names', icon: Users },
  { step: 3, label: 'Student photos', icon: Camera },
  { step: 4, label: 'Enter scores', icon: FileSpreadsheet },
  { step: 5, label: 'Performance', icon: BarChart3 },
  { step: 6, label: 'Review & print', icon: FileCheck2 },
  { step: 7, label: 'Lesson notes', icon: BookOpen },
  { step: 8, label: 'Teaching notes', icon: ClipboardList },
  { step: 9, label: 'Submit note', icon: Send },
];

interface PersistedWorkspace {
  config: SchoolConfig;
  students: StudentRecord[];
  lessonNotes: LessonNote[];
  exercises: TeachingExercise[];
}

function loadInitialWorkspace(): PersistedWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (parsed.config && Array.isArray(parsed.students)) {
        return {
          config: { ...createDefaultConfig(), ...parsed.config },
          students: parsed.students,
          lessonNotes: Array.isArray(parsed.lessonNotes) ? parsed.lessonNotes : [],
          exercises: Array.isArray(parsed.exercises) ? parsed.exercises : [],
        };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    config: createDefaultConfig(),
    students: [],
    lessonNotes: [],
    exercises: [],
  };
}

function OtMagApp() {
  const runtimeMode = useMemo(() => detectRuntimeMode(), []);
  const isDesktopApp = runtimeMode === 'desktop';
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  // Workspace data (offline-first localStorage)
  const initialData = useMemo(() => loadInitialWorkspace(), []);
  const [config, setConfig] = useState<SchoolConfig>(initialData.config);
  const [students, setStudents] = useState<StudentRecord[]>(initialData.students);
  const [lessonNotes, setLessonNotes] = useState<LessonNote[]>(initialData.lessonNotes);
  const [exercises, setExercises] = useState<TeachingExercise[]>(initialData.exercises);

  // Navigation state
  const [activeView, setActiveView] = useState<'workspace' | 'admin'>('workspace');
  const [currentStep, setCurrentStep] = useState<WorkflowStep>(1);
  const restoreRef = useRef<HTMLInputElement>(null);

  // Auth & Access Control state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [approvedStatus, setApprovedStatus] = useState<ApprovalStatus | null>(null);
  const [approvedRole, setApprovedRole] = useState<PortalRole | null>(null);
  const [myRequest, setMyRequest] = useState<AccessRequestRecord | null>(null);

  // Admin Console live records
  const [approvedUsers, setApprovedUsers] = useState<ApprovedUserRecord[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>([]);
  const [adminDataLoading, setAdminDataLoading] = useState(false);

  // Online Lesson Submissions
  const [submissions, setSubmissions] = useState<LessonSubmissionRecord[]>([]);
  const [workspaceNotice, setWorkspaceNotice] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  // Dark mode sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Persist workspace locally on change
  useEffect(() => {
    try {
      const data: PersistedWorkspace = { config, students, lessonNotes, exercises };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [config, students, lessonNotes, exercises]);

  // Check authorization state for the signed-in Firebase user
  const evaluateUserAccess = useCallback(async (currentUser: FirebaseUser | null) => {
    if (!currentUser || !currentUser.email) {
      setIsAdminDoc(false);
      setApprovedStatus(null);
      setApprovedRole(null);
      setMyRequest(null);
      return;
    }

    const email = normalizeEmail(currentUser.email);
    const emailKey = encodeEmailKey(email);

    try {
      // 1. Check explicit /admins/{uid}
      if (email === BOOTSTRAPPED_ADMIN_EMAIL && currentUser.emailVerified) {
        setIsAdminDoc(true);
      } else {
        const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid)).catch(() => null);
        setIsAdminDoc(!!adminSnap?.exists());
      }

      // 2. Check /approvedUsers by email (supports pre-adding before first sign-in!)
      const allowQ = query(
        collection(db, 'approvedUsers'),
        where('email', '==', email),
        limit(1)
      );
      const allowSnap = await getDocs(allowQ).catch(() => null);
      if (allowSnap && !allowSnap.empty) {
        const record = allowSnap.docs[0].data() as ApprovedUserRecord;
        setApprovedStatus(record.status);
        setApprovedRole(record.role);

        // Ensure /approvedUids/{uid} mirrors approval for O(1) Firestore rules checks
        if (record.status === 'approved' && currentUser.emailVerified) {
          try {
            const safeDisplayName = (
              record.displayName || currentUser.displayName || email
            ).trim().slice(0, LIMITS.nameMax);
            const uidRef = doc(db, 'approvedUids', currentUser.uid);
            const existingUidSnap = await getDoc(uidRef).catch(() => null);
            if (existingUidSnap?.exists()) {
              const cur = existingUidSnap.data();
              if (
                cur.emailKey !== emailKey ||
                cur.displayName !== safeDisplayName ||
                cur.role !== record.role ||
                cur.status !== 'approved'
              ) {
                await updateDoc(uidRef, {
                  emailKey,
                  displayName: safeDisplayName,
                  role: record.role,
                  status: 'approved',
                  updatedAt: serverTimestamp(),
                });
              }
            } else {
              await setDoc(uidRef, {
                uid: currentUser.uid,
                emailKey,
                email,
                displayName: safeDisplayName,
                role: record.role,
                status: 'approved',
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking if already synced or admin user
          }
        }
      } else {
        setApprovedStatus(null);
        setApprovedRole(null);
      }

      // 3. Check user's own access request
      const reqSnap = await getDoc(doc(db, 'accessRequests', currentUser.uid)).catch(() => null);
      setMyRequest(reqSnap?.exists() ? (reqSnap.data() as AccessRequestRecord) : null);
    } catch (err) {
      console.error('Access lookup error:', err);
    }
  }, []);

  useEffect(() => {
    void consumeRedirectSignIn().catch((err) => {
      setAuthError(formatFriendlyError(err, 'Google sign-in failed.'));
    });

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      await evaluateUserAccess(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, [evaluateUserAccess]);

  const accessDecision = useMemo(
    () =>
      resolveAccessDecision({
        runtimeMode,
        authReady,
        isSignedIn: !!user,
        email: user?.email || null,
        emailVerified: user?.emailVerified || false,
        isAdminRecordPresent: isAdminDoc,
        approvedStatus,
        approvedRole,
        requestStatus: myRequest?.status || null,
      }),
    [runtimeMode, authReady, user, isAdminDoc, approvedStatus, approvedRole, myRequest]
  );

  // Live Admin Console listeners (strictly gated to Admin users)
  useEffect(() => {
    if (!authReady || !user || !accessDecision.isAdmin) {
      setApprovedUsers([]);
      setAccessRequests([]);
      return;
    }

    setAdminDataLoading(true);
    const unsubApproved = onSnapshot(
      query(collection(db, 'approvedUsers'), limit(100)),
      (snap) => {
        setApprovedUsers(snap.docs.map((d) => d.data() as ApprovedUserRecord));
        setAdminDataLoading(false);
      },
      (err) => {
        setAdminDataLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'approvedUsers');
      }
    );

    const unsubRequests = onSnapshot(
      query(collection(db, 'accessRequests'), limit(100)),
      (snap) => {
        setAccessRequests(snap.docs.map((d) => d.data() as AccessRequestRecord));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'accessRequests');
      }
    );

    return () => {
      unsubApproved();
      unsubRequests();
    };
  }, [authReady, user, accessDecision.isAdmin]);

  // Live Lesson Submissions listener (strictly gated to approved users & admins)
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      (!accessDecision.isAdmin && approvedStatus !== 'approved')
    ) {
      setSubmissions([]);
      return;
    }

    const canSeeAll = canReviewSubmissions(accessDecision.effectiveRole);
    const q = canSeeAll
      ? query(collection(db, 'lessonSubmissions'), limit(50))
      : query(
          collection(db, 'lessonSubmissions'),
          where('authorUid', '==', user.uid),
          limit(50)
        );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setSubmissions(snap.docs.map((d) => d.data() as LessonSubmissionRecord));
      },
      (err) => {
        console.error('Submissions listener error:', err);
      }
    );

    return unsub;
  }, [authReady, user, accessDecision.isAdmin, accessDecision.effectiveRole, approvedStatus]);

  // Auth handlers
  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    setShowRedirectFallback(false);
    try {
      await signInWithGoogle();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const isPopupIssue =
        raw.includes('popup-closed-by-user') ||
        raw.includes('popup-blocked') ||
        raw.includes('cancelled-popup-request');
      const isFramed = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();
      if (isPopupIssue && !isFramed) {
        setShowRedirectFallback(true);
      }
      setAuthError(formatFriendlyError(err, 'Google sign-in failed.'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleRedirectSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setAuthError(formatFriendlyError(err, 'Unable to start redirect sign-in.'));
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setActiveView('workspace');
    setAuthError(null);
    setShowRedirectFallback(false);
  };

  const handleSubmitAccessRequest = async (payload: {
    displayName: string;
    phone: string;
    staffNumber: string;
    schoolName: string;
    requestedRole: RequestableRole;
    reason: string;
  }) => {
    if (!user || !user.email) return;
    setAuthBusy(true);
    const path = `accessRequests/${user.uid}`;
    try {
      const ref = doc(db, 'accessRequests', user.uid);
      if (myRequest && myRequest.status === 'pending') {
        await updateDoc(ref, {
          displayName: payload.displayName,
          phone: payload.phone,
          staffNumber: payload.staffNumber,
          schoolName: payload.schoolName,
          requestedRole: payload.requestedRole,
          reason: payload.reason,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          uid: user.uid,
          email: normalizeEmail(user.email),
          displayName: payload.displayName,
          phone: payload.phone,
          staffNumber: payload.staffNumber,
          schoolName: payload.schoolName,
          requestedRole: payload.requestedRole,
          reason: payload.reason,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await evaluateUserAccess(user);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setAuthBusy(false);
    }
  };

  // Admin handlers
  const syncApprovedUidsByEmail = async (
    rawEmail: string,
    patch: { role?: PortalRole; status?: ApprovalStatus; displayName?: string; emailKey?: string } | null
  ) => {
    const cleanEmail = normalizeEmail(rawEmail);
    const snap = await getDocs(
      query(collection(db, 'approvedUids'), where('email', '==', cleanEmail), limit(10))
    );
    await Promise.all(
      snap.docs.map(async (uidDoc) => {
        if (patch === null) {
          await deleteDoc(uidDoc.ref);
        } else {
          await updateDoc(uidDoc.ref, {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        }
      })
    );
  };

  const handleAdminAddUser = async (payload: {
    email: string;
    displayName: string;
    role: PortalRole;
    schoolName: string;
    staffNumber: string;
  }) => {
    if (!user) return;
    const cleanEmail = normalizeEmail(payload.email);
    const emailKey = encodeEmailKey(cleanEmail);
    const path = `approvedUsers/${emailKey}`;
    const safeName = payload.displayName.trim().slice(0, LIMITS.nameMax);
    const safeSchool = payload.schoolName.trim().slice(0, LIMITS.schoolNameMax);
    const safeStaff = payload.staffNumber.trim().slice(0, LIMITS.staffNumberMax);
    try {
      const userRef = doc(db, 'approvedUsers', emailKey);
      const existingSnap = await getDoc(userRef);
      if (existingSnap.exists()) {
        await updateDoc(userRef, {
          displayName: safeName,
          role: payload.role,
          schoolName: safeSchool,
          staffNumber: safeStaff,
          status: 'approved',
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(userRef, {
          emailKey,
          email: cleanEmail,
          displayName: safeName,
          role: payload.role,
          schoolName: safeSchool,
          staffNumber: safeStaff,
          status: 'approved',
          addedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await syncApprovedUidsByEmail(cleanEmail, {
        displayName: safeName,
        role: payload.role,
        status: 'approved',
        emailKey,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleApproveRequest = async (req: AccessRequestRecord, chosenRole: PortalRole) => {
    if (!user) return;
    const cleanEmail = normalizeEmail(req.email);
    const emailKey = encodeEmailKey(cleanEmail);
    const safeName = (req.displayName || cleanEmail).trim().slice(0, LIMITS.nameMax);
    const safeSchool = (req.schoolName || '').trim().slice(0, LIMITS.schoolNameMax);
    const safeStaff = (req.staffNumber || '').trim().slice(0, LIMITS.staffNumberMax);
    try {
      const approvedRef = doc(db, 'approvedUsers', emailKey);
      const existingApprovedSnap = await getDoc(approvedRef);
      if (existingApprovedSnap.exists()) {
        await updateDoc(approvedRef, {
          displayName: safeName,
          role: chosenRole,
          schoolName: safeSchool,
          staffNumber: safeStaff,
          status: 'approved',
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(approvedRef, {
          emailKey,
          email: cleanEmail,
          displayName: safeName,
          role: chosenRole,
          schoolName: safeSchool,
          staffNumber: safeStaff,
          status: 'approved',
          addedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const uidRef = doc(db, 'approvedUids', req.uid);
      const existingUidSnap = await getDoc(uidRef);
      if (existingUidSnap.exists()) {
        await updateDoc(uidRef, {
          emailKey,
          displayName: safeName,
          role: chosenRole,
          status: 'approved',
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(uidRef, {
          uid: req.uid,
          emailKey,
          email: cleanEmail,
          displayName: safeName,
          role: chosenRole,
          status: 'approved',
          updatedAt: serverTimestamp(),
        });
      }

      await updateDoc(doc(db, 'accessRequests', req.uid), {
        status: 'approved',
        requestedRole: chosenRole === 'admin' ? req.requestedRole : chosenRole,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `accessRequests/${req.uid}`);
    }
  };

  const handleRejectRequest = async (req: AccessRequestRecord) => {
    try {
      await updateDoc(doc(db, 'accessRequests', req.uid), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `accessRequests/${req.uid}`);
    }
  };

  const handleToggleSuspend = async (target: ApprovedUserRecord) => {
    const nextStatus: ApprovalStatus = target.status === 'approved' ? 'suspended' : 'approved';
    try {
      await updateDoc(doc(db, 'approvedUsers', target.emailKey), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await syncApprovedUidsByEmail(target.email, { status: nextStatus });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `approvedUsers/${target.emailKey}`);
    }
  };

  const handleChangeRole = async (target: ApprovedUserRecord, role: PortalRole) => {
    try {
      await updateDoc(doc(db, 'approvedUsers', target.emailKey), {
        role,
        updatedAt: serverTimestamp(),
      });
      await syncApprovedUidsByEmail(target.email, { role });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `approvedUsers/${target.emailKey}`);
    }
  };

  const handleRemoveUser = async (target: ApprovedUserRecord) => {
    try {
      await deleteDoc(doc(db, 'approvedUsers', target.emailKey));
      await syncApprovedUidsByEmail(target.email, null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `approvedUsers/${target.emailKey}`);
    }
  };

  // Submission Portal handlers
  const handleSubmitOnline = async (payload: {
    subject: string;
    weekLabel: string;
    title: string;
    strand: string;
    notesSummary: string;
  }) => {
    if (!user || !user.email) return;
    const id = `sub-${Date.now()}`;
    const path = `lessonSubmissions/${id}`;
    const safeAuthorName = (user.displayName || user.email).trim().slice(0, LIMITS.nameMax);
    const safeSchoolName = (config.schoolName || 'OtMag School').trim().slice(0, LIMITS.schoolNameMax);
    try {
      await setDoc(doc(db, 'lessonSubmissions', id), {
        id,
        authorUid: user.uid,
        authorEmail: normalizeEmail(user.email),
        authorName: safeAuthorName,
        schoolName: safeSchoolName,
        className: config.className.trim().slice(0, LIMITS.classNameMax),
        subject: payload.subject.trim().slice(0, LIMITS.subjectMax),
        weekLabel: payload.weekLabel.trim().slice(0, LIMITS.weekLabelMax),
        title: payload.title.trim().slice(0, LIMITS.titleMax),
        strand: payload.strand.trim().slice(0, LIMITS.strandMax),
        notesSummary: payload.notesSummary.trim().slice(0, LIMITS.notesSummaryMax),
        status: 'submitted_to_headteacher',
        remarks: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleAdvanceStatus = async (
    submission: LessonSubmissionRecord,
    nextStatus: SubmissionStatus,
    remarks: string
  ) => {
    const path = `lessonSubmissions/${submission.id}`;
    try {
      await updateDoc(doc(db, 'lessonSubmissions', submission.id), {
        status: nextStatus,
        remarks: remarks.trim().slice(0, LIMITS.remarksMax),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  // Workspace mutation helpers
  const handleAddStudent = (fullName: string, gender: 'Male' | 'Female') => {
    const newStudent: StudentRecord = {
      id: `stu-${Date.now()}`,
      fullName,
      gender,
      photoDataUrl: null,
      attendanceDays: config.attendanceTotalDays,
      conduct: 'Satisfactory',
      interest: '',
      teacherRemarks: '',
      scores: {},
    };
    setStudents((prev) => [...prev, newStudent]);
  };

  const handleUpdateStudent = (id: string, patch: Partial<StudentRecord>) => {
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleDeleteStudent = (id: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUpdateScore = (
    studentId: string,
    subject: string,
    field: 'classScore' | 'examScore',
    value: number
  ) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const current = s.scores[subject] || { classScore: 0, examScore: 0 };
        return {
          ...s,
          scores: {
            ...s.scores,
            [subject]: {
              ...current,
              [field]: clampScore(value, 50),
            },
          },
        };
      })
    );
  };

  const handleDownloadBackup = () => {
    const backup: OtMagBackupData = {
      version: 2,
      exportedAt: new Date().toISOString(),
      config,
      students,
      lessonNotes,
      exercises,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `otmag-backup-${config.className.replace(/\s+/g, '-').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreBackup = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<OtMagBackupData>;
        if (!parsed.config || typeof parsed.config !== 'object' || !Array.isArray(parsed.students)) {
          setWorkspaceNotice({
            tone: 'error',
            message: 'That file is not a valid OtMag backup JSON.',
          });
          return;
        }
        setConfig({ ...createDefaultConfig(), ...parsed.config });
        setStudents(parsed.students);
        setLessonNotes(Array.isArray(parsed.lessonNotes) ? parsed.lessonNotes : []);
        setExercises(Array.isArray(parsed.exercises) ? parsed.exercises : []);
        setWorkspaceNotice({
          tone: 'success',
          message: `Restored backup (${parsed.students.length} student${parsed.students.length === 1 ? '' : 's'}).`,
        });
      } catch {
        setWorkspaceNotice({
          tone: 'error',
          message: 'Could not read that backup file. Please select a valid JSON backup.',
        });
      } finally {
        if (restoreRef.current) restoreRef.current.value = '';
      }
    };
    reader.onerror = () => {
      setWorkspaceNotice({
        tone: 'error',
        message: 'Failed to read the selected file.',
      });
      if (restoreRef.current) restoreRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleBannerInstallClick = async () => {
    if (pwa.canNativeInstall) {
      const outcome = await pwa.triggerNativeInstall();
      if (outcome !== 'accepted') {
        pwa.openInstallModal();
      }
    } else {
      pwa.openInstallModal();
    }
  };

  const showInstallBanner =
    !isDesktopApp && !pwa.isInstalled && !bannerDismissed && !pwa.isModalOpen;
  const pendingCount = accessRequests.filter((r) => r.status === 'pending').length;
  const progressPercent = Math.round((currentStep / WORKFLOW_STEPS.length) * 100);

  return (
    <>
      {!accessDecision.hasFullControl ? (
        <WebAccessGate
          accessState={accessDecision.state}
          userEmail={user?.email || null}
          userDisplayName={user?.displayName || null}
          existingRequest={myRequest}
          isBusy={authBusy}
          errorMessage={authError}
          showRedirectFallback={showRedirectFallback}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleRedirectSignIn={handleGoogleRedirectSignIn}
          onSignOut={handleSignOut}
          onSubmitRequest={handleSubmitAccessRequest}
          onOpenInstall={pwa.openInstallModal}
          onRefreshAccess={() => evaluateUserAccess(user)}
        />
      ) : (
        <div className="min-h-screen bg-[#f4f7f5] dark:bg-[#0b1411] text-[#11211c] dark:text-[#ebf2ee] flex flex-col">
          {/* Strict 3-zone top bar */}
          <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#0d3b2e] text-white">
            <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
              {/* Zone 1: Single-line brand mark */}
              <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#d4a238] text-xs font-bold text-[#0e221b]">
                  O
                </span>
                <span className="font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0">
                  OtMag
                </span>
              </div>

              {/* Zone 2: Clean single-line navigation links */}
              <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-white/80">
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('workspace');
                    setCurrentStep(1);
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeView === 'workspace' && currentStep <= 4 ? 'text-white underline underline-offset-4' : ''
                  }`}
                >
                  Reports
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('workspace');
                    setCurrentStep(5);
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeView === 'workspace' && currentStep === 5 ? 'text-white underline underline-offset-4' : ''
                  }`}
                >
                  Performance
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('workspace');
                    setCurrentStep(7);
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeView === 'workspace' && currentStep >= 7 && currentStep <= 8 ? 'text-white underline underline-offset-4' : ''
                  }`}
                >
                  Lesson Notes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('workspace');
                    setCurrentStep(9);
                  }}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                    activeView === 'workspace' && currentStep === 9 ? 'text-white underline underline-offset-4' : ''
                  }`}
                >
                  Supervision
                </button>
                {accessDecision.isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveView('admin')}
                    className={`hover:text-white transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeView === 'admin' ? 'text-[#f0c766] underline underline-offset-4' : ''
                    }`}
                  >
                    Admin Access{pendingCount > 0 ? ` (${pendingCount})` : ''}
                  </button>
                )}
              </nav>

              {/* Zone 3: Single primary action */}
              <div className="flex items-center gap-2 shrink-0">
                {!pwa.isInstalled ? (
                  <button
                    type="button"
                    onClick={pwa.openInstallModal}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a238] px-3.5 py-1.5 text-xs font-semibold text-[#0e221b] hover:bg-[#c3922c] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    Install App
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(6)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a238] px-3.5 py-1.5 text-xs font-semibold text-[#0e221b] hover:bg-[#c3922c] transition-colors whitespace-nowrap shrink-0"
                  >
                    Print Reports
                  </button>
                )}
              </div>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-[1440px] flex-1">
            {/* Persistent Left Sidebar (Desktop) */}
            <aside className="no-print hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-[#dfe6e2] dark:border-[#1f322c] bg-white dark:bg-[#0f1a16] p-4">
              <div className="space-y-5">
                <div>
                  <p className="px-3 text-xs font-medium text-[#5c736b] dark:text-[#8ea69d]">
                    {config.className} · {config.term}
                  </p>
                  <div className="mt-2 h-1.5 rounded-full bg-[#e6ece9] dark:bg-[#1c2e28] overflow-hidden mx-3">
                    <div
                      className="h-full rounded-full bg-[#0d3b2e] dark:bg-[#d4a238] transition-all duration-200"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <nav aria-label="Report card workflow steps" className="space-y-0.5">
                  {WORKFLOW_STEPS.map((item) => {
                    const Icon = item.icon;
                    const active = activeView === 'workspace' && currentStep === item.step;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        onClick={() => {
                          setActiveView('workspace');
                          setCurrentStep(item.step);
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#e8f0ec] dark:bg-[#192c25] text-[#0d3b2e] dark:text-[#f0c766]'
                            : 'text-[#3f564e] dark:text-[#a8beb6] hover:bg-[#f2f6f4] dark:hover:bg-[#15241f]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.step}. {item.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {accessDecision.isAdmin && (
                  <div className="pt-3 border-t border-[#e8eeeb] dark:border-[#1f322c]">
                    <button
                      type="button"
                      onClick={() => setActiveView('admin')}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        activeView === 'admin'
                          ? 'bg-[#e8f0ec] dark:bg-[#192c25] text-[#0d3b2e] dark:text-[#f0c766]'
                          : 'text-[#3f564e] dark:text-[#a8beb6] hover:bg-[#f2f6f4] dark:hover:bg-[#15241f]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        <Shield className="h-4 w-4 shrink-0" />
                        Admin Access
                      </span>
                      {pendingCount > 0 && (
                        <span className="font-mono text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#e8eeeb] dark:border-[#1f322c] space-y-2 text-xs">
                <p className="px-3 text-[#5c736b] dark:text-[#8ea69d] truncate">
                  {isDesktopApp
                    ? 'Desktop mode · Full offline access'
                    : `${ROLE_LABELS[accessDecision.effectiveRole]} · ${user?.email || 'Verified'}`}
                </p>
                <div className="flex items-center gap-1 px-2">
                  <button
                    type="button"
                    onClick={() => setDarkMode((d) => !d)}
                    aria-label="Toggle color theme"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d5ded9] dark:border-[#243932] py-1.5 text-xs font-medium text-[#354c44] dark:text-[#c7d9d2] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25]"
                  >
                    {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                    {darkMode ? 'Light' : 'Dark'}
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      aria-label="Sign out"
                      className="inline-flex items-center justify-center rounded-lg border border-[#d5ded9] dark:border-[#243932] p-1.5 text-[#354c44] dark:text-[#c7d9d2] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
              {/* Compact Workspace Toolbar */}
              <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#4f665e] dark:text-[#98b1a8]">
                  <span className="font-semibold text-[#11211c] dark:text-white">
                    {activeView === 'admin'
                      ? 'Administration'
                      : `Step ${currentStep} of 9 · ${WORKFLOW_STEPS[currentStep - 1].label}`}
                  </span>
                  <span className="mx-2">·</span>
                  <span>
                    {isDesktopApp ? 'Desktop App · Offline ready' : 'Saved automatically'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="https://ot-mag.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0d3b2e]/25 dark:border-[#d4a238]/40 bg-white dark:bg-[#121f1b] px-3 py-1.5 text-xs font-semibold text-[#0d3b2e] dark:text-[#e4be63] hover:bg-[#eef3f0] dark:hover:bg-[#192b25] whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    Open ot-mag.vercel.app
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d5ded9] dark:border-[#243932] bg-white dark:bg-[#121f1b] px-3 py-1.5 text-xs font-medium text-[#354c44] dark:text-[#c7d9d2] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] whitespace-nowrap"
                  >
                    <FolderDown className="h-3.5 w-3.5" />
                    Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => restoreRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d5ded9] dark:border-[#243932] bg-white dark:bg-[#121f1b] px-3 py-1.5 text-xs font-medium text-[#354c44] dark:text-[#c7d9d2] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] whitespace-nowrap"
                  >
                    <FolderUp className="h-3.5 w-3.5" />
                    Restore
                  </button>
                  <input
                    ref={restoreRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleRestoreBackup(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => setDarkMode((d) => !d)}
                    aria-label="Switch theme"
                    className="lg:hidden rounded-lg border border-[#d5ded9] dark:border-[#243932] bg-white dark:bg-[#121f1b] p-1.5 text-[#354c44] dark:text-[#c7d9d2]"
                  >
                    {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {workspaceNotice && (
                <div
                  role="status"
                  className={`no-print mb-4 flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs font-medium ${
                    workspaceNotice.tone === 'success'
                      ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                      : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300'
                  }`}
                >
                  <span>{workspaceNotice.message}</span>
                  <button
                    type="button"
                    onClick={() => setWorkspaceNotice(null)}
                    className="underline underline-offset-2 shrink-0"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Mobile Horizontal Step Bar */}
              <div className="no-print lg:hidden mb-5 overflow-x-auto pb-1">
                <div className="flex items-center gap-1.5 min-w-max">
                  {WORKFLOW_STEPS.map((item) => {
                    const active = activeView === 'workspace' && currentStep === item.step;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        onClick={() => {
                          setActiveView('workspace');
                          setCurrentStep(item.step);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                          active
                            ? 'bg-[#0d3b2e] text-white'
                            : 'border border-[#d5ded9] dark:border-[#243932] bg-white dark:bg-[#121f1b] text-[#3f564e] dark:text-[#a8beb6]'
                        }`}
                      >
                        {item.step}. {item.label}
                      </button>
                    );
                  })}
                  {accessDecision.isAdmin && (
                    <button
                      type="button"
                      onClick={() => setActiveView('admin')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                        activeView === 'admin'
                          ? 'bg-[#d4a238] text-[#0e221b]'
                          : 'border border-[#d5ded9] dark:border-[#243932] bg-white dark:bg-[#121f1b] text-[#3f564e] dark:text-[#a8beb6]'
                      }`}
                    >
                      Admin Access
                    </button>
                  )}
                </div>
              </div>

              {activeView === 'admin' && accessDecision.isAdmin ? (
                <AdminAccessPanel
                  approvedUsers={approvedUsers}
                  accessRequests={accessRequests}
                  loading={adminDataLoading}
                  onAddUser={handleAdminAddUser}
                  onApproveRequest={handleApproveRequest}
                  onRejectRequest={handleRejectRequest}
                  onToggleSuspend={handleToggleSuspend}
                  onChangeRole={handleChangeRole}
                  onRemoveUser={handleRemoveUser}
                />
              ) : (
                <>
                  {currentStep === 1 && (
                    <StepClassSetup
                      config={config}
                      onChange={setConfig}
                      onNext={() => setCurrentStep(2)}
                    />
                  )}
                  {currentStep === 2 && (
                    <StepStudents
                      mode="names"
                      classNameLabel={config.className}
                      students={students}
                      attendanceTotalDays={config.attendanceTotalDays}
                      onAddStudent={handleAddStudent}
                      onUpdateStudent={handleUpdateStudent}
                      onDeleteStudent={handleDeleteStudent}
                      onLoadSample={() => setStudents(buildSampleStudents(config.level))}
                      onNext={() => setCurrentStep(3)}
                    />
                  )}
                  {currentStep === 3 && (
                    <StepStudents
                      mode="photos"
                      classNameLabel={config.className}
                      students={students}
                      attendanceTotalDays={config.attendanceTotalDays}
                      onAddStudent={handleAddStudent}
                      onUpdateStudent={handleUpdateStudent}
                      onDeleteStudent={handleDeleteStudent}
                      onLoadSample={() => setStudents(buildSampleStudents(config.level))}
                      onNext={() => setCurrentStep(4)}
                    />
                  )}
                  {currentStep === 4 && (
                    <StepScores
                      level={config.level}
                      students={students}
                      onUpdateScore={handleUpdateScore}
                      onNext={() => setCurrentStep(5)}
                    />
                  )}
                  {currentStep === 5 && (
                    <StepPerformance
                      config={config}
                      students={students}
                      onNext={() => setCurrentStep(6)}
                    />
                  )}
                  {currentStep === 6 && (
                    <StepReviewPrint
                      config={config}
                      students={students}
                      onNext={() => setCurrentStep(7)}
                    />
                  )}
                  {currentStep === 7 && (
                    <StepLessonNotes
                      mode="lesson"
                      config={config}
                      lessonNotes={lessonNotes}
                      exercises={exercises}
                      onAddLessonNote={(note) => setLessonNotes((prev) => [note, ...prev])}
                      onDeleteLessonNote={(id) =>
                        setLessonNotes((prev) => prev.filter((n) => n.id !== id))
                      }
                      onAddExercise={(ex) => setExercises((prev) => [ex, ...prev])}
                      onDeleteExercise={(id) =>
                        setExercises((prev) => prev.filter((x) => x.id !== id))
                      }
                      onNext={() => setCurrentStep(8)}
                    />
                  )}
                  {currentStep === 8 && (
                    <StepLessonNotes
                      mode="teaching"
                      config={config}
                      lessonNotes={lessonNotes}
                      exercises={exercises}
                      onAddLessonNote={(note) => setLessonNotes((prev) => [note, ...prev])}
                      onDeleteLessonNote={(id) =>
                        setLessonNotes((prev) => prev.filter((n) => n.id !== id))
                      }
                      onAddExercise={(ex) => setExercises((prev) => [ex, ...prev])}
                      onDeleteExercise={(id) =>
                        setExercises((prev) => prev.filter((x) => x.id !== id))
                      }
                      onNext={() => setCurrentStep(9)}
                    />
                  )}
                  {currentStep === 9 && (
                    <StepSubmitPortal
                      config={config}
                      effectiveRole={accessDecision.effectiveRole}
                      isDesktopApp={isDesktopApp}
                      isSignedIn={!!user}
                      submissions={submissions}
                      onSignIn={handleGoogleSignIn}
                      onSubmitOnline={handleSubmitOnline}
                      onAdvanceStatus={handleAdvanceStatus}
                    />
                  )}
                </>
              )}
            </main>
          </div>
        </div>
      )}

      {/* Install popup card (Phone & Laptop) */}
      <PWAInstallBanner
        visible={showInstallBanner}
        canNativeInstall={pwa.canNativeInstall}
        onInstallClick={handleBannerInstallClick}
        onDismiss={() => setBannerDismissed(true)}
      />

      {/* Full Install popup modal with Phone / Laptop guides & Install button */}
      <PWAInstallModal
        open={pwa.isModalOpen}
        initialPlatform={pwa.platform}
        canNativeInstall={pwa.canNativeInstall}
        isInstalled={pwa.isInstalled}
        onClose={pwa.closeInstallModal}
        onInstall={pwa.triggerNativeInstall}
      />

      {/* Real offline connectivity banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg no-print"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          Offline Mode — Changes are saved on this device.
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OtMagApp />
    </ErrorBoundary>
  );
}
