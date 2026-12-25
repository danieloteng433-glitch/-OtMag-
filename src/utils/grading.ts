import type {
  SchoolConfig,
  SchoolLevel,
  StudentRecord,
  SubjectScore,
} from './otmagTypes';

export const PRIMARY_CLASSES = [
  'Basic 1',
  'Basic 2',
  'Basic 3',
  'Basic 4',
  'Basic 5',
  'Basic 6',
] as const;

export const JHS_CLASSES = ['JHS 1', 'JHS 2', 'JHS 3'] as const;

export const TERMS = ['First Term', 'Second Term', 'Third Term'] as const;

export const PRIMARY_SUBJECTS = [
  'English Language',
  'Mathematics',
  'Science',
  'RME',
  'History',
  'Creative Arts',
  'Twi',
  'Computing',
] as const;

export const JHS_SUBJECTS = [
  'English Language',
  'Mathematics',
  'Integrated Science',
  'Social Studies',
  'RME',
  'Career Technology',
  'Creative Arts & Design',
  'Computing',
  'Ghanaian Language (Twi)',
] as const;

export function getSubjectsForLevel(level: SchoolLevel): readonly string[] {
  return level === 'JHS' ? JHS_SUBJECTS : PRIMARY_SUBJECTS;
}

export function getClassesForLevel(level: SchoolLevel): readonly string[] {
  return level === 'JHS' ? JHS_CLASSES : PRIMARY_CLASSES;
}

export function clampScore(value: number, max = 50): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.round(value)));
}

export function getTotalScore(score?: SubjectScore): number {
  if (!score) return 0;
  return clampScore(score.classScore, 50) + clampScore(score.examScore, 50);
}

export interface GradeResult {
  grade: number;
  label: string;
  remark: string;
}

/**
 * Standard Ghanaian 1-9 grading scale mapped to 0-100 total score.
 */
export function calculateGrade(total: number): GradeResult {
  const score = Math.max(0, Math.min(100, Math.round(total)));
  if (score >= 80) return { grade: 1, label: 'A1', remark: 'Highest' };
  if (score >= 70) return { grade: 2, label: 'B2', remark: 'Higher' };
  if (score >= 65) return { grade: 3, label: 'B3', remark: 'High' };
  if (score >= 60) return { grade: 4, label: 'C4', remark: 'High Average' };
  if (score >= 55) return { grade: 5, label: 'C5', remark: 'Average' };
  if (score >= 50) return { grade: 6, label: 'C6', remark: 'Low Average' };
  if (score >= 45) return { grade: 7, label: 'D7', remark: 'Low' };
  if (score >= 40) return { grade: 8, label: 'E8', remark: 'Lower' };
  return { grade: 9, label: 'F9', remark: 'Lowest' };
}

export interface RankedStudent {
  student: StudentRecord;
  totalScore: number;
  averageScore: number;
  aggregate: number;
  position: number;
  positionLabel: string;
}

