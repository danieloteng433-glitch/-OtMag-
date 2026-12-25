import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  calculateGrade,
  clampScore,
  getSubjectsForLevel,
  getTotalScore,
} from '../../utils/grading';
import type { SchoolLevel, StudentRecord } from '../../utils/otmagTypes';

interface StepScoresProps {
  level: SchoolLevel;
  students: StudentRecord[];
  onUpdateScore: (
    studentId: string,
    subject: string,
    field: 'classScore' | 'examScore',
    value: number
  ) => void;
  onNext: () => void;
}

export const StepScores: React.FC<StepScoresProps> = ({
  level,
  students,
  onUpdateScore,
  onNext,
}) => {
  const subjects = getSubjectsForLevel(level);
  const [selectedSubject, setSelectedSubject] = useState<string>(subjects[0]);
  const activeSubject = subjects.includes(selectedSubject) ? selectedSubject : subjects[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
            Enter scores
          </h2>
          <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
            Class score (max 50) plus exam score (max 50) automatically computes total, grade, and remark.
          </p>
        </div>
        <div className="sm:w-64 shrink-0">
          <label htmlFor="subject-selector" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
            Active subject
          </label>
          <select
            id="subject-selector"
            value={activeSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] px-3 py-2 text-sm font-medium text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
          >
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {subjects.map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setSelectedSubject(sub)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeSubject === sub
                ? 'bg-[#0d3b2e] text-white'
                : 'border border-[#d5ded9] dark:border-[#243932] bg-white dark:bg-[#121f1b] text-[#354c44] dark:text-[#b4c9c1] hover:bg-[#eef3f0] dark:hover:bg-[#192b25]'
            }`}
          >
            {sub}
          </button>
        ))}
      </div>

      {students.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#c7d3cd] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] p-10 text-center text-sm text-[#4f665e] dark:text-[#98b1a8]">
          Add students in Step 2 before entering scores.
        </div>
      ) : (
        <section className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f7faf8] dark:bg-[#0e1915] text-xs font-medium text-[#4f665e] dark:text-[#9ab2a9] border-b border-[#e6ece9] dark:border-[#1f322c]">
                <tr>
                  <th className="px-4 py-3 w-10">#</th>
                  <th className="px-4 py-3 min-w-[200px]">Student name</th>
                  <th className="px-4 py-3 text-right w-32">Class (50)</th>
                  <th className="px-4 py-3 text-right w-32">Exam (50)</th>
                  <th className="px-4 py-3 text-right w-24">Total (100)</th>
                  <th className="px-4 py-3 text-center w-20">Grade</th>
                  <th className="px-4 py-3">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f0] dark:divide-[#1c2e28]">
                {students.map((stu, idx) => {
                  const score = stu.scores[activeSubject] || { classScore: 0, examScore: 0 };
                  const total = getTotalScore(score);
                  const grade = calculateGrade(total);
                  return (
                    <tr key={stu.id} className="hover:bg-[#f9fbfa] dark:hover:bg-[#15241f]">
                      <td className="px-4 py-2.5 text-xs text-[#637971] tabular-nums">{idx + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-[#11211c] dark:text-white">
                        {stu.fullName}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          aria-label={`${stu.fullName} ${activeSubject} class score`}
                          value={score.classScore}
                          onChange={(e) =>
                            onUpdateScore(
                              stu.id,
                              activeSubject,
                              'classScore',
                              clampScore(Number(e.target.value), 50)
                            )
                          }
                          className="w-20 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-2.5 py-1.5 text-right text-sm tabular-nums text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          aria-label={`${stu.fullName} ${activeSubject} exam score`}
                          value={score.examScore}
                          onChange={(e) =>
                            onUpdateScore(
                              stu.id,
                              activeSubject,
                              'examScore',
                              clampScore(Number(e.target.value), 50)
                            )
                          }
                          className="w-20 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-2.5 py-1.5 text-right text-sm tabular-nums text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-[#0d241c] dark:text-white">
                        {total}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs font-semibold tabular-nums text-[#0d3b2e] dark:text-[#d4a238]">
                        {grade.label}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[#4a5f58] dark:text-[#a8beb6]">
                        {grade.remark}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
        >
          View class performance
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
