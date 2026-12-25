import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  calculateSubjectPerformance,
  getSubjectsForLevel,
  rankStudents,
} from '../../utils/grading';
import type { SchoolConfig, StudentRecord } from '../../utils/otmagTypes';

interface StepPerformanceProps {
  config: SchoolConfig;
  students: StudentRecord[];
  onNext: () => void;
}

export const StepPerformance: React.FC<StepPerformanceProps> = ({
  config,
  students,
  onNext,
}) => {
  const subjects = getSubjectsForLevel(config.level);
  const ranked = rankStudents(students, subjects);
  const subjectStats = calculateSubjectPerformance(students, subjects);

  const classAverage =
    ranked.length > 0
      ? (ranked.reduce((acc, r) => acc + r.averageScore, 0) / ranked.length).toFixed(1)
      : '0.0';
  const topStudent = ranked[0];
  const overallPassRate =
    subjectStats.length > 0 && ranked.length > 0
      ? Math.round(
          subjectStats.reduce((acc, s) => acc + s.passRate, 0) / subjectStats.length
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
          Performance summary · {config.className}
        </h2>
        <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
          Live subject averages, pass rates, and student rankings for {config.term} ({config.academicYear}).
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-5">
          <p className="text-xs font-medium text-[#4f665e] dark:text-[#98b1a8]">Total learners</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0d241c] dark:text-white">
            {students.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-5">
          <p className="text-xs font-medium text-[#4f665e] dark:text-[#98b1a8]">Class average</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0d241c] dark:text-white">
            {classAverage}%
          </p>
        </div>
        <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-5">
          <p className="text-xs font-medium text-[#4f665e] dark:text-[#98b1a8]">Overall pass rate</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0d3b2e] dark:text-[#d4a238]">
            {overallPassRate}%
          </p>
        </div>
        <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-5">
          <p className="text-xs font-medium text-[#4f665e] dark:text-[#98b1a8]">Top student</p>
          <p className="mt-1.5 text-base font-semibold text-[#0d241c] dark:text-white truncate">
            {topStudent ? topStudent.student.fullName : '—'}
          </p>
          {topStudent && (
            <p className="text-xs text-[#4f665e] dark:text-[#98b1a8] tabular-nums">
              {topStudent.averageScore}% avg · Agg {topStudent.aggregate}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-6">
          <h3 className="text-base font-semibold text-[#0d241c] dark:text-white">
            Subject averages
          </h3>
          <div className="mt-5 space-y-4">
            {subjectStats.map((stat) => (
              <div key={stat.subject}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1e352d] dark:text-[#dceae4] truncate">
                    {stat.subject}
                  </span>
                  <span className="font-mono tabular-nums text-[#4f665e] dark:text-[#98b1a8] shrink-0">
                    {stat.average}% · {stat.passRate}% pass
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full rounded-full bg-[#e8efeb] dark:bg-[#1a2c26] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0d3b2e] dark:bg-[#d4a238] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, stat.average))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] overflow-hidden">
          <div className="border-b border-[#e6ece9] dark:border-[#1f322c] px-6 py-4">
            <h3 className="text-base font-semibold text-[#0d241c] dark:text-white">
              Class ranking table
            </h3>
          </div>
          {ranked.length === 0 ? (
            <p className="p-6 text-sm text-[#4f665e] dark:text-[#98b1a8]">
              Add students and enter scores to generate rankings.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f7faf8] dark:bg-[#0e1915] text-xs font-medium text-[#4f665e] dark:text-[#9ab2a9] border-b border-[#e6ece9] dark:border-[#1f322c]">
                  <tr>
                    <th className="px-5 py-3 w-16">Pos.</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Avg %</th>
                    <th className="px-5 py-3 text-right">Agg.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef3f0] dark:divide-[#1c2e28]">
                  {ranked.map((item) => (
                    <tr key={item.student.id} className="hover:bg-[#f9fbfa] dark:hover:bg-[#15241f]">
                      <td className="px-5 py-2.5 font-mono text-xs font-semibold tabular-nums text-[#0d3b2e] dark:text-[#d4a238]">
                        {item.positionLabel}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#11211c] dark:text-white">
                        {item.student.fullName}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#354c44] dark:text-[#c7d9d2]">
                        {item.totalScore}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-[#11211c] dark:text-white">
                        {item.averageScore}%
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#4f665e] dark:text-[#98b1a8]">
                        {item.aggregate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
        >
          Review &amp; print report cards
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
