import React, { useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { getSubjectsForLevel } from '../../utils/grading';
import type {
  LessonNote,
  SchoolConfig,
  TeachingExercise,
} from '../../utils/otmagTypes';

interface StepLessonNotesProps {
  mode: 'lesson' | 'teaching';
  config: SchoolConfig;
  lessonNotes: LessonNote[];
  exercises: TeachingExercise[];
  onAddLessonNote: (note: LessonNote) => void;
  onDeleteLessonNote: (id: string) => void;
  onAddExercise: (exercise: TeachingExercise) => void;
  onDeleteExercise: (id: string) => void;
  onNext: () => void;
}

export const StepLessonNotes: React.FC<StepLessonNotesProps> = ({
  mode,
  config,
  lessonNotes,
  exercises,
  onAddLessonNote,
  onDeleteLessonNote,
  onAddExercise,
  onDeleteExercise,
  onNext,
}) => {
  const subjects = getSubjectsForLevel(config.level);
  const [week, setWeek] = useState('Week 1');
  const [subject, setSubject] = useState<string>(subjects[0]);
  const activeSubject = subjects.includes(subject) ? subject : subjects[0];
  const [strand, setStrand] = useState('');
  const [subStrand, setSubStrand] = useState('');
  const [contentStandard, setContentStandard] = useState('');
  const [indicator, setIndicator] = useState('');
  const [starter, setStarter] = useState('');
  const [mainActivity, setMainActivity] = useState('');
  const [plenary, setPlenary] = useState('');

  const [exTitle, setExTitle] = useState('');
  const [exType, setExType] = useState<TeachingExercise['exerciseType']>('Class Exercise');
  const [exMaxScore, setExMaxScore] = useState(20);
  const [exInstructions, setExInstructions] = useState('');
  const [exDueDate, setExDueDate] = useState('');

  const handleSaveLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!strand.trim() && !indicator.trim()) return;
    onAddLessonNote({
      id: `ln-${Date.now()}`,
      week,
      subject: activeSubject,
      className: config.className,
      strand: strand.trim() || 'General Strand',
      subStrand: subStrand.trim(),
      contentStandard: contentStandard.trim(),
      indicator: indicator.trim(),
      starter: starter.trim(),
      mainActivity: mainActivity.trim(),
      plenary: plenary.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setStrand('');
    setSubStrand('');
    setContentStandard('');
    setIndicator('');
    setStarter('');
    setMainActivity('');
    setPlenary('');
  };

  const handleSaveExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exTitle.trim()) return;
    onAddExercise({
      id: `ex-${Date.now()}`,
      week,
      subject: activeSubject,
      className: config.className,
      title: exTitle.trim(),
      exerciseType: exType,
      maxScore: Math.max(1, exMaxScore),
      instructions: exInstructions.trim(),
      dueDate: exDueDate,
    });
    setExTitle('');
    setExInstructions('');
    setExDueDate('');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#e2e9e5] dark:border-[#1f322c] pb-5">
        <h2 className="text-2xl font-bold tracking-tight text-[#0d241c] dark:text-white">
          {mode === 'lesson' ? 'Lesson notes' : 'Teaching notes & exercises'}
        </h2>
        <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
          {mode === 'lesson'
            ? 'Prepare curriculum-aligned weekly lesson notes for your class.'
            : 'Track class exercises, homework, and projects aligned with your weekly notes.'}
        </p>
      </div>

      {mode === 'lesson' ? (
        <>
          <form
            onSubmit={handleSaveLesson}
            className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="ln-week" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Week
                </label>
                <select
                  id="ln-week"
                  value={week}
                  onChange={(e) => setWeek(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                >
                  {Array.from({ length: 12 }, (_, i) => `Week ${i + 1}`).map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ln-subject" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Subject
                </label>
                <select
                  id="ln-subject"
                  value={activeSubject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                >
                  {subjects.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ln-strand" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Strand
                </label>
                <input
                  id="ln-strand"
                  type="text"
                  required
                  value={strand}
                  onChange={(e) => setStrand(e.target.value)}
                  placeholder="e.g. Number"
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="ln-substrand" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Sub-strand
                </label>
                <input
                  id="ln-substrand"
                  type="text"
                  value={subStrand}
                  onChange={(e) => setSubStrand(e.target.value)}
                  placeholder="e.g. Fractions"
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ln-std" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Content standard
                </label>
                <input
                  id="ln-std"
                  type="text"
                  value={contentStandard}
                  onChange={(e) => setContentStandard(e.target.value)}
                  placeholder="Standard reference & outcome"
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="ln-ind" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Indicator
                </label>
                <input
                  id="ln-ind"
                  type="text"
                  value={indicator}
                  onChange={(e) => setIndicator(e.target.value)}
                  placeholder="Learners will be able to..."
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="ln-starter" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Phase 1: Starter
                </label>
                <textarea
                  id="ln-starter"
                  rows={3}
                  value={starter}
                  onChange={(e) => setStarter(e.target.value)}
                  placeholder="Warm-up activity"
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white resize-none"
                />
              </div>
              <div>
                <label htmlFor="ln-main" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Phase 2: Main lesson
                </label>
                <textarea
                  id="ln-main"
                  rows={3}
                  value={mainActivity}
                  onChange={(e) => setMainActivity(e.target.value)}
                  placeholder="Core teaching steps"
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white resize-none"
                />
              </div>
              <div>
                <label htmlFor="ln-plenary" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Phase 3: Plenary / Reflection
                </label>
                <textarea
                  id="ln-plenary"
                  rows={3}
                  value={plenary}
                  onChange={(e) => setPlenary(e.target.value)}
                  placeholder="Wrap-up & learner check"
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d3b2e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#134e3e]"
              >
                <Plus className="h-4 w-4" />
                Save lesson note
              </button>
            </div>
          </form>

          <section className="space-y-3">
            {lessonNotes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#c7d3cd] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] p-6 text-sm text-[#4f665e] dark:text-[#98b1a8]">
                No lesson notes saved yet for {config.className}.
              </p>
            ) : (
              lessonNotes.map((note) => (
                <article
                  key={note.id}
                  className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#4f665e] dark:text-[#98b1a8] tabular-nums">
                      {note.week} · {note.subject} · {note.className} · {note.createdAt}
                    </p>
                    <h3 className="mt-1 font-semibold text-[#11211c] dark:text-white">
                      {note.strand}
                      {note.subStrand ? ` — ${note.subStrand}` : ''}
                    </h3>
                    {note.indicator && (
                      <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">
                        {note.indicator}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete lesson note ${note.strand}`}
                    onClick={() => onDeleteLessonNote(note.id)}
                    className="rounded-lg p-1.5 text-[#637971] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </article>
              ))
            )}
          </section>
        </>
      ) : (
        <>
          <form
            onSubmit={handleSaveExercise}
            className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="ex-week" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Week
                </label>
                <select
                  id="ex-week"
                  value={week}
                  onChange={(e) => setWeek(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                >
                  {Array.from({ length: 12 }, (_, i) => `Week ${i + 1}`).map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ex-subject" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Subject
                </label>
                <select
                  id="ex-subject"
                  value={activeSubject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                >
                  {subjects.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ex-type" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Type
                </label>
                <select
                  id="ex-type"
                  value={exType}
                  onChange={(e) => setExType(e.target.value as TeachingExercise['exerciseType'])}
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                >
                  <option value="Class Exercise">Class Exercise</option>
                  <option value="Homework">Homework</option>
                  <option value="Group Project">Group Project</option>
                  <option value="Quiz">Quiz</option>
                </select>
              </div>
              <div>
                <label htmlFor="ex-max" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Total marks
                </label>
                <input
                  id="ex-max"
                  type="number"
                  min={1}
                  max={100}
                  value={exMaxScore}
                  onChange={(e) => setExMaxScore(Number(e.target.value) || 20)}
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm tabular-nums text-[#11211c] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="ex-title" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Exercise title
                </label>
                <input
                  id="ex-title"
                  type="text"
                  required
                  value={exTitle}
                  onChange={(e) => setExTitle(e.target.value)}
                  placeholder="e.g. Comparing equivalent fractions"
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="ex-due" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                  Due date
                </label>
                <input
                  id="ex-due"
                  type="date"
                  value={exDueDate}
                  onChange={(e) => setExDueDate(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm tabular-nums text-[#11211c] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ex-inst" className="block text-xs font-medium text-[#354c44] dark:text-[#bdd1ca]">
                Questions / instructions
              </label>
              <textarea
                id="ex-inst"
                rows={2}
                value={exInstructions}
                onChange={(e) => setExInstructions(e.target.value)}
                placeholder="Instructions for learners"
                className="mt-1.5 w-full rounded-lg border border-[#cfd9d4] dark:border-[#2a423a] bg-white dark:bg-[#0e1915] px-3 py-2 text-sm text-[#11211c] dark:text-white resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d3b2e] px-5 py-2 text-sm font-semibold text-white hover:bg-[#134e3e]"
              >
                <Plus className="h-4 w-4" />
                Save exercise
              </button>
            </div>
          </form>

          <section className="space-y-3">
            {exercises.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#c7d3cd] dark:border-[#2a423a] bg-white dark:bg-[#121f1b] p-6 text-sm text-[#4f665e] dark:text-[#98b1a8]">
                No teaching exercises recorded yet.
              </p>
            ) : (
              exercises.map((ex) => (
                <article
                  key={ex.id}
                  className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] p-5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#4f665e] dark:text-[#98b1a8] tabular-nums">
                      {ex.week} · {ex.subject} · {ex.exerciseType} · {ex.maxScore} marks
                      {ex.dueDate ? ` · Due ${ex.dueDate}` : ''}
                    </p>
                    <h3 className="mt-1 font-semibold text-[#11211c] dark:text-white">{ex.title}</h3>
                    {ex.instructions && (
                      <p className="mt-1 text-sm text-[#4a5f58] dark:text-[#a8beb6]">{ex.instructions}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete exercise ${ex.title}`}
                    onClick={() => onDeleteExercise(ex.id)}
                    className="rounded-lg p-1.5 text-[#637971] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </article>
              ))
            )}
          </section>
        </>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
        >
          {mode === 'lesson' ? 'Continue to teaching notes' : 'Continue to submit portal'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
