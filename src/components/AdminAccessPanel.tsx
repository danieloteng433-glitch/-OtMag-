import React, { useMemo, useState } from 'react';
import {
  Check,
  Search,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { validateApprovedUserInput } from '../utils/accessControl';
import { formatFriendlyError } from '../utils/errorFormat';
import {
  ROLE_LABELS,
  type AccessRequestRecord,
  type ApprovedUserRecord,
  type PortalRole,
} from '../utils/otmagTypes';

interface AdminAccessPanelProps {
  approvedUsers: ApprovedUserRecord[];
  accessRequests: AccessRequestRecord[];
  loading: boolean;
  onAddUser: (payload: {
    email: string;
    displayName: string;
    role: PortalRole;
    schoolName: string;
    staffNumber: string;
  }) => Promise<void>;
  onApproveRequest: (req: AccessRequestRecord, role: PortalRole) => Promise<void>;
  onRejectRequest: (req: AccessRequestRecord) => Promise<void>;
  onToggleSuspend: (user: ApprovedUserRecord) => Promise<void>;
  onChangeRole: (user: ApprovedUserRecord, role: PortalRole) => Promise<void>;
  onRemoveUser: (user: ApprovedUserRecord) => Promise<void>;
}

export const AdminAccessPanel: React.FC<AdminAccessPanelProps> = ({
  approvedUsers,
  accessRequests,
  loading,
  onAddUser,
  onApproveRequest,
  onRejectRequest,
  onToggleSuspend,
  onChangeRole,
  onRemoveUser,
}) => {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<PortalRole>('teacher');
  const [schoolName, setSchoolName] = useState('');
  const [staffNumber, setStaffNumber] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'suspended'>('all');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [requestRoles, setRequestRoles] = useState<Record<string, PortalRole>>({});

  const runRowAction = async (
    key: string,
    action: () => Promise<void>,
    successMsg: string,
    fallbackError: string
  ) => {
    setActionError(null);
    setActionSuccess(null);
    setBusyKey(key);
    try {
      await action();
      setActionSuccess(successMsg);
    } catch (err) {
      setActionError(formatFriendlyError(err, fallbackError));
    } finally {
      setBusyKey(null);
    }
  };

  const pendingRequests = useMemo(
    () => accessRequests.filter((r) => r.status === 'pending'),
    [accessRequests]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return approvedUsers.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.schoolName.toLowerCase().includes(q) ||
        u.staffNumber.toLowerCase().includes(q)
      );
    });
  }, [approvedUsers, search, statusFilter]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    const err = validateApprovedUserInput({ email, displayName, schoolName, staffNumber });
    if (err) {
      setFormError(err);
      return;
    }
    setBusyKey('add');
    try {
      await onAddUser({
        email: email.trim().toLowerCase(),
        displayName: displayName.trim(),
        role,
        schoolName: schoolName.trim(),
        staffNumber: staffNumber.trim(),
      });
      setFormSuccess(`${displayName.trim()} now has full ${ROLE_LABELS[role]} access on the web portal.`);
      setEmail('');
      setDisplayName('');
      setSchoolName('');
      setStaffNumber('');
      setRole('teacher');
    } catch (error) {
      setFormError(formatFriendlyError(error, 'Unable to add user.'));
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
            Admin Access Control
          </h2>
          <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
            Approve pending web requests or pre-add authorized staff emails. Desktop app installs work offline without this gate.
          </p>
        </div>
        <div className="flex items-center gap-6 text-sm tabular-nums shrink-0">
          <div>
            <span className="text-[#4f665e] dark:text-[#98b1a8]">Pending </span>
            <strong className="text-[#0d241c] dark:text-white">{pendingRequests.length}</strong>
          </div>
          <div>
            <span className="text-[#4f665e] dark:text-[#98b1a8]">Approved </span>
            <strong className="text-[#0d241c] dark:text-white">
              {approvedUsers.filter((u) => u.status === 'approved').length}
            </strong>
          </div>
        </div>
      </div>

      {/* Add User Directly */}
      <section className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-6">
        <div className="flex items-center gap-2 text-[#0d241c] dark:text-white">
          <UserPlus className="h-4 w-4 text-[#0d3b2e] dark:text-[#d4a238]" />
          <h3 className="text-base font-semibold">Add authorized user by email</h3>
        </div>
        <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
          Pre-authorized users unlock full website control immediately when they sign in with Google.
        </p>

        {formError && (
          <p className="mt-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-300">
            {formError}
          </p>
        )}
        {formSuccess && (
          <p className="mt-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-200">
            {formSuccess}
          </p>
        )}

        <form onSubmit={handleAddSubmit} className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="admin-add-email" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Google Email Address
            </label>
            <input
              id="admin-add-email"
              type="email"
              required
              maxLength={120}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@school.edu.gh"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-add-name" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Full Name
            </label>
            <input
              id="admin-add-name"
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Akua Mensah"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-add-role" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Assigned Role
            </label>
            <select
              id="admin-add-role"
              value={role}
              onChange={(e) => setRole(e.target.value as PortalRole)}
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            >
              <option value="teacher">Teacher</option>
              <option value="headteacher">Headteacher</option>
              <option value="siso">SISO</option>
              <option value="director">Director</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-add-school" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              School Name (optional)
            </label>
            <input
              id="admin-add-school"
              type="text"
              maxLength={120}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="School name"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-add-staff" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Staff Number (optional)
            </label>
            <input
              id="admin-add-staff"
              type="text"
              maxLength={40}
              value={staffNumber}
              onChange={(e) => setStaffNumber(e.target.value)}
              placeholder="e.g. GES-2041"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={busyKey === 'add'}
              className="w-full rounded-lg bg-[#0d3b2e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#134e3e] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {busyKey === 'add' ? 'Adding user...' : 'Add & Grant Full Control'}
            </button>
          </div>
        </form>
      </section>

      {actionError && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300"
        >
          {actionError}
        </p>
      )}
      {actionSuccess && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
        >
          {actionSuccess}
        </p>
      )}

      {/* Pending Requests */}
      <section className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] overflow-hidden">
        <div className="border-b border-[#e6ece9] dark:border-[#1f322c] px-6 py-4 flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-[#0d241c] dark:text-white">
            Pending access requests
          </h3>
          <span className="text-xs text-[#4f665e] dark:text-[#98b1a8] tabular-nums">
            {pendingRequests.length} waiting
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            <div className="h-10 rounded bg-[#eef3f0] dark:bg-[#182822] animate-pulse" />
            <div className="h-10 rounded bg-[#eef3f0] dark:bg-[#182822] animate-pulse" />
          </div>
        ) : pendingRequests.length === 0 ? (
          <p className="p-6 text-sm text-[#4d645c] dark:text-[#98b1a8]">
            No pending web access requests right now. New requests from signed-in users will appear here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f7faf8] dark:bg-[#0e1915] text-xs font-medium text-[#4f665e] dark:text-[#9ab2a9] border-b border-[#e6ece9] dark:border-[#1f322c]">
                <tr>
                  <th className="px-6 py-3">Applicant</th>
                  <th className="px-4 py-3">School &amp; Staff ID</th>
                  <th className="px-4 py-3">Assign Role</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f0] dark:divide-[#1c2e28]">
                {pendingRequests.map((req) => {
                  const chosenRole = requestRoles[req.uid] || req.requestedRole;
                  return (
                    <tr key={req.uid} className="hover:bg-[#f9fbfa] dark:hover:bg-[#15241f]">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-[#11211c] dark:text-white">{req.displayName}</p>
                        <p className="text-xs text-[#4f665e] dark:text-[#98b1a8]">{req.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[#1d342c] dark:text-[#d5e5df]">{req.schoolName}</p>
                        <p className="text-xs text-[#4f665e] dark:text-[#98b1a8] tabular-nums">
                          {req.phone || 'No phone'}
                          {req.staffNumber ? ` · ${req.staffNumber}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Role for ${req.displayName}`}
                          value={chosenRole}
                          onChange={(e) =>
                            setRequestRoles((prev) => ({
                              ...prev,
                              [req.uid]: e.target.value as PortalRole,
                            }))
                          }
                          className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-2.5 py-1.5 text-xs text-[#11211c] dark:text-white"
                        >
                          <option value="teacher">Teacher</option>
                          <option value="headteacher">Headteacher</option>
                          <option value="siso">SISO</option>
                          <option value="director">Director</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={busyKey === req.uid}
                            onClick={() =>
                              runRowAction(
                                req.uid,
                                () => onApproveRequest(req, chosenRole),
                                `Approved ${req.displayName} as ${ROLE_LABELS[chosenRole]}.`,
                                'Unable to approve request.'
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0d3b2e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#134e3e] disabled:opacity-60 whitespace-nowrap"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === req.uid}
                            onClick={() =>
                              runRowAction(
                                req.uid,
                                () => onRejectRequest(req),
                                `Declined access request for ${req.displayName}.`,
                                'Unable to decline request.'
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-3 py-1.5 text-xs font-medium text-[#4a5f58] dark:text-[#b4c9c1] hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-950/40 dark:hover:text-red-300 disabled:opacity-60 whitespace-nowrap"
                          >
                            <X className="h-3.5 w-3.5" />
                            Decline
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Approved Users Table */}
      <section className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] overflow-hidden">
        <div className="border-b border-[#e6ece9] dark:border-[#1f322c] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#0d241c] dark:text-white">
            Authorized web users
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-[#637971] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search authorized users"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email"
                className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] pl-9 pr-3 py-1.5 text-xs text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#eef3f0] dark:bg-[#0e1915] p-1">
              {(['all', 'approved', 'suspended'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    statusFilter === s
                      ? 'bg-white dark:bg-[#192b25] text-[#0d3b2e] dark:text-white shadow-xs'
                      : 'text-[#4d645c] dark:text-[#98b1a8] hover:text-[#11211c] dark:hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <p className="p-6 text-sm text-[#4d645c] dark:text-[#98b1a8]">
            {approvedUsers.length === 0
              ? 'No staff emails have been added yet. Use the form above to grant access to teachers, headteachers, SISOs, or directors.'
              : 'No authorized users match your current filter.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f7faf8] dark:bg-[#0e1915] text-xs font-medium text-[#4f665e] dark:text-[#9ab2a9] border-b border-[#e6ece9] dark:border-[#1f322c]">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-4 py-3">School / Staff ID</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Access</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f0] dark:divide-[#1c2e28]">
                {filteredUsers.map((user) => (
                  <tr key={user.emailKey} className="hover:bg-[#f9fbfa] dark:hover:bg-[#15241f]">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-[#11211c] dark:text-white">{user.displayName}</p>
                      <p className="text-xs text-[#4f665e] dark:text-[#98b1a8]">{user.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#3f564e] dark:text-[#b4c9c1]">
                      {user.schoolName || '—'}
                      {user.staffNumber ? ` · ${user.staffNumber}` : ''}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Change role for ${user.displayName}`}
                        disabled={busyKey === user.emailKey}
                        value={user.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as PortalRole;
                          void runRowAction(
                            user.emailKey,
                            () => onChangeRole(user, nextRole),
                            `Updated ${user.displayName}'s role to ${ROLE_LABELS[nextRole]}.`,
                            'Unable to change role.'
                          );
                        }}
                        className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-2.5 py-1 text-xs text-[#11211c] dark:text-white disabled:opacity-60"
                      >
                        <option value="teacher">Teacher</option>
                        <option value="headteacher">Headteacher</option>
                        <option value="siso">SISO</option>
                        <option value="director">Director</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium">
                      <span
                        className={
                          user.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {user.status === 'approved' ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyKey === user.emailKey}
                          onClick={() =>
                            runRowAction(
                              user.emailKey,
                              () => onToggleSuspend(user),
                              user.status === 'approved'
                                ? `Paused web access for ${user.displayName}.`
                                : `Restored web access for ${user.displayName}.`,
                              'Unable to update user status.'
                            )
                          }
                          title={user.status === 'approved' ? 'Pause access' : 'Restore access'}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-2.5 py-1 text-xs font-medium text-[#354c44] dark:text-[#c7d9d2] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] disabled:opacity-60 whitespace-nowrap"
                        >
                          {user.status === 'approved' ? (
                            <>
                              <UserMinus className="h-3.5 w-3.5" />
                              Pause
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Restore
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === user.emailKey}
                          aria-label={`Remove ${user.displayName}`}
                          onClick={() =>
                            runRowAction(
                              user.emailKey,
                              () => onRemoveUser(user),
                              `Removed ${user.displayName} from the authorized list.`,
                              'Unable to remove user.'
                            )
                          }
                          className="rounded-lg p-1.5 text-[#637971] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 disabled:opacity-60 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
