import { useState } from 'react';
import { Mic, Plus } from 'lucide-react';
import type { StudentSubjectProgress, Subject } from '../../types';
import { computeAttendancePct } from '../../utils/attendance';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StatusBadge } from '../../components/StatusBadge';

interface StudentDashboardScreenProps {
  enrolledSubjects: Subject[];
  progressMap: Record<string, StudentSubjectProgress>;
  onJoinSubject: () => void;
  onEnrollVoice: () => void;
  onOpenSubject: (subjectId: string) => void;
  onLeaveSubject: (subjectId: string) => void;
}

export function StudentDashboardScreen({
  enrolledSubjects,
  progressMap,
  onJoinSubject,
  onEnrollVoice,
  onOpenSubject,
  onLeaveSubject,
}: StudentDashboardScreenProps) {
  const [leavingSubject, setLeavingSubject] = useState<Subject | null>(null);

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] md:text-[26px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            My subjects
          </h1>
          <p className="mt-0.5 hidden md:block text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Track your attendance percentage or join a new subject with a code.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEnrollVoice}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Voice profile</span>
          </button>
          <button
            type="button"
            onClick={onJoinSubject}
            className="min-h-[42px] px-4 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Join subject</span>
          </button>
        </div>
      </div>

      {enrolledSubjects.length === 0 ? (
        <div className="mt-8 p-10 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
          <p className="text-base font-semibold text-[#161614] dark:text-[#F3F3EE]">
            No subjects joined yet
          </p>
          <p className="mt-1 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Enter the subject code shared by your teacher or browse Available subjects.
          </p>
          <button
            type="button"
            onClick={onJoinSubject}
            className="mt-5 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#20211F] text-white dark:bg-[#C4F35E] dark:text-[#141513] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Join subject</span>
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {enrolledSubjects.map((subject) => {
            const progress = progressMap[subject.id] ?? {
              subjectId: subject.id,
              attended: 0,
              total: 0,
              history: [],
            };
            const pct =
              progress.total > 0
                ? computeAttendancePct(progress.attended, progress.total)
                : 100;
            const isLow = progress.total > 0 && pct < 75;

            return (
              <article
                key={subject.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] hover:border-[#20211F]/40 dark:hover:border-[#C4F35E]/50 transition-colors flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onOpenSubject(subject.id)}
                  className="w-full text-left cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[17px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE] group-hover:underline underline-offset-2">
                        {subject.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
                        {subject.code} · {subject.teacherName}
                      </p>
                    </div>
                    <span className="text-[22px] font-bold tracking-tight tabular-nums text-[#161614] dark:text-[#F3F3EE] leading-none shrink-0">
                      {progress.total > 0 ? `${pct}%` : 'New'}
                    </span>
                  </div>

                  {/* Lime Progress Bar */}
                  <div className="mt-4 h-1.5 w-full rounded-full bg-[#EFEFEA] dark:bg-[#2A2C27] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#C4F35E]"
                      style={{ width: `${progress.total > 0 ? pct : 0}%` }}
                    />
                  </div>
                </button>

                <div className="mt-4 pt-3.5 border-t border-[#ECECE6] dark:border-[#292B26] flex items-center justify-between gap-3">
                  {isLow ? (
                    <StatusBadge
                      variant="warning"
                      label={`Below 75% (${progress.attended} / ${progress.total})`}
                      compact
                    />
                  ) : (
                    <span className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                      {progress.total > 0
                        ? `${progress.attended} / ${progress.total} sessions attended`
                        : 'No sessions recorded yet'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setLeavingSubject(subject)}
                    className="text-xs font-semibold text-[#B91C1C] hover:text-[#7F1D1D] dark:text-[#F87171] dark:hover:text-[#FCA5A5] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="md:hidden">Leave</span>
                    <span className="hidden md:inline">Leave subject</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(leavingSubject)}
        title={`Leave ${leavingSubject?.code ?? 'subject'}?`}
        description={`You will be removed from ${leavingSubject?.name ?? 'this subject'} and can rejoin anytime with the joining code.`}
        confirmLabel="Leave subject"
        destructive
        onConfirm={() => {
          if (leavingSubject) onLeaveSubject(leavingSubject.id);
        }}
        onClose={() => setLeavingSubject(null)}
      />
    </div>
  );
}
