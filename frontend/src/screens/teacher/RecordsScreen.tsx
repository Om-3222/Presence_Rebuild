import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import type { AttendanceSession, Subject } from '../../types';
import {
  buildRecordsCsv,
  buildSessionRosterCsv,
  filterSessions,
  triggerCsvDownload,
  type DateRangeFilter,
} from '../../utils/attendance';
import { StatusBadge } from '../../components/StatusBadge';

interface TeacherRecordsScreenProps {
  subjects: Subject[];
  sessions: AttendanceSession[];
  onOpenSession: (sessionId: string) => void;
  onNotify: (text: string) => void;
}

export function TeacherRecordsScreen({
  subjects,
  sessions,
  onOpenSession,
  onNotify,
}: TeacherRecordsScreenProps) {
  const [subjectId, setSubjectId] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('30d');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => filterSessions(sessions, { subjectId, dateRange, query }),
    [sessions, subjectId, dateRange, query],
  );

  const handleExportAll = () => {
    if (filtered.length === 0) return;
    triggerCsvDownload('presence-attendance-records.csv', buildRecordsCsv(filtered));
    onNotify(`Exported ${filtered.length} session ${filtered.length === 1 ? 'record' : 'records'} to CSV`);
  };

  const handleExportOne = (session: AttendanceSession) => {
    triggerCsvDownload(
      `presence-${session.subjectCode.toLowerCase()}-${session.isoDate}.csv`,
      buildSessionRosterCsv(session),
    );
    onNotify(`Exported ${session.subjectCode} (${session.dateLabel}) CSV`);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] md:text-[26px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            <span className="md:hidden">Records</span>
            <span className="hidden md:inline">Attendance records</span>
          </h1>
          <p className="mt-0.5 hidden md:block text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Filter saved sessions, view session details, and export CSV reports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAll}
          disabled={filtered.length === 0}
          className="min-h-[42px] px-4 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="mt-5 md:p-3.5 md:rounded-2xl md:bg-white md:dark:bg-[#1B1C19] md:border md:border-[#E6E6E0] md:dark:border-[#2C2D28] grid grid-cols-2 md:flex md:items-center gap-3">
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          aria-label="Filter by subject"
          className="h-10 px-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-xs sm:text-sm font-medium text-[#161614] dark:text-[#F3F3EE] md:min-w-[210px] cursor-pointer"
        >
          <option value="all">All subjects</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.code} · {subject.name}
            </option>
          ))}
        </select>

        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
          aria-label="Filter by date range"
          className="h-10 px-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-xs sm:text-sm font-medium text-[#161614] dark:text-[#F3F3EE] md:min-w-[155px] cursor-pointer"
        >
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="semester">This semester</option>
          <option value="all">All time</option>
        </select>

        <div className="relative col-span-2 md:flex-1">
          <Search
            className="w-4 h-4 text-[#808278] dark:text-[#9A9C92] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by subject, section, or date..."
            aria-label="Search attendance records"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93]"
          />
        </div>
      </div>

      {/* Results */}
      {sessions.length === 0 ? (
        <div className="mt-6 p-10 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
          <p className="text-base font-semibold text-[#161614] dark:text-[#F3F3EE]">
            No attendance records yet
          </p>
          <p className="mt-1 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Saved attendance sessions will appear here after you confirm a review.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 p-10 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
          <p className="text-base font-semibold text-[#161614] dark:text-[#F3F3EE]">
            No filter matches
          </p>
          <p className="mt-1 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Try changing the subject filter, date range, or search term.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubjectId('all');
              setDateRange('all');
              setQuery('');
            }}
            className="mt-4 px-4 py-2 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards */}
          <div className="md:hidden mt-4 flex flex-col gap-3">
            {filtered.map((session) => (
              <article
                key={session.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-bold text-[#161614] dark:text-[#F3F3EE]">
                      {session.subjectCode} · {session.section}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                      {session.dateLabel} · {session.timeRange}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] tabular-nums shrink-0">
                    {session.totalCount} total
                  </span>
                </div>

                <div className="mt-3.5 pt-3 border-t border-[#ECECE6] dark:border-[#292B26] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <StatusBadge variant="present" label={String(session.presentCount)} compact />
                    <StatusBadge variant="absent" label={String(session.absentCount)} compact />
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSession(session.id)}
                    className="text-xs font-semibold underline underline-offset-2 text-[#161614] dark:text-[#F3F3EE] cursor-pointer"
                  >
                    View details
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block mt-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFEFEA] dark:bg-[#222420] text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
                  <th className="py-3 px-5 font-medium">Subject</th>
                  <th className="py-3 px-4 font-medium">Section</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Time</th>
                  <th className="py-3 px-4 font-medium">Present</th>
                  <th className="py-3 px-4 font-medium">Absent</th>
                  <th className="py-3 px-4 font-medium">Total</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] dark:divide-[#292B26] text-sm">
                {filtered.map((session) => (
                  <tr
                    key={session.id}
                    className="hover:bg-[#FAFAF7] dark:hover:bg-[#21221E] transition-colors"
                  >
                    <td className="py-3.5 px-5 font-semibold text-[#161614] dark:text-[#F3F3EE]">
                      {session.subjectCode} · {session.subjectName.split('&')[0].trim()}
                    </td>
                    <td className="py-3.5 px-4 text-[#5C5D56] dark:text-[#A8AA9F]">
                      {session.section}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#161614] dark:text-[#E5E6DF] whitespace-nowrap">
                      {session.dateLabel}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#5C5D56] dark:text-[#A8AA9F] whitespace-nowrap">
                      {session.timeRange}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge variant="present" label={String(session.presentCount)} compact />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge variant="absent" label={String(session.absentCount)} compact />
                    </td>
                    <td className="py-3.5 px-4 font-semibold tabular-nums text-[#161614] dark:text-[#F3F3EE]">
                      {session.totalCount}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenSession(session.id)}
                        className="text-xs font-semibold underline underline-offset-2 text-[#161614] dark:text-[#F3F3EE] hover:opacity-75 cursor-pointer mr-3"
                      >
                        View details
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportOne(session)}
                        aria-label={`Download CSV for ${session.subjectCode} on ${session.dateLabel}`}
                        className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F] hover:text-[#161614] dark:hover:text-[#F3F3EE] cursor-pointer"
                      >
                        CSV
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
