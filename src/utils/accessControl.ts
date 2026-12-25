import {
  LIMITS,
  type AccessRequestStatus,
  type ApprovalStatus,
  type PortalRole,
  type RequestableRole,
} from './otmagTypes';
import type { RuntimeMode } from './runtimeEnv';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'danieloteng433@gmail.com';

export type AccessState =
  | 'desktop_full'
  | 'checking'
  | 'unauthenticated'
  | 'pending_approval'
  | 'request_rejected'
  | 'suspended'
  | 'approved_full'
  | 'admin_full';

export interface AccessEvaluationInput {
  runtimeMode: RuntimeMode;
  authReady: boolean;
  isSignedIn: boolean;
  email: string | null;
  emailVerified: boolean;
  isAdminRecordPresent: boolean;
  approvedStatus: ApprovalStatus | null;
  approvedRole: PortalRole | null;
  requestStatus: AccessRequestStatus | null;
}

export interface AccessDecision {
  state: AccessState;
  hasFullControl: boolean;
  isAdmin: boolean;
  effectiveRole: PortalRole;
  requiresAdminGate: boolean;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Deterministic alphanumeric/underscore/hyphen Firestore document key for an email.
 * Matches blueprint pattern: ^[a-zA-Z0-9_-]{1,128}$
 */
export function encodeEmailKey(email: string): string {
  const clean = normalizeEmail(email);
  const encoded = clean
    .replace(/@/g, '_at_')
    .replace(/\./g, '_dot_')
    .replace(/[^a-z0-9_-]/g, '_');
  return encoded.slice(0, 128);
}

export function resolveAccessDecision(input: AccessEvaluationInput): AccessDecision {
  // Desktop app / installed standalone mode bypasses the web admin gate completely.
  if (input.runtimeMode === 'desktop') {
    const isAdminDesktop =
      input.isSignedIn &&
      input.emailVerified &&
      (normalizeEmail(input.email || '') === BOOTSTRAPPED_ADMIN_EMAIL || input.isAdminRecordPresent);
    return {
      state: 'desktop_full',
      hasFullControl: true,
      isAdmin: isAdminDesktop,
      effectiveRole: isAdminDesktop ? 'admin' : (input.approvedRole || 'teacher'),
      requiresAdminGate: false,
    };
  }

  // Web browser mode requires Admin approval before full control.
  if (!input.authReady) {
    return {
      state: 'checking',
      hasFullControl: false,
      isAdmin: false,
      effectiveRole: 'teacher',
      requiresAdminGate: true,
    };
  }

  if (!input.isSignedIn || !input.email) {
    return {
      state: 'unauthenticated',
      hasFullControl: false,
      isAdmin: false,
      effectiveRole: 'teacher',
      requiresAdminGate: true,
    };
  }

  const normalized = normalizeEmail(input.email);
  const isAdminUser =
    input.emailVerified &&
    (normalized === BOOTSTRAPPED_ADMIN_EMAIL || input.isAdminRecordPresent);

  if (isAdminUser) {
    return {
      state: 'admin_full',
      hasFullControl: true,
      isAdmin: true,
      effectiveRole: 'admin',
      requiresAdminGate: true,
    };
  }

  if (input.approvedStatus === 'suspended') {
    return {
      state: 'suspended',
      hasFullControl: false,
      isAdmin: false,
      effectiveRole: input.approvedRole || 'teacher',
      requiresAdminGate: true,
    };
  }

  if (input.approvedStatus === 'approved' && input.approvedRole) {
    return {
      state: 'approved_full',
      hasFullControl: true,
      isAdmin: false,
      effectiveRole: input.approvedRole,
      requiresAdminGate: true,
    };
  }

  if (input.requestStatus === 'rejected') {
    return {
      state: 'request_rejected',
      hasFullControl: false,
      isAdmin: false,
      effectiveRole: 'teacher',
      requiresAdminGate: true,
    };
  }

  return {
    state: 'pending_approval',
    hasFullControl: false,
    isAdmin: false,
    effectiveRole: 'teacher',
    requiresAdminGate: true,
  };
}

export function validateApprovedUserInput(payload: {
  email: string;
  displayName: string;
  schoolName: string;
  staffNumber: string;
}): string | null {
  const email = normalizeEmail(payload.email);
  if (!LIMITS.emailRegex.test(email) || email.length < LIMITS.emailMin || email.length > LIMITS.emailMax) {
    return 'Enter a valid email address.';
  }
  const name = payload.displayName.trim();
  if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax) {
    return `Name must be between 1 and ${LIMITS.nameMax} characters.`;
  }
  if (payload.schoolName.trim().length > LIMITS.schoolNameMax) {
    return `School name cannot exceed ${LIMITS.schoolNameMax} characters.`;
  }
  if (payload.staffNumber.trim().length > LIMITS.staffNumberMax) {
    return `Staff number cannot exceed ${LIMITS.staffNumberMax} characters.`;
  }
  return null;
}

export function validateAccessRequestInput(payload: {
  displayName: string;
  phone: string;
  staffNumber: string;
  schoolName: string;
  requestedRole: RequestableRole;
  reason: string;
}): string | null {
  const name = payload.displayName.trim();
  if (name.length < LIMITS.requestNameMin || name.length > LIMITS.nameMax) {
    return `Full name must be between ${LIMITS.requestNameMin} and ${LIMITS.nameMax} characters.`;
  }
  const school = payload.schoolName.trim();
  if (school.length < LIMITS.schoolNameMin || school.length > LIMITS.schoolNameMax) {
    return `School name must be between ${LIMITS.schoolNameMin} and ${LIMITS.schoolNameMax} characters.`;
  }
  if (payload.phone.trim().length > LIMITS.phoneMax) {
    return `Telephone number cannot exceed ${LIMITS.phoneMax} characters.`;
  }
  if (payload.staffNumber.trim().length > LIMITS.staffNumberMax) {
    return `Staff number cannot exceed ${LIMITS.staffNumberMax} characters.`;
  }
  if (payload.reason.trim().length > LIMITS.reasonMax) {
    return `Note cannot exceed ${LIMITS.reasonMax} characters.`;
  }
  return null;
}

export function canReviewSubmissions(role: PortalRole): boolean {
  return role === 'admin' || role === 'headteacher' || role === 'siso' || role === 'director';
}
