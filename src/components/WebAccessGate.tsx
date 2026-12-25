import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Lock,
  LogOut,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  validateAccessRequestInput,
  type AccessState,
} from '../utils/accessControl';
import { formatFriendlyError } from '../utils/errorFormat';
import type { AccessRequestRecord, RequestableRole } from '../utils/otmagTypes';

interface WebAccessGateProps {
  accessState: AccessState;
  userEmail: string | null;
  userDisplayName: string | null;
  existingRequest: AccessRequestRecord | null;
  isBusy: boolean;
  errorMessage: string | null;
  showRedirectFallback?: boolean;
  onGoogleSignIn: () => Promise<void>;
  onGoogleRedirectSignIn?: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSubmitRequest: (payload: {
    displayName: string;
    phone: string;
    staffNumber: string;
    schoolName: string;
    requestedRole: RequestableRole;
    reason: string;
  }) => Promise<void>;
  onOpenInstall: () => void;
  onRefreshAccess: () => Promise<void>;
}

const DESK_IMAGE_URL = '/src/assets/images/otmag_school_desk_1798199031324.jpg';

export const WebAccessGate: React.FC<WebAccessGateProps> = ({
  accessState,
  userEmail,
  userDisplayName,
  existingRequest,
  isBusy,
  errorMessage,
  showRedirectFallback = false,
  onGoogleSignIn,
  onGoogleRedirectSignIn,
  onSignOut,
  onSubmitRequest,
  onOpenInstall,
  onRefreshAccess,
}) => {
  const [displayName, setDisplayName] = useState(existingRequest?.displayName || userDisplayName || '');
  const [phone, setPhone] = useState(existingRequest?.phone || '');
  const [staffNumber, setStaffNumber] = useState(existingRequest?.staffNumber || '');
  const [schoolName, setSchoolName] = useState(existingRequest?.schoolName || '');
  const [requestedRole, setRequestedRole] = useState<RequestableRole>(
    existingRequest?.requestedRole || 'teacher'
  );
  const [reason, setReason] = useState(existingRequest?.reason || '');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [checkNotice, setCheckNotice] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const hydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const nextKey = existingRequest
      ? `req:${existingRequest.uid}:${existingRequest.status}:${String(existingRequest.updatedAt || '')}`
      : userEmail
      ? `user:${userEmail}`
      : null;

    if (!nextKey || hydratedKeyRef.current === nextKey) return;
    hydratedKeyRef.current = nextKey;

    if (existingRequest) {
      setDisplayName(existingRequest.displayName || userDisplayName || '');
      setPhone(existingRequest.phone || '');
      setStaffNumber(existingRequest.staffNumber || '');
      setSchoolName(existingRequest.schoolName || '');
      setRequestedRole(existingRequest.requestedRole || 'teacher');
      setReason(existingRequest.reason || '');
    } else if (userDisplayName) {
      setDisplayName((prev) => prev || userDisplayName);
    }
  }, [existingRequest, userEmail, userDisplayName]);

  const handleCheckStatus = async () => {
    setFormError(null);
    setCheckNotice(null);
    setCheckingStatus(true);
    try {
      await onRefreshAccess();
      setCheckNotice(
        accessState === 'pending_approval'
          ? 'Still awaiting administrator approval. Please check back once your account is added.'
          : 'Access status refreshed.'
      );
    } catch (err) {
      setFormError(formatFriendlyError(err, 'Unable to check approval status.'));
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittedNotice(false);
    setCheckNotice(null);
    const validationErr = validateAccessRequestInput({
      displayName,
      phone,
      staffNumber,
      schoolName,
      requestedRole,
      reason,
    });
    if (validationErr) {
      setFormError(validationErr);
      return;
    }
    try {
      await onSubmitRequest({
        displayName: displayName.trim(),
        phone: phone.trim(),
        staffNumber: staffNumber.trim(),
        schoolName: schoolName.trim(),
        requestedRole,
        reason: reason.trim(),
      });
      setSubmittedNotice(true);
    } catch (err) {
      setFormError(formatFriendlyError(err, 'Unable to send access request.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] dark:bg-[#0b1411] text-[#11211c] dark:text-[#ebf2ee] flex flex-col">
      <header className="w-full border-b border-white/10 bg-[#0d3b2e] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d4a238] text-sm font-bold text-[#0d261d]">
              O
            </span>
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
              OtMag
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-white/80">
            <a href="#web-access" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Web Access
            </a>
            <a href="#supervision" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Supervision Chain
            </a>
            <a href="#support" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Contact Support
            </a>
          </nav>
          <button
            type="button"
            onClick={onOpenInstall}
            className="inline-flex items-center gap-2 rounded-lg bg-[#d4a238] px-4 py-2 text-sm font-semibold text-[#0e221b] hover:bg-[#c3922c] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 shrink-0" />
            Install App
          </button>
        </div>
      </header>

      <main id="web-access" className="flex-1 mx-auto w-full max-w-6xl px-6 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-7 sm:p-9">
            {accessState === 'checking' && (
              <div className="py-12">
                <div className="h-6 w-44 rounded bg-[#e8efeb] dark:bg-[#1c2e28] animate-pulse" />
                <div className="mt-4 h-10 w-3/4 rounded bg-[#e8efeb] dark:bg-[#1c2e28] animate-pulse" />
                <div className="mt-6 h-4 w-full rounded bg-[#eef3f0] dark:bg-[#172621] animate-pulse" />
                <div className="mt-2 h-4 w-2/3 rounded bg-[#eef3f0] dark:bg-[#172621] animate-pulse" />
              </div>
            )}

            {accessState === 'unauthenticated' && (
              <div>
                <p className="text-xs font-semibold text-[#0d3b2e] dark:text-[#d4a238]">
                  OtMag Report Card System · Web Portal
                </p>
                <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0d241c] dark:text-white leading-tight">
                  Admin-approved access for full website control
                </h1>
                <p className="mt-4 text-base text-[#496058] dark:text-[#a8beb6] max-w-xl leading-relaxed">
                  Sign in with your Google account to request access to OtMag on the web. An administrator must add your account before report editing, printing, and submission controls unlock. Installed desktop app users keep immediate offline-first access.
                </p>

                {errorMessage && (
                  <div className="mt-5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300 space-y-2.5">
                    <p>{formatFriendlyError(errorMessage)}</p>
                    {showRedirectFallback && onGoogleRedirectSignIn && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={onGoogleRedirectSignIn}
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-300 dark:border-red-800 bg-white dark:bg-[#1a1010] px-3 py-1.5 text-xs font-semibold text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-950/60 disabled:opacity-60 transition-colors"
                      >
                        Try redirect sign-in instead
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-7 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onGoogleSignIn}
                    className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#0d3b2e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#134e3e] disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    {isBusy ? 'Signing in...' : 'Sign in with Google'}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenInstall}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-5 py-3 text-sm font-medium text-[#17352b] dark:text-[#dceae4] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] transition-colors whitespace-nowrap"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    Install on Phone or Laptop
                  </button>
                </div>

                <div className="mt-9 pt-6 border-t border-[#e8eeeb] dark:border-[#1f322c] grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                  <div>
                    <p className="font-semibold text-[#11211c] dark:text-white flex items-center gap-2">
                      <Lock className="h-4 w-4 text-[#0d3b2e] dark:text-[#d4a238]" />
                      Web &amp; Installed App Access
                    </p>
                    <p className="mt-1.5 text-[#4d645c] dark:text-[#9eb5ad] leading-relaxed">
                      When opening the portal on phone or laptop, an administrator must add your account before full website controls and OtMag links unlock.
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#11211c] dark:text-white flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0d3b2e] dark:text-[#d4a238]" />
                      Native Desktop App
                    </p>
                    <p className="mt-1.5 text-[#4d645c] dark:text-[#9eb5ad] leading-relaxed">
                      The standalone Electron/Tauri desktop executable skips this web gate so schools can continue working offline right away.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {accessState === 'pending_approval' && (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      Waiting for Admin Approval
                    </p>
                    <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0d241c] dark:text-white">
                      Your account is not yet authorized
                    </h1>
                    <p className="mt-2 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
                      Signed in as <strong className="text-[#11211c] dark:text-white">{userEmail}</strong>. Submit your details below so the administrator can add you and unlock full website control.
                    </p>
                  </div>
                </div>

                {existingRequest && (
                  <div className="mt-5 rounded-xl border border-[#dfe6e2] dark:border-[#243932] bg-[#f7faf8] dark:bg-[#0e1915] p-4 text-sm">
                    <p className="font-semibold text-[#11211c] dark:text-white">
                      Request received — awaiting review
                    </p>
                    <p className="mt-1 text-[#4a5f58] dark:text-[#a8beb6]">
                      {existingRequest.schoolName} · {existingRequest.requestedRole.toUpperCase()}
                      {existingRequest.staffNumber ? ` · ${existingRequest.staffNumber}` : ''}
                    </p>
                  </div>
                )}

                {submittedNotice && (
                  <div className="mt-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
                    Your access request has been sent to the administrator.
                  </div>
                )}

                {checkNotice && (
                  <div className="mt-4 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                    {checkNotice}
                  </div>
                )}

                {(formError || errorMessage) && (
                  <p className="mt-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300">
                    {formatFriendlyError(formError || errorMessage)}
                  </p>
                )}

                <form onSubmit={handleRequestSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="req-name" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                      Full Name
                    </label>
                    <input
                      id="req-name"
                      type="text"
                      required
                      maxLength={100}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Kwame Mensah"
                      className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="req-school" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                      School Name
                    </label>
                    <input
                      id="req-school"
                      type="text"
                      required
                      maxLength={120}
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="e.g. Unity Basic School"
                      className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="req-phone" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                      Telephone Number
                    </label>
                    <input
                      id="req-phone"
                      type="tel"
                      maxLength={30}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 0247029455"
                      className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="req-staff" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                      Staff Number (optional)
                    </label>
                    <input
                      id="req-staff"
                      type="text"
                      maxLength={40}
                      value={staffNumber}
                      onChange={(e) => setStaffNumber(e.target.value)}
                      placeholder="e.g. GES-1024"
                      className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="req-role" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                      Requested Role
                    </label>
                    <select
                      id="req-role"
                      value={requestedRole}
                      onChange={(e) => setRequestedRole(e.target.value as RequestableRole)}
                      className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
                    >
                      <option value="teacher">Teacher — Report cards &amp; lesson notes</option>
                      <option value="headteacher">Headteacher — Review notes &amp; forward to SISO</option>
                      <option value="siso">SISO — Inspect school submissions</option>
                      <option value="director">Director — Final oversight &amp; endorsement</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="req-reason" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                      Note for Admin (optional)
                    </label>
                    <textarea
                      id="req-reason"
                      rows={2}
                      maxLength={300}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Class assigned or circuit details"
                      className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none resize-none"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {existingRequest ? 'Update Access Request' : 'Request Admin Approval'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || checkingStatus}
                      onClick={handleCheckStatus}
                      className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-4 py-2.5 text-sm font-medium text-[#17352b] dark:text-[#dceae4] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {checkingStatus ? 'Checking...' : 'Check Approval Status'}
                    </button>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-[#4d645c] dark:text-[#9eb5ad] hover:bg-[#eef3f0] dark:hover:bg-[#192b25] transition-colors whitespace-nowrap"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </form>
              </div>
            )}

            {(accessState === 'suspended' || accessState === 'request_rejected') && (
              <div>
                <p className="text-xs font-semibold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                  <XCircle className="h-4 w-4" />
                  {accessState === 'suspended' ? 'Account Suspended' : 'Access Request Declined'}
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0d241c] dark:text-white">
                  {accessState === 'suspended'
                    ? 'Your web access has been paused by an administrator'
                    : 'Your web access request was not approved'}
                </h1>
                <p className="mt-3 text-sm text-[#4a5f58] dark:text-[#a8beb6] max-w-lg leading-relaxed">
                  Signed in as <strong>{userEmail}</strong>. Please contact the OtMag administrator on{' '}
                  <span className="tabular-nums font-medium">0247029455</span> or{' '}
                  <span className="tabular-nums font-medium">0541128244</span> to restore or review your access.
                </p>
                {checkNotice && (
                  <div className="mt-4 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                    {checkNotice}
                  </div>
                )}
                {formError && (
                  <p className="mt-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300">
                    {formatFriendlyError(formError)}
                  </p>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={handleCheckStatus}
                    className="rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] disabled:opacity-60 transition-colors"
                  >
                    {checkingStatus ? 'Checking...' : 'Recheck Access'}
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-4 py-2.5 text-sm font-medium text-[#17352b] dark:text-[#dceae4] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-[#dfe6e2] dark:border-[#22362f] bg-[#0d3b2e] min-h-[340px] flex flex-col justify-end">
            <img
              src={DESK_IMAGE_URL}
              alt="Organized school headteacher desk with report card folders"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08241c]/95 via-[#08241c]/55 to-transparent" />
            <div id="supervision" className="relative z-10 p-7 text-white">
              <p className="text-xs font-medium text-[#e4be63]">
                Submission &amp; Supervision Chain
              </p>
              <ol className="mt-3 space-y-2.5 text-sm text-white/90">
                <li className="flex gap-3">
                  <span className="tabular-nums font-semibold text-[#e4be63]">01</span>
                  <span><strong>Teacher</strong> prepares report cards, scores, and weekly lesson notes.</span>
                </li>
                <li className="flex gap-3">
                  <span className="tabular-nums font-semibold text-[#e4be63]">02</span>
                  <span><strong>Headteacher</strong> reviews submitted notes and adds remarks.</span>
                </li>
                <li className="flex gap-3">
                  <span className="tabular-nums font-semibold text-[#e4be63]">03</span>
                  <span><strong>SISO</strong> inspects school submissions and forwards dossiers.</span>
                </li>
                <li className="flex gap-3">
                  <span className="tabular-nums font-semibold text-[#e4be63]">04</span>
                  <span><strong>Director</strong> completes oversight and grants final endorsement.</span>
                </li>
              </ol>
            </div>
          </aside>
        </div>
      </main>

      <footer id="support" className="border-t border-[#dfe6e2] dark:border-[#1f322c] bg-white dark:bg-[#0f1a16]">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-6 py-4 text-xs text-[#4f665e] dark:text-[#96ada4]">
          <p>OtMag Report Card System · Offline-first desktop &amp; managed web portal</p>
          <p className="tabular-nums">Support: 0247029455 / 0541128244</p>
        </div>
      </footer>
    </div>
  );
};
