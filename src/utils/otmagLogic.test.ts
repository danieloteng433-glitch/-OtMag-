import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  encodeEmailKey,
  resolveAccessDecision,
  validateAccessRequestInput,
  validateApprovedUserInput,
} from './accessControl';
import { resolveRuntimeMode } from './runtimeEnv';
import { formatFriendlyError } from './errorFormat';
import {
  calculateGrade,
  calculateSubjectPerformance,
  clampScore,
  formatOrdinal,
  getSubjectsForLevel,
  rankStudents,
} from './grading';

test('only native desktop app bypasses the admin gate; web and installed PWA require approval', () => {
  const pwaStandaloneResult = resolveRuntimeMode({
    isDisplayModeStandalone: true,
    isWindowControlsOverlay: false,
    isNavigatorStandalone: true,
    hasDesktopBridgeFlag: false,
    userAgent: 'Mozilla/5.0 Chrome/120.0 Safari/537.36',
  });
  assert.equal(pwaStandaloneResult, 'web');

  const bridgeResult = resolveRuntimeMode({
    isDisplayModeStandalone: false,
    isWindowControlsOverlay: false,
    isNavigatorStandalone: false,
    hasDesktopBridgeFlag: true,
    userAgent: 'Mozilla/5.0',
  });
  assert.equal(bridgeResult, 'desktop');

  const electronResult = resolveRuntimeMode({
    isDisplayModeStandalone: false,
    isWindowControlsOverlay: false,
    isNavigatorStandalone: false,
    hasDesktopBridgeFlag: false,
    userAgent: 'Mozilla/5.0 Electron/29.0',
  });
  assert.equal(electronResult, 'desktop');

  const webResult = resolveRuntimeMode({
    isDisplayModeStandalone: false,
    isWindowControlsOverlay: false,
    isNavigatorStandalone: false,
    hasDesktopBridgeFlag: false,
    userAgent: 'Mozilla/5.0 Chrome/120.0 Safari/537.36',
  });
  assert.equal(webResult, 'web');

  const desktopAccess = resolveAccessDecision({
    runtimeMode: 'desktop',
    authReady: true,
    isSignedIn: false,
    email: null,
    emailVerified: false,
    isAdminRecordPresent: false,
    approvedStatus: null,
    approvedRole: null,
    requestStatus: null,
  });
  assert.equal(desktopAccess.state, 'desktop_full');
  assert.equal(desktopAccess.hasFullControl, true);
  assert.equal(desktopAccess.requiresAdminGate, false);
});

test('web mode blocks full control until admin approves the user', () => {
  const unauth = resolveAccessDecision({
    runtimeMode: 'web',
    authReady: true,
    isSignedIn: false,
    email: null,
    emailVerified: false,
    isAdminRecordPresent: false,
    approvedStatus: null,
    approvedRole: null,
    requestStatus: null,
  });
  assert.equal(unauth.state, 'unauthenticated');
  assert.equal(unauth.hasFullControl, false);

  const pending = resolveAccessDecision({
    runtimeMode: 'web',
    authReady: true,
    isSignedIn: true,
    email: 'teacher@school.edu.gh',
    emailVerified: true,
    isAdminRecordPresent: false,
    approvedStatus: null,
    approvedRole: null,
    requestStatus: 'pending',
  });
  assert.equal(pending.state, 'pending_approval');
  assert.equal(pending.hasFullControl, false);

  const spoofedAdmin = resolveAccessDecision({
    runtimeMode: 'web',
    authReady: true,
    isSignedIn: true,
    email: BOOTSTRAPPED_ADMIN_EMAIL,
    emailVerified: false,
    isAdminRecordPresent: false,
    approvedStatus: null,
    approvedRole: null,
    requestStatus: null,
  });
  assert.equal(spoofedAdmin.isAdmin, false);
  assert.equal(spoofedAdmin.hasFullControl, false);

  const verifiedAdmin = resolveAccessDecision({
    runtimeMode: 'web',
    authReady: true,
    isSignedIn: true,
    email: BOOTSTRAPPED_ADMIN_EMAIL,
    emailVerified: true,
    isAdminRecordPresent: false,
    approvedStatus: null,
    approvedRole: null,
    requestStatus: null,
  });
  assert.equal(verifiedAdmin.state, 'admin_full');
  assert.equal(verifiedAdmin.isAdmin, true);
  assert.equal(verifiedAdmin.hasFullControl, true);

  const approvedTeacher = resolveAccessDecision({
    runtimeMode: 'web',
    authReady: true,
    isSignedIn: true,
    email: 'teacher@school.edu.gh',
    emailVerified: true,
    isAdminRecordPresent: false,
    approvedStatus: 'approved',
    approvedRole: 'teacher',
    requestStatus: 'approved',
  });
  assert.equal(approvedTeacher.state, 'approved_full');
  assert.equal(approvedTeacher.hasFullControl, true);
  assert.equal(approvedTeacher.effectiveRole, 'teacher');

  const suspended = resolveAccessDecision({
    runtimeMode: 'web',
    authReady: true,
    isSignedIn: true,
    email: 'teacher@school.edu.gh',
    emailVerified: true,
    isAdminRecordPresent: false,
    approvedStatus: 'suspended',
    approvedRole: 'teacher',
    requestStatus: 'approved',
  });
  assert.equal(suspended.state, 'suspended');
  assert.equal(suspended.hasFullControl, false);
});

