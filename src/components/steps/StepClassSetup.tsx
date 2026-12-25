import React, { useState } from 'react';
import { ArrowRight, Download, Lock, Trash2, Upload } from 'lucide-react';
import {
  getClassesForLevel,
  getSubjectsForLevel,
  TERMS,
} from '../../utils/grading';
import type { SchoolConfig, SchoolLevel } from '../../utils/otmagTypes';

interface StepClassSetupProps {
  config: SchoolConfig;
  onChange: (next: SchoolConfig) => void;
  onNext: () => void;
}

export const StepClassSetup: React.FC<StepClassSetupProps> = ({
  config,
  onChange,
  onNext,
}) => {
  const [unlockInput, setUnlockInput] = useState('');
  const classes = getClassesForLevel(config.level);
  const subjects = getSubjectsForLevel(config.level);

  const handleField = <K extends keyof SchoolConfig>(key: K, value: SchoolConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const handleLevelChange = (level: SchoolLevel) => {
    const validClasses = getClassesForLevel(level);
    onChange({
      ...config,
      level,
      className: validClasses.includes(config.className as never)
        ? config.className
        : validClasses[0],
    });
  };

  const handleImageUpload = (
    key: 'logoDataUrl' | 'signatureDataUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleField(key, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadDataUrl = (dataUrl: string | null, filename: string) => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockInput.trim().toLowerCase() === 'otmag') {
      handleField('schoolNameLocked', false);
      setUnlockInput('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
            School and report details
          </h2>
          <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
            Set up your school identity, level, class, term dates, logo, and headteacher signature.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#eef3f0] dark:bg-[#0e1915] p-1 shrink-0">
          {(['Primary', 'JHS'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => handleLevelChange(lvl)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                config.level === lvl
                  ? 'bg-white dark:bg-[#192b25] text-[#0d3b2e] dark:text-white shadow-xs'
                  : 'text-[#4d645c] dark:text-[#98b1a8] hover:text-[#11211c] dark:hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <section className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label htmlFor="school-name" className="flex items-center justify-between text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              <span>School name</span>
              {config.schoolNameLocked && (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                  <Lock className="h-3 w-3" /> Locked
                </span>
              )}
            </label>
            <input
              id="school-name"
              type="text"
              disabled={config.schoolNameLocked}
              value={config.schoolName}
              onChange={(e) => handleField('schoolName', e.target.value)}
              placeholder="Enter school name"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white disabled:bg-[#f1f5f3] dark:disabled:bg-[#16231e] focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="academic-year" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Academic year
            </label>
            <input
              id="academic-year"
              type="text"
              value={config.academicYear}
              onChange={(e) => handleField('academicYear', e.target.value)}
              placeholder="e.g. 2026–2027"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white tabular-nums focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="class-select" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Class
            </label>
            <select
              id="class-select"
              value={config.className}
              onChange={(e) => handleField('className', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            >
              {classes.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="term-select" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Term / semester
            </label>
            <select
              id="term-select"
              value={config.term}
              onChange={(e) => handleField('term', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            >
              {TERMS.map((term) => (
                <option key={term} value={term}>
                  {term}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="attendance-days" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Total attendance days
            </label>
            <input
              id="attendance-days"
              type="number"
              min={1}
              max={150}
              value={config.attendanceTotalDays}
              onChange={(e) =>
                handleField('attendanceTotalDays', Math.max(1, Number(e.target.value) || 65))
              }
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white tabular-nums focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="class-teacher" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Class teacher
            </label>
            <input
              id="class-teacher"
              type="text"
              value={config.classTeacher}
              onChange={(e) => handleField('classTeacher', e.target.value)}
              placeholder={`Teacher for ${config.className}`}
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="teacher-contact" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Teacher&apos;s contact
            </label>
            <input
              id="teacher-contact"
              type="tel"
              value={config.teacherContact}
              onChange={(e) => handleField('teacherContact', e.target.value)}
              placeholder="Phone number"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white tabular-nums focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="headteacher-name" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Headteacher name
            </label>
            <input
              id="headteacher-name"
              type="text"
              value={config.headteacherName}
              onChange={(e) => handleField('headteacherName', e.target.value)}
              placeholder="Printed under signature"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="headteacher-contact" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Headteacher contact
            </label>
            <input
              id="headteacher-contact"
              type="tel"
              value={config.headteacherContact}
              onChange={(e) => handleField('headteacherContact', e.target.value)}
              placeholder="Phone number"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white tabular-nums focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="school-address" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              School address
            </label>
            <input
              id="school-address"
              type="text"
              value={config.schoolAddress}
              onChange={(e) => handleField('schoolAddress', e.target.value)}
              placeholder="P.O. Box or town"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="school-email" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              School email
            </label>
            <input
              id="school-email"
              type="email"
              value={config.schoolEmail}
              onChange={(e) => handleField('schoolEmail', e.target.value)}
              placeholder="school@example.com"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="digital-address" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Digital address (GPS)
            </label>
            <input
              id="digital-address"
              type="text"
              value={config.digitalAddress}
              onChange={(e) => handleField('digitalAddress', e.target.value)}
              placeholder="e.g. GA-123-4567"
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="vacation-date" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Vacation date
            </label>
            <input
              id="vacation-date"
              type="date"
              value={config.vacationDate}
              onChange={(e) => handleField('vacationDate', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white tabular-nums focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reopening-date" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
              Reopening date
            </label>
            <input
              id="reopening-date"
              type="date"
              value={config.reopeningDate}
              onChange={(e) => handleField('reopeningDate', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3.5 py-2.5 text-sm text-[#11211c] dark:text-white tabular-nums focus:border-[#0d3b2e] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#e8eeeb] dark:border-[#1f322c] grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-lg border border-dashed border-[#c7d3cd] dark:border-[#2a423a] bg-[#f7faf8] dark:bg-[#0e1915] flex items-center justify-center overflow-hidden shrink-0">
              {config.logoDataUrl ? (
                <img src={config.logoDataUrl} alt="School logo" className="h-full w-full object-contain" />
              ) : (
                <span className="text-[11px] text-[#637971]">No logo</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#11211c] dark:text-white">School logo</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-3 py-1.5 text-xs font-medium text-[#17352b] dark:text-[#dceae4] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] cursor-pointer whitespace-nowrap">
                  <Upload className="h-3.5 w-3.5" />
                  Upload logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload('logoDataUrl', e.target.files?.[0])}
                  />
                </label>
                {config.logoDataUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDownloadDataUrl(config.logoDataUrl, 'school-logo.png')}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[#4a5f58] dark:text-[#a8beb6] hover:bg-[#eef3f0] dark:hover:bg-[#192b25]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleField('logoDataUrl', null)}
                      aria-label="Clear school logo"
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-16 w-28 rounded-lg border border-dashed border-[#c7d3cd] dark:border-[#2a423a] bg-[#f7faf8] dark:bg-[#0e1915] flex items-center justify-center overflow-hidden shrink-0">
              {config.signatureDataUrl ? (
                <img
                  src={config.signatureDataUrl}
                  alt="Headteacher signature"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-[11px] text-[#637971]">No signature</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#11211c] dark:text-white">Headteacher signature</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-3 py-1.5 text-xs font-medium text-[#17352b] dark:text-[#dceae4] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] cursor-pointer whitespace-nowrap">
                  <Upload className="h-3.5 w-3.5" />
                  Upload sign
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload('signatureDataUrl', e.target.files?.[0])}
                  />
                </label>
                {config.signatureDataUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadDataUrl(config.signatureDataUrl, 'headteacher-signature.png')
                      }
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[#4a5f58] dark:text-[#a8beb6] hover:bg-[#eef3f0] dark:hover:bg-[#192b25]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleField('signatureDataUrl', null)}
                      aria-label="Clear signature"
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#e8eeeb] dark:border-[#1f322c] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#4d645c] dark:text-[#98b1a8]">
            {config.level} subjects: {subjects.join(', ')}.
          </p>
          {config.schoolNameLocked && (
            <form onSubmit={handleUnlock} className="flex items-center gap-2">
              <input
                type="password"
                aria-label="Unlock code"
                value={unlockInput}
                onChange={(e) => setUnlockInput(e.target.value)}
                placeholder="Unlock code (OtMag)"
                className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-1.5 text-xs text-[#11211c] dark:text-white"
              />
              <button
                type="submit"
                className="rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] px-3 py-1.5 text-xs font-medium text-[#17352b] dark:text-[#dceae4]"
              >
                Unlock
              </button>
            </form>
          )}
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
        >
          Save and continue to student names
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
