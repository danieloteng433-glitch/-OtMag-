import React, { useState } from 'react';
import { ArrowRight, Plus, Trash2, Upload, User } from 'lucide-react';
import type { StudentRecord } from '../../utils/otmagTypes';

interface StepStudentsProps {
  mode: 'names' | 'photos';
  classNameLabel: string;
  students: StudentRecord[];
  attendanceTotalDays: number;
  onAddStudent: (name: string, gender: 'Male' | 'Female') => void;
  onUpdateStudent: (id: string, patch: Partial<StudentRecord>) => void;
  onDeleteStudent: (id: string) => void;
  onLoadSample: () => void;
  onNext: () => void;
}

export const StepStudents: React.FC<StepStudentsProps> = ({
  mode,
  classNameLabel,
  students,
  attendanceTotalDays,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onLoadSample,
  onNext,
}) => {
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<'Male' | 'Female'>('Female');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddStudent(newName.trim(), newGender);
    setNewName('');
  };

  const handlePhotoUpload = (id: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateStudent(id, { photoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
            {mode === 'names' ? `Student roster · ${classNameLabel}` : `Student passport photos`}
          </h2>
          <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
            {mode === 'names'
              ? 'Add learners, attendance, conduct, and teacher remarks for this term.'
              : 'Upload optional passport photos that appear on each printable student report card.'}
          </p>
        </div>
        {students.length === 0 && mode === 'names' && (
          <button
            type="button"
            onClick={onLoadSample}
            className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] px-4 py-2 text-xs font-semibold text-[#0d3b2e] dark:text-[#d4a238] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] whitespace-nowrap shrink-0"
          >
            Load 5 sample students
          </button>
        )}
      </div>

      {mode === 'names' && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
        >
          <div className="flex-1">
            <label htmlFor="new-student-name" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Student full name
            </label>
            <input
              id="new-student-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Abigail Mensah"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>
          <div className="sm:w-36">
            <label htmlFor="new-student-gender" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Gender
            </label>
            <select
              id="new-student-gender"
              value={newGender}
              onChange={(e) => setNewGender(e.target.value as 'Male' | 'Female')}
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0d3b2e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add student to class
          </button>
        </form>
      )}

      {students.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#c7d3cd] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] p-10 text-center">
          <p className="text-sm font-medium text-[#11211c] dark:text-white">
            No students added yet
          </p>
          <p className="mt-1 text-sm text-[#4f665e] dark:text-[#98b1a8]">
            Add your first student above or load sample records to preview scoring and report cards.
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="mt-4 rounded-lg bg-[#0d3b2e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#134e3e]"
          >
            Load sample class
          </button>
        </div>
      ) : mode === 'names' ? (
        <section className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f7faf8] dark:bg-[#0e1915] text-xs font-medium text-[#4f665e] dark:text-[#9ab2a9] border-b border-[#e6ece9] dark:border-[#1f322c]">
                <tr>
                  <th className="px-4 py-3 w-10">#</th>
                  <th className="px-4 py-3 min-w-[190px]">Full name</th>
                  <th className="px-3 py-3">Gender</th>
                  <th className="px-3 py-3 w-24">Attend / {attendanceTotalDays}</th>
                  <th className="px-3 py-3 min-w-[170px]">Conduct</th>
                  <th className="px-3 py-3 min-w-[200px]">Teacher remark</th>
                  <th className="px-4 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f0] dark:divide-[#1c2e28]">
                {students.map((stu, idx) => (
                  <tr key={stu.id} className="hover:bg-[#f9fbfa] dark:hover:bg-[#15241f]">
                    <td className="px-4 py-2.5 text-xs text-[#637971] tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        aria-label={`Student name ${idx + 1}`}
                        value={stu.fullName}
                        onChange={(e) => onUpdateStudent(stu.id, { fullName: e.target.value })}
                        className="w-full rounded border border-transparent hover:border-[#cfd9d4] focus:border-[#0d3b2e] bg-transparent px-2 py-1 text-sm font-medium text-[#11211c] dark:text-white focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#4a5f58] dark:text-[#a8beb6]">
                      {stu.gender}
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        min={0}
                        max={attendanceTotalDays}
                        aria-label={`Attendance for ${stu.fullName}`}
                        value={stu.attendanceDays}
                        onChange={(e) =>
                          onUpdateStudent(stu.id, {
                            attendanceDays: Math.max(0, Math.min(attendanceTotalDays, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-16 rounded border border-[#d5ded9] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-2 py-1 text-xs tabular-nums text-[#11211c] dark:text-white"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        aria-label={`Conduct for ${stu.fullName}`}
                        value={stu.conduct}
                        placeholder="e.g. Respectful"
                        onChange={(e) => onUpdateStudent(stu.id, { conduct: e.target.value })}
                        className="w-full rounded border border-transparent hover:border-[#cfd9d4] focus:border-[#0d3b2e] bg-transparent px-2 py-1 text-xs text-[#2d443c] dark:text-[#c7d9d2] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        aria-label={`Remark for ${stu.fullName}`}
                        value={stu.teacherRemarks}
                        placeholder="Short remark"
                        onChange={(e) => onUpdateStudent(stu.id, { teacherRemarks: e.target.value })}
                        className="w-full rounded border border-transparent hover:border-[#cfd9d4] focus:border-[#0d3b2e] bg-transparent px-2 py-1 text-xs text-[#2d443c] dark:text-[#c7d9d2] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`Delete ${stu.fullName}`}
                        onClick={() => onDeleteStudent(stu.id)}
                        className="rounded-lg p-1.5 text-[#637971] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {students.map((stu) => (
            <div
              key={stu.id}
              className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-4 flex items-center gap-4"
            >
              <div className="h-16 w-16 rounded-lg bg-[#eef3f0] dark:bg-[#0e1915] border border-[#d5ded9] dark:border-[#2a423a] overflow-hidden flex items-center justify-center shrink-0">
                {stu.photoDataUrl ? (
                  <img
                    src={stu.photoDataUrl}
                    alt={stu.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-6 w-6 text-[#6d847c]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-[#11211c] dark:text-white truncate">
                  {stu.fullName}
                </p>
                <p className="text-xs text-[#4f665e] dark:text-[#98b1a8]">{stu.gender}</p>
                <div className="mt-2 flex items-center gap-2">
                  <label className="inline-flex items-center gap-1 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-2.5 py-1 text-xs font-medium text-[#17352b] dark:text-[#dceae4] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] cursor-pointer">
                    <Upload className="h-3 w-3" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload(stu.id, e.target.files?.[0])}
                    />
                  </label>
                  {stu.photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateStudent(stu.id, { photoDataUrl: null })}
                      className="text-xs text-red-700 dark:text-red-400 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
        >
          {mode === 'names' ? 'Continue to student photos' : 'Continue to enter scores'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
