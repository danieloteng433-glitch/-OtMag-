import React, { useState } from 'react';
import { Send, ShieldCheck } from 'lucide-react';
import { canReviewSubmissions } from '../../utils/accessControl';
import { formatFriendlyError } from '../../utils/errorFormat';
import { getSubjectsForLevel } from '../../utils/grading';
import {
  LIMITS,
  ROLE_LABELS,
  SUBMISSION_STATUS_LABELS,
  type LessonSubmissionRecord,
  type PortalRole,
  type SchoolConfig,
  type SubmissionStatus,
} from '../../utils/otmagTypes';

interface StepSubmitPortalProps {
  config: SchoolConfig;
  effectiveRole: PortalRole;
  isDesktopApp: boolean;
  isSignedIn: boolean;
  submissions: LessonSubmissionRecord[];
  onSignIn: () => Promise<void>;
  onSubmitOnline: (payload: {
    subject: string;
    weekLabel: string;
    title: string;
    strand: string;
    notesSummary: string;
  }) => Promise<void>;
  onAdvanceStatus: (
    submission: LessonSubmissionRecord,
    nextStatus: SubmissionStatus,
    remarks: string
  ) => Promise<void>;
}

export const StepSubmitPortal: React.FC<StepSubmitPortalProps> = ({
  config,
  effectiveRole,
  isDesktopApp,
  isSignedIn,
  submissions,
  onSignIn,
  onSubmitOnline,
  onAdvanceStatus,
}) => {
  const subjects = getSubjectsForLevel(config.level);
  const [subject, setSubject] = useState<string>(subjects[0]);
  const activeSubject = subjects.includes(subject) ? subject : subjects[0];
  const [weekLabel, setWeekLabel] = useState('Week 1');
  const [title, setTitle] = useState('');
  const [strand, setStrand] = useState('');
  const [notesSummary, setNotesSummary] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [queueFeedback, setQueueFeedback] = useState<string | null>(null);

  const canReview = canReviewSubmissions(effectiveRole);

  const handleStatusChange = async (
    sub: LessonSubmissionRecord,
    nextStatus: SubmissionStatus,
    remarks: string
  ) => {
    setQueueError(null);
    setQueueFeedback(null);
    setActionBusyId(sub.id);
    try {
      await onAdvanceStatus(sub, nextStatus, remarks);
      setRemarkDrafts((prev) => ({ ...prev, [sub.id]: '' }));
      setQueueFeedback(`Updated "${sub.title}" to ${SUBMISSION_STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      setQueueError(formatFriendlyError(err, 'Unable to update submission status.'));
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (title.trim().length < LIMITS.titleMin) {
      setError('Enter a clear lesson note title.');
      return;
    }
    if (!notesSummary.trim()) {
      setError('Enter a summary of the lesson note or exercises.');
      return;
    }
    setBusy(true);
    try {
      await onSubmitOnline({
        subject: activeSubject,
        weekLabel,
        title: title.trim(),
        strand: strand.trim(),
        notesSummary: notesSummary.trim(),
      });
      setTitle('');
      setStrand('');
      setNotesSummary('');
      setFeedback('Submitted online to the Headteacher queue.');
    } catch (err) {
      setError(formatFriendlyError(err, 'Unable to submit online.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
          Submit Note &amp; Supervision Portal
        </h2>
        <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
          Current role: <strong className="text-[#0d241c] dark:text-white">{ROLE_LABELS[effectiveRole]}</strong> ·{' '}
          {isDesktopApp ? 'Desktop offline-first mode' : 'Managed web portal'}
        </p>
      </div>

      {!isSignedIn ? (
        <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-8">
          <h3 className="text-lg font-semibold text-[#0d241c] dark:text-white">
            Sign in to submit online
          </h3>
          <p className="mt-2 text-sm text-[#4a5f58] dark:text-[#a8beb6] max-w-xl">
            Desktop app users can prepare report cards, scores, and lesson notes offline anytime. Sign in with Google when you are ready to submit notes online to your Headteacher, SISO, or Director.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e]"
          >
            <ShieldCheck className="h-4 w-4" />
            Sign in with Google
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-6">
            <h3 className="text-base font-semibold text-[#0d241c] dark:text-white">
              Submit weekly dossier
            </h3>
            <p className="mt-1 text-xs text-[#4f665e] dark:text-[#98b1a8]">
              Routes directly to Headteacher → SISO → Director.
            </p>

            {error && (
              <p className="mt-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-800 dark:text-red-300">
                {error}
              </p>
            )}
            {feedback && (
              <p className="mt-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
                {feedback}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sub-week" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                    Week
                  </label>
                  <select
                    id="sub-week"
                    value={weekLabel}
                    onChange={(e) => setWeekLabel(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                  >
                    {Array.from({ length: 12 }, (_, i) => `Week ${i + 1}`).map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sub-subject" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                    Subject
                  </label>
                  <select
                    id="sub-subject"
                    value={activeSubject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                  >
                    {subjects.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="sub-title" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Lesson note title
                </label>
                <input
                  id="sub-title"
                  type="text"
                  required
                  maxLength={LIMITS.titleMax}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Week 1 Fractions & Decimals"
                  className="mt-1 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="sub-strand" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Strand (optional)
                </label>
                <input
                  id="sub-strand"
                  type="text"
                  maxLength={LIMITS.strandMax}
                  value={strand}
                  onChange={(e) => setStrand(e.target.value)}
                  placeholder="Curriculum strand"
                  className="mt-1 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="sub-summary" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Summary &amp; exercises included
                </label>
                <textarea
                  id="sub-summary"
                  rows={4}
                  required
                  maxLength={LIMITS.notesSummaryMax}
                  value={notesSummary}
                  onChange={(e) => setNotesSummary(e.target.value)}
                  placeholder="Key indicators covered and linked class exercises"
                  className="mt-1 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0d3b2e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {busy ? 'Submitting...' : 'Submit to Headteacher'}
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] overflow-hidden">
            <div className="border-b border-[#e6ece9] dark:border-[#1f322c] px-6 py-4">
              <h3 className="text-base font-semibold text-[#0d241c] dark:text-white">
                {canReview ? 'Supervision review queue' : 'Your submissions'}
              </h3>
            </div>
            {queueError && (
              <p
                role="alert"
                className="mx-5 mt-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-800 dark:text-red-300"
              >
                {queueError}
              </p>
            )}
            {queueFeedback && (
              <p
                role="status"
                className="mx-5 mt-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200"
              >
                {queueFeedback}
              </p>
            )}
            {submissions.length === 0 ? (
              <p className="p-6 text-sm text-[#4f665e] dark:text-[#98b1a8]">
                No submissions found yet. Submit a weekly lesson note to start the review chain.
              </p>
            ) : (
              <div className="divide-y divide-[#eef3f0] dark:divide-[#1c2e28]">
                {submissions.map((sub) => (
                  <article key={sub.id} className="p-5 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-semibold text-sm text-[#11211c] dark:text-white">
                        {sub.title}
                      </h4>
                      <span className="text-xs font-medium text-[#0d3b2e] dark:text-[#d4a238]">
                        {SUBMISSION_STATUS_LABELS[sub.status]}
                      </span>
                    </div>
                    <p className="text-xs text-[#4f665e] dark:text-[#98b1a8]">
                      {sub.weekLabel} · {sub.subject} · {sub.className} · By {sub.authorName}
                    </p>
                    <p className="text-sm text-[#354c44] dark:text-[#c7d9d2]">
                      {sub.notesSummary}
                    </p>
                    {sub.remarks && (
                      <p className="text-xs text-[#4a5f58] dark:text-[#a8beb6] bg-[#f7faf8] dark:bg-[#0e1915] rounded-lg px-3 py-2">
                        Remarks: {sub.remarks}
                      </p>
                    )}

                    {canReview && sub.status !== 'endorsed' && (
                      <div className="pt-2 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          aria-label={`Remarks for ${sub.title}`}
                          value={remarkDrafts[sub.id] || ''}
                          onChange={(e) =>
                            setRemarkDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="Add review remarks..."
                          className="flex-1 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-1.5 text-xs text-[#11211c] dark:text-white"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={actionBusyId === sub.id}
                            onClick={() => {
                              const next: SubmissionStatus =
                                sub.status === 'submitted_to_headteacher'
                                  ? 'forwarded_to_siso'
                                  : sub.status === 'forwarded_to_siso'
                                  ? 'forwarded_to_director'
                                  : sub.status === 'returned'
                                  ? 'submitted_to_headteacher'
                                  : 'endorsed';
                              void handleStatusChange(sub, next, remarkDrafts[sub.id] || '');
                            }}
                            className="rounded-lg bg-[#0d3b2e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#134e3e] disabled:opacity-60 whitespace-nowrap"
                          >
                            {sub.status === 'forwarded_to_director'
                              ? 'Endorse'
                              : sub.status === 'returned'
                              ? 'Reopen'
                              : 'Forward'}
                          </button>
                          {sub.status !== 'returned' && (
                            <button
                              type="button"
                              disabled={actionBusyId === sub.id}
                              onClick={() =>
                                handleStatusChange(
                                  sub,
                                  'returned',
                                  remarkDrafts[sub.id] || 'Please revise'
                                )
                              }
                              className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-3 py-1.5 text-xs font-medium text-[#4a5f58] dark:text-[#b4c9c1] disabled:opacity-60 whitespace-nowrap"
                            >
                              Return
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