test('email encoding and validation adhere to Firestore blueprint rules', () => {
  const key = encodeEmailKey('Teacher.One@OtMag.edu.gh');
  assert.match(key, /^[a-zA-Z0-9_-]{1,128}$/);
  assert.equal(key, 'teacher_dot_one_at_otmag_dot_edu_dot_gh');

  assert.notEqual(
    validateApprovedUserInput({
      email: 'bad-email',
      displayName: 'Test',
      schoolName: 'School',
      staffNumber: '123',
    }),
    null
  );
  assert.equal(
    validateApprovedUserInput({
      email: 'valid@example.com',
      displayName: 'Kwame Mensah',
      schoolName: 'OtMag Basic',
      staffNumber: 'GES-1001',
    }),
    null
  );

  assert.notEqual(
    validateAccessRequestInput({
      displayName: 'A',
      phone: '0247029455',
      staffNumber: 'GES-1',
      schoolName: 'X',
      requestedRole: 'teacher',
      reason: '',
    }),
    null
  );
});

test('grading, ordinals, ranking, and subject performance compute accurately', () => {
  assert.equal(clampScore(65, 50), 50);
  assert.equal(clampScore(-4, 50), 0);
  assert.equal(calculateGrade(88).label, 'A1');
  assert.equal(calculateGrade(72).label, 'B2');
  assert.equal(calculateGrade(50).label, 'C6');
  assert.equal(calculateGrade(25).label, 'F9');

  assert.equal(formatOrdinal(1), '1st');
  assert.equal(formatOrdinal(2), '2nd');
  assert.equal(formatOrdinal(3), '3rd');
  assert.equal(formatOrdinal(11), '11th');
  assert.equal(formatOrdinal(22), '22nd');

  const subjects = getSubjectsForLevel('Primary');
  const ranked = rankStudents(
    [
      {
        id: '1',
        fullName: 'Student A',
        gender: 'Female',
        photoDataUrl: null,
        attendanceDays: 60,
        conduct: '',
        interest: '',
        teacherRemarks: '',
        scores: { 'English Language': { classScore: 30, examScore: 30 } },
      },
      {
        id: '2',
        fullName: 'Student B',
        gender: 'Male',
        photoDataUrl: null,
        attendanceDays: 62,
        conduct: '',
        interest: '',
        teacherRemarks: '',
        scores: { 'English Language': { classScore: 45, examScore: 45 } },
      },
    ],
    subjects
  );
  assert.equal(ranked[0].student.id, '2');
  assert.equal(ranked[0].position, 1);
  assert.equal(ranked[1].position, 2);

  const perf = calculateSubjectPerformance(
    ranked.map((r) => r.student),
    ['English Language']
  );
  assert.equal(perf[0].average, 75);
  assert.equal(perf[0].highest, 90);
  assert.equal(perf[0].lowest, 60);
  assert.equal(perf[0].passRate, 100);
});

test('formatFriendlyError turns structured Firestore JSON and auth errors into clean text', () => {
  const jsonErr = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      operationType: 'update',
      path: 'approvedUsers/test',
    })
  );
  assert.equal(
    formatFriendlyError(jsonErr),
    'You do not have permission to perform this action. Please contact an administrator.'
  );

  assert.equal(
    formatFriendlyError(new Error('Firebase: Error (auth/popup-closed-by-user).')),
    'Sign-in popup was closed before completing sign-in. Use the redirect sign-in option below if popups keep closing.'
  );

  assert.equal(
    formatFriendlyError(new Error('Firebase: Error (auth/cancelled-popup-request).')),
    'A previous sign-in window was cancelled. Please click Sign in with Google again.'
  );

  assert.equal(
    formatFriendlyError(new Error('Quota exceeded for free tier database.')),
    'Daily database quota has been reached. Please try again after midnight Pacific.'
  );

  assert.equal(
    formatFriendlyError(new Error('Custom readable message')),
    'Custom readable message'
  );

  assert.equal(formatFriendlyError(null, 'Fallback message'), 'Fallback message');
});