export function formatOrdinal(position: number): string {
  const mod100 = position % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${position}th`;
  switch (position % 10) {
    case 1:
      return `${position}st`;
    case 2:
      return `${position}nd`;
    case 3:
      return `${position}rd`;
    default:
      return `${position}th`;
  }
}

export function rankStudents(
  students: StudentRecord[],
  subjects: readonly string[]
): RankedStudent[] {
  const subjectCount = Math.max(1, subjects.length);

  const computed = students.map((student) => {
    const totals = subjects.map((sub) => getTotalScore(student.scores[sub]));
    const totalScore = totals.reduce((acc, n) => acc + n, 0);
    const averageScore = Number((totalScore / subjectCount).toFixed(1));
    const grades = totals
      .map((t) => calculateGrade(t).grade)
      .sort((a, b) => a - b);
    const aggregate = grades.slice(0, Math.min(6, grades.length)).reduce((acc, g) => acc + g, 0);
    return {
      student,
      totalScore,
      averageScore,
      aggregate,
    };
  });

  computed.sort((a, b) => b.totalScore - a.totalScore || a.student.fullName.localeCompare(b.student.fullName));

  let currentRank = 1;
  return computed.map((item, idx) => {
    if (idx > 0 && item.totalScore < computed[idx - 1].totalScore) {
      currentRank = idx + 1;
    }
    return {
      ...item,
      position: currentRank,
      positionLabel: formatOrdinal(currentRank),
    };
  });
}

export interface SubjectPerformance {
  subject: string;
  average: number;
  highest: number;
  lowest: number;
  passCount: number;
  totalCount: number;
  passRate: number;
}

export function calculateSubjectPerformance(
  students: StudentRecord[],
  subjects: readonly string[]
): SubjectPerformance[] {
  if (students.length === 0) {
    return subjects.map((subject) => ({
      subject,
      average: 0,
      highest: 0,
      lowest: 0,
      passCount: 0,
      totalCount: 0,
      passRate: 0,
    }));
  }

  return subjects.map((subject) => {
    const totals = students.map((s) => getTotalScore(s.scores[subject]));
    const sum = totals.reduce((a, b) => a + b, 0);
    const passCount = totals.filter((t) => t >= 50).length;
    return {
      subject,
      average: Number((sum / students.length).toFixed(1)),
      highest: Math.max(...totals),
      lowest: Math.min(...totals),
      passCount,
      totalCount: students.length,
      passRate: Math.round((passCount / students.length) * 100),
    };
  });
}

export function createDefaultConfig(): SchoolConfig {
  return {
    schoolName: 'OtMag Demonstration Basic School',
    schoolNameLocked: false,
    level: 'Primary',
    className: 'Basic 3',
    term: 'First Term',
    academicYear: '2026–2027',
    classTeacher: '',
    teacherContact: '',
    headteacherName: '',
    headteacherContact: '',
    schoolAddress: '',
    schoolEmail: '',
    digitalAddress: '',
    vacationDate: '',
    reopeningDate: '',
    logoDataUrl: null,
    signatureDataUrl: null,
    attendanceTotalDays: 65,
  };
}

export function buildSampleStudents(level: SchoolLevel): StudentRecord[] {
  const subjects = getSubjectsForLevel(level);
  const profiles: Array<{
    id: string;
    fullName: string;
    gender: 'Male' | 'Female';
    attendanceDays: number;
    conduct: string;
    interest: string;
    teacherRemarks: string;
    base: number;
  }> = [
    {
      id: 'stu-1',
      fullName: 'Abigail Mensah',
      gender: 'Female',
      attendanceDays: 64,
      conduct: 'Respectful and punctual',
      interest: 'Reading and Mathematics',
      teacherRemarks: 'Consistently strong class participation. Keep it up.',
      base: 42,
    },
    {
      id: 'stu-2',
      fullName: 'Kwame Boateng',
      gender: 'Male',
      attendanceDays: 61,
      conduct: 'Cooperative and attentive',
      interest: 'Science and Computing',
      teacherRemarks: 'Shows great curiosity during practical lessons.',
      base: 38,
    },
    {
      id: 'stu-3',
      fullName: 'Esi Ofori',
      gender: 'Female',
      attendanceDays: 63,
      conduct: 'Calm and helpful',
      interest: 'Creative Arts and Story Writing',
      teacherRemarks: 'Very creative learner; continue practicing mental maths.',
      base: 34,
    },
    {
      id: 'stu-4',
      fullName: 'Yaw Asante',
      gender: 'Male',
      attendanceDays: 58,
      conduct: 'Energetic, needs gentle focus',
      interest: 'Football and History',
      teacherRemarks: 'Capable of higher marks with steadier revision habits.',
      base: 29,
    },
    {
      id: 'stu-5',
      fullName: 'Ama Owusu',
      gender: 'Female',
      attendanceDays: 65,
      conduct: 'Exemplary leadership',
      interest: 'Debate and Science',
      teacherRemarks: 'Top attendance and dependable class prefect.',
      base: 45,
    },
  ];

  return profiles.map((p, pIdx) => {
    const scores: Record<string, SubjectScore> = {};
    subjects.forEach((subject, sIdx) => {
      const offset = ((pIdx * 3 + sIdx * 5) % 9) - 4;
      scores[subject] = {
        classScore: clampScore(p.base + offset, 50),
        examScore: clampScore(p.base - 1 + ((pIdx + sIdx * 7) % 10) - 3, 50),
      };
    });
    return {
      id: p.id,
      fullName: p.fullName,
      gender: p.gender,
      photoDataUrl: null,
      attendanceDays: p.attendanceDays,
      conduct: p.conduct,
      interest: p.interest,
      teacherRemarks: p.teacherRemarks,
      scores,
    };
  });
}
