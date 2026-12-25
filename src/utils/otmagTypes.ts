export type SchoolLevel = 'Primary' | 'JHS';

export type PortalRole = 'teacher' | 'headteacher' | 'siso' | 'director' | 'admin';
export type RequestableRole = 'teacher' | 'headteacher' | 'siso' | 'director';

export type ApprovalStatus = 'approved' | 'suspended';
export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export type SubmissionStatus =
  | 'submitted_to_headteacher'
  | 'forwarded_to_siso'
  | 'forwarded_to_director'
  | 'endorsed'
  | 'returned';

export type WorkflowStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface SchoolConfig {
  schoolName: string;
  schoolNameLocked: boolean;
  level: SchoolLevel;
  className: string;
  term: string;
  academicYear: string;
  classTeacher: string;
  teacherContact: string;
  headteacherName: string;
  headteacherContact: string;
  schoolAddress: string;
  schoolEmail: string;
  digitalAddress: string;
  vacationDate: string;
  reopeningDate: string;
  logoDataUrl: string | null;
  signatureDataUrl: string | null;
  attendanceTotalDays: number;
}

export interface SubjectScore {
  classScore: number; // 0 - 50
  examScore: number;  // 0 - 50
}

export interface StudentRecord {
  id: string;
  fullName: string;
  gender: 'Male' | 'Female';
  photoDataUrl: string | null;
  attendanceDays: number;
  conduct: string;
  interest: string;
  teacherRemarks: string;
  scores: Record<string, SubjectScore>;
}

export interface LessonNote {
  id: string;
  week: string;
  subject: string;
  className: string;
  strand: string;
  subStrand: string;
  contentStandard: string;
  indicator: string;
  starter: string;
  mainActivity: string;
  plenary: string;
  createdAt: string;
}

export interface TeachingExercise {
  id: string;
  week: string;
  subject: string;
  className: string;
  title: string;
  exerciseType: 'Class Exercise' | 'Homework' | 'Group Project' | 'Quiz';
  maxScore: number;
  instructions: string;
  dueDate: string;
}

export interface ApprovedUserRecord {
  emailKey: string;
  email: string;
  displayName: string;
  role: PortalRole;
  schoolName: string;
  staffNumber: string;
  status: ApprovalStatus;
  addedByUid: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface AccessRequestRecord {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  staffNumber: string;
  schoolName: string;
  requestedRole: RequestableRole;
  reason: string;
  status: AccessRequestStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface LessonSubmissionRecord {
  id: string;
  authorUid: string;
  authorEmail: string;
  authorName: string;
  schoolName: string;
  className: string;
  subject: string;
  weekLabel: string;
  title: string;
  strand: string;
  notesSummary: string;
  status: SubmissionStatus;
  remarks: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface OtMagBackupData {
  version: number;
  exportedAt: string;
  config: SchoolConfig;
  students: StudentRecord[];
  lessonNotes: LessonNote[];
  exercises: TeachingExercise[];
}

export const LIMITS = {
  emailMin: 3,
  emailMax: 120,
  nameMin: 1,
  nameMax: 100,
  requestNameMin: 2,
  phoneMax: 30,
  staffNumberMax: 40,
  schoolNameMin: 2,
  schoolNameMax: 120,
  reasonMax: 300,
  classNameMax: 40,
  subjectMax: 60,
  weekLabelMax: 40,
  titleMin: 2,
  titleMax: 140,
  strandMax: 120,
  notesSummaryMax: 1000,
  remarksMax: 500,
  idRegex: /^[a-zA-Z0-9_-]{1,128}$/,
  emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export const ROLE_LABELS: Record<PortalRole, string> = {
  admin: 'Admin',
  teacher: 'Teacher',
  headteacher: 'Headteacher',
  siso: 'SISO',
  director: 'Director',
};

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  submitted_to_headteacher: 'With Headteacher',
  forwarded_to_siso: 'With SISO',
  forwarded_to_director: 'With Director',
  endorsed: 'Endorsed',
  returned: 'Returned for revision',
};
