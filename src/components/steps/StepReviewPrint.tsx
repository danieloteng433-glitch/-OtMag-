import React, { useState } from 'react';
import { ArrowRight, Printer, User } from 'lucide-react';
import {
  calculateGrade,
  getSubjectsForLevel,
  getTotalScore,
  rankStudents,
} from '../../utils/grading';
import type { SchoolConfig, StudentRecord } from '../../utils/otmagTypes';

interface StepReviewPrintProps {
  config: SchoolConfig;
  students: StudentRecord[];
  onNext: () => void;
}

export const StepReviewPrint: React.FC<StepReviewPrintProps> = ({
  config,
  students,
  onNext,
}) => {
  const subjects = getSubjectsForLevel(config.level);
  const ranked = rankStudents(students, subjects);
  const [selectedId, setSelectedId] = useState<string>(ranked[0]?.student.id || '');
  const active = ranked.find((r) => r.student.id === selectedId) || ranked[0];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
            Review &amp; print report card
          </h2>
          <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
            Select any student to inspect the formatted report card and print or save as PDF.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {ranked.length > 0 && (
            <select
              aria-label="Choose student report card"
              value={active?.student.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] px-3 py-2 text-sm text-[#11211c] dark:text-white"
            >
              {ranked.map((r) => (
                <option key={r.student.id} value={r.student.id}>
                  {r.positionLabel} · {r.student.fullName}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={!active}
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#d4a238] px-4 py-2 text-sm font-semibold text-[#0e221b] hover:bg-[#c3922c] disabled:opacity-50 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Print report
          </button>
        </div>
      </div>

      {!active ? (
        <div className="rounded-xl border border-dashed border-[#c7d3cd] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] p-10 text-center text-sm text-[#4f665e] dark:text-[#98b1a8]">
          No student records available yet. Add students and enter scores to preview report cards.
        </div>
      ) : (
        <article className="print-sheet mx-auto max-w-3xl rounded-xl border border-[#cfd9d4] bg-white text-[#11211c] p-6 sm:p-8 shadow-sm">
          <header className="flex items-center justify-between gap-3 sm:gap-4 border-b-2 border-[#0d3b2e] pb-4 sm:pb-5">
            <div className="h-12 w-12 sm:h-16 sm:w-16 shrink-0 rounded-lg border border-[#d5ded9] bg-[#f7faf8] flex items-center justify-center overflow-hidden">
              {config.logoDataUrl ? (
                <img src={config.logoDataUrl} alt="School logo" className="h-full w-full object-contain" />
              ) : (
                <span className="font-display text-lg sm:text-xl font-bold text-[#0d3b2e]">O</span>
              )}
            </div>
            <div className="text-center flex-1 min-w-0">
              <h3 className="text-sm sm:text-xl font-bold tracking-tight text-[#0d3b2e] uppercase leading-snug">
                {config.schoolName || 'School Name'}
              </h3>
              <p className="mt-0.5 text-[11px] sm:text-xs text-[#425750]">
                {[config.schoolAddress, config.digitalAddress, config.schoolEmail]
                  .filter(Boolean)
                  .join(' · ') || 'Terminal Report Sheet'}
              </p>
              <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs font-semibold text-[#11211c]">
                {config.term} · {config.academicYear}
              </p>
            </div>
            <div className="h-12 w-10 sm:h-16 sm:w-14 shrink-0 rounded-lg border border-[#d5ded9] bg-[#f7faf8] flex items-center justify-center overflow-hidden">
              {active.student.photoDataUrl ? (
                <img
                  src={active.student.photoDataUrl}
                  alt={active.student.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-5 w-5 sm:h-6 sm:w-6 text-[#7d938b]" />
              )}
            </div>
          </header>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#f7faf8] border border-[#e3eae6] rounded-lg p-3.5">
            <div>
              <span className="text-[#566d65] block">Student Name</span>
              <strong className="text-sm text-[#11211c]">{active.student.fullName}</strong>
            </div>
            <div>
              <span className="text-[#566d65] block">Class</span>
              <strong className="text-sm text-[#11211c]">{config.className}</strong>
            </div>
            <div>
              <span className="text-[#566d65] block">Position</span>
              <strong className="text-sm tabular-nums text-[#0d3b2e]">
                {active.positionLabel} of {ranked.length}
              </strong>
            </div>
            <div>
              <span className="text-[#566d65] block">Attendance</span>
              <strong className="text-sm tabular-nums text-[#11211c]">
                {active.student.attendanceDays} / {config.attendanceTotalDays}
              </strong>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full border border-[#d5ded9] text-xs">
              <thead className="bg-[#0d3b2e] text-white">
                <tr>
                  <th className="px-3 py-2 text-left">Subject</th>
                  <th className="px-2 py-2 text-right">Class (50)</th>
                  <th className="px-2 py-2 text-right">Exam (50)</th>
                  <th className="px-2 py-2 text-right">Total (100)</th>
                  <th className="px-2 py-2 text-center">Grade</th>
                  <th className="px-3 py-2 text-left">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3eae6]">
                {subjects.map((sub) => {
                  const s = active.student.scores[sub] || { classScore: 0, examScore: 0 };
                  const total = getTotalScore(s);
                  const g = calculateGrade(total);
                  return (
                    <tr key={sub}>
                      <td className="px-3 py-2 font-medium">{sub}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{s.classScore}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{s.examScore}</td>
                      <td className="px-2 py-2 text-right font-mono font-semibold tabular-nums">{total}</td>
                      <td className="px-2 py-2 text-center font-mono font-semibold tabular-nums text-[#0d3b2e]">
                        {g.label}
                      </td>
                      <td className="px-3 py-2 text-[#425750]">{g.remark}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-[#f7faf8] border-t-2 border-[#0d3b2e] font-semibold">
                <tr>
                  <td className="px-3 py-2" colSpan={3}>
                    Overall Total / Average / Best 6 Aggregate
                  </td>
                  <td className="px-2 py-2 text-right font-mono tabular-nums">{active.totalScore}</td>
                  <td className="px-2 py-2 text-center font-mono tabular-nums">{active.averageScore}%</td>
                  <td className="px-3 py-2 tabular-nums">Aggregate {active.aggregate}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-[#e3eae6] p-3">
              <span className="text-[#566d65] block">Conduct</span>
              <p className="mt-0.5 font-medium text-[#11211c]">
                {active.student.conduct || 'Satisfactory'}
              </p>
            </div>
            <div className="rounded-lg border border-[#e3eae6] p-3">
              <span className="text-[#566d65] block">Class Teacher&apos;s Remarks</span>
              <p className="mt-0.5 font-medium text-[#11211c]">
                {active.student.teacherRemarks || 'Good effort this term.'}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#e3eae6] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs items-end">
            <div>
              <span className="text-[#566d65] block">Vacation date</span>
              <strong className="tabular-nums">{config.vacationDate || 'To be announced'}</strong>
            </div>
            <div>
              <span className="text-[#566d65] block">Next term reopening</span>
              <strong className="tabular-nums">{config.reopeningDate || 'To be announced'}</strong>
            </div>
            <div className="sm:text-right">
              {config.signatureDataUrl && (
                <img
                  src={config.signatureDataUrl}
                  alt="Headteacher signature"
                  className="h-10 sm:ml-auto object-contain mb-1"
                />
              )}
              <div className="border-t border-[#11211c] pt-1">
                <p className="font-semibold">{config.headteacherName || 'Headteacher'}</p>
                <p className="text-[#566d65]">Headteacher&apos;s signature</p>
              </div>
            </div>
          </div>
        </article>
      )}

      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
        >
          Continue to lesson notes
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
