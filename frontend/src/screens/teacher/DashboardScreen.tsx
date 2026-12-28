import { Camera, ChevronRight, Plus } from 'lucide-react';
import type { AttendanceSession, Subject } from '../../types';
import { computeAverageAttendance, formatRelativeDateLabel } from '../../utils/attendance';
import { StatusBadge } from '../../components/StatusBadge';

interface TeacherDashboardScreenProps {
  subjects: Subject[];
  sessions: AttendanceSession[];
  onTakeAttendance: () => void;
  onViewAllRecords: () => void;
  onOpenSession: (sessionId: string) => void;
  onCreateSubject: () => void;
}

export function TeacherDashboardScreen({
  subjects,
  sessions,
  onTakeAttendance,
  onViewAllRecords,
  onOpenSession,
  onCreateSubject,
}: TeacherDashboardScreenProps) {
  const totalStudents = subjects.reduce((sum, s) => sum + s.enrolledCount, 0);
  const avgAttendance = computeAverageAttendance(sessions);
  const recentSessions = sessions.slice(0, 3);
  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h1 className="text-[28px] md:text-[26px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            <span className="md:hidden">Dashboard</span>
            <span className="hidden md:inline">Teacher dashboard</span>
          </h1>
          <p className="mt-0.5 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            {todayFormatted}
          </p>
        </div>

        <button
          type="button"
          onClick={onTakeAttendance}
          className="w-full md:w-auto min-h-[48px] md:min-h-[42px] px-5 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          <span>Take attendance</span>
        </button>
      </div>

      {/* KPI Strip */}
      <section aria-label="Summary metrics" className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
          <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
            <span className="md:hidden">Subjects</span>
            <span className="hidden md:inline">Total subjects</span>
          </p>
          <p className="mt-2 text-[28px] font-bold tracking-tight tabular-nums text-[#161614] dark:text-[#F3F3EE] leading-none">
            {subjects.length}
          </p>
          <p className="mt-2 hidden md:block text-xs text-[#5C5D56] dark:text-[#9A9C92]">
            Active this semester
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
          <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
            <span className="md:hidden">Students</span>
            <span className="hidden md:inline">Enrolled students</span>
          </p>
          <p className="mt-2 text-[28px] font-bold tracking-tight tabular-nums text-[#161614] dark:text-[#F3F3EE] leading-none">
            {totalStudents}
          </p>
          <p className="mt-2 hidden md:block text-xs text-[#5C5D56] dark:text-[#9A9C92]">
            Across {subjects.length} {subjects.length === 1 ? 'subject' : 'subjects'}
          </p>
        </div>

        <div className="hidden md:block p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
          <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
            Average attendance
          </p>
          <p className="mt-2 text-[28px] font-bold tracking-tight tabular-nums text-[#161614] dark:text-[#F3F3EE] leading-none">
            {avgAttendance.toFixed(1)}%
          </p>
          <p className="mt-2 text-xs text-[#5C5D56] dark:text-[#9A9C92]">
            Last {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
          </p>
        </div>
      </section>

      {/* Recent Sessions */}
      <section className="mt-8">
        <div className="flex items-center justify-between gap-4 mb-3.5">
          <h2 className="text-[17px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            Recent sessions
          </h2>
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={onViewAllRecords}
              className="text-xs sm:text-sm font-medium underline underline-offset-2 text-[#161614] dark:text-[#F3F3EE] hover:opacity-75 cursor-pointer whitespace-nowrap"
            >
              <span className="md:hidden">View all</span>
              <span className="hidden md:inline">View all records</span>
            </button>
          )}
        </div>

        {recentSessions.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
            <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
              No sessions yet
            </p>
            <p className="mt-1 text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
              Create a subject or snap a classroom photo to record your first session.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onCreateSubject}
                className="px-4 py-2 rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create subject</span>
              </button>
              <button
                type="button"
                onClick={onTakeAttendance}
                className="px-4 py-2 rounded-xl bg-[#20211F] text-white dark:bg-[#C4F35E] dark:text-[#141513] text-xs font-semibold cursor-pointer"
              >
                Take attendance
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="md:hidden flex flex-col gap-3">
              {recentSessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => onOpenSession(session.id)}
                  className="w-full text-left p-4 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] hover:border-[#20211F] dark:hover:border-[#C4F35E] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-[#161614] dark:text-[#F3F3EE] truncate">
                      {session.subjectCode} · {session.subjectName.split('&')[0].trim()}
                    </p>
                    <p className="mt-1 text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                      {formatRelativeDateLabel(session.isoDate, session.dateLabel, session.timeRange)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge
                      variant="present"
                      label={`${session.presentCount}/${session.totalCount}`}
                      compact
                    />
                    <ChevronRight className="w-4 h-4 text-[#5C5D56] dark:text-[#9A9C92]" aria-hidden="true" />
                  </div>
                </button>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFEFEA] dark:bg-[#222420] text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
                    <th className="py-3 px-5 font-medium">Subject</th>
                    <th className="py-3 px-4 font-medium">Date &amp; time</th>
                    <th className="py-3 px-4 font-medium">Present</th>
                    <th className="py-3 px-4 font-medium">Absent</th>
                    <th className="py-3 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE6] dark:divide-[#292B26] text-sm">
                  {recentSessions.map((session) => (
                    <tr
                      key={session.id}
                      className="hover:bg-[#FAFAF7] dark:hover:bg-[#21221E] transition-colors"
                    >
                      <td className="py-4 px-5 font-semibold text-[#161614] dark:text-[#F3F3EE]">
                        {session.subjectCode} · {session.subjectName}
                      </td>
                      <td className="py-4 px-4 text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums whitespace-nowrap">
                        {session.dateLabel}, {session.timeRange.split('–')[0]?.trim()}
                      </td>
                      <td className="py-4 px-4">
                        <StatusBadge
                          variant="present"
                          label={`${session.presentCount} Present`}
                          compact
                        />
                      </td>
                      <td className="py-4 px-4 tabular-nums text-[#161614] dark:text-[#E5E6DF]">
                        {session.absentCount}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenSession(session.id)}
                          className="text-xs font-semibold underline underline-offset-2 text-[#161614] dark:text-[#F3F3EE] hover:opacity-75 cursor-pointer"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
