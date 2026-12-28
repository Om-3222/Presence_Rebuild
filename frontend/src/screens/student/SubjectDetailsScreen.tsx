import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { StudentSubjectProgress, Subject } from '../../types';
import { computeAttendancePct } from '../../utils/attendance';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StatusBadge } from '../../components/StatusBadge';

interface StudentSubjectDetailsScreenProps {
  subject: Subject;
  progress: StudentSubjectProgress;
  onBack: () => void;
  onLeaveSubject: (subjectId: string) => void;
}

export function StudentSubjectDetailsScreen({
  subject,
  progress,
  onBack,
  onLeaveSubject,
}: StudentSubjectDetailsScreenProps) {
  const [confirmLeave, setConfirmLeave] = useState(false);

  const pct =
    progress.total > 0
      ? computeAttendancePct(progress.attended, progress.total)
      : 100;
  const absentCount = Math.max(0, progress.total - progress.attended);

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start md:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to my subjects"
            className="hidden md:inline-flex w-10 h-10 rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] items-center justify-center text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-[26px] md:text-[24px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
              {subject.name}
            </h1>
            <p className="mt-0.5 text-xs md:text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
              {subject.code} · {subject.section} · {subject.teacherName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setConfirmLeave(true)}
          className="hidden md:inline-flex min-h-[40px] px-4 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm font-semibold text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#491010] items-center transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Leave subject
        </button>
      </div>

      {/* Overall Attendance Card */}
      <section className="mt-6 p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
              Overall attendance
            </p>
            <p className="mt-1 text-sm font-medium text-[#161614] dark:text-[#E5E6DF] tabular-nums">
              {progress.total > 0
                ? `${progress.attended} of ${progress.total} sessions attended · ${absentCount} absent`
                : 'No sessions recorded yet'}
            </p>
          </div>
          <span className="text-[28px] font-bold tracking-tight tabular-nums text-[#161614] dark:text-[#F3F3EE] leading-none">
            {progress.total > 0 ? `${pct}%` : '—'}
          </span>
        </div>

        <div className="mt-4 h-2 w-full rounded-full bg-[#EFEFEA] dark:bg-[#2A2C27] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#C4F35E]"
            style={{ width: `${progress.total > 0 ? pct : 0}%` }}
          />
        </div>
      </section>

      {/* Session History */}
      <section className="mt-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#ECECE6] dark:border-[#292B26] bg-[#EFEFEA]/55 md:bg-transparent dark:bg-[#222420]/50 md:dark:bg-transparent">
          <h2 className="text-sm font-bold text-[#161614] dark:text-[#F3F3EE]">
            <span className="md:hidden">Session history</span>
            <span className="hidden md:inline">Session attendance history</span>
          </h2>
        </div>

        {progress.history.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
              No sessions yet
            </p>
            <p className="mt-1 text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
              Once your teacher saves attendance for {subject.code}, your history will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile List */}
            <ul className="md:hidden divide-y divide-[#ECECE6] dark:divide-[#292B26]">
              {progress.history.map((item) => (
                <li
                  key={item.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE] tabular-nums">
                      {item.dateLabel}
                    </p>
                    <p className="font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                      {item.timeRange}
                    </p>
                  </div>
                  <StatusBadge
                    variant={item.status === 'present' ? 'present' : 'absent'}
                    label={item.status === 'present' ? 'Present' : 'Absent'}
                    compact
                  />
                </li>
              ))}
            </ul>

            {/* Desktop Table */}
            <table className="hidden md:table w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFEFEA] dark:bg-[#222420] text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
                  <th className="py-3 px-5 font-medium">Session date</th>
                  <th className="py-3 px-4 font-medium">Time</th>
                  <th className="py-3 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] dark:divide-[#292B26] text-sm">
                {progress.history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 px-5 font-semibold tabular-nums text-[#161614] dark:text-[#F3F3EE]">
                      {item.dateLabel}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#5C5D56] dark:text-[#A8AA9F]">
                      {item.timeRange}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <StatusBadge
                        variant={item.status === 'present' ? 'present' : 'absent'}
                        label={item.status === 'present' ? 'Present' : 'Absent'}
                        compact
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      {/* Mobile Leave Button */}
      <button
        type="button"
        onClick={() => setConfirmLeave(true)}
        className="md:hidden mt-4 w-full min-h-[46px] rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm font-semibold text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#491010] transition-colors cursor-pointer"
      >
        Leave subject
      </button>

      <ConfirmDialog
        open={confirmLeave}
        title={`Leave ${subject.code}?`}
        description={`You will be removed from ${subject.name}. You can rejoin later with code ${subject.joinCode}.`}
        confirmLabel="Leave subject"
        destructive
        onConfirm={() => onLeaveSubject(subject.id)}
        onClose={() => setConfirmLeave(false)}
      />
    </div>
  );
}
