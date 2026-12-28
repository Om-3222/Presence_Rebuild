import { ArrowLeft, Download } from 'lucide-react';
import type { AttendanceSession } from '../../types';
import {
  buildSessionRosterCsv,
  computeAttendancePct,
  triggerCsvDownload,
} from '../../utils/attendance';
import { StatusBadge } from '../../components/StatusBadge';

interface TeacherSessionDetailsScreenProps {
  session: AttendanceSession;
  onBack: () => void;
  onNotify: (text: string) => void;
}

export function TeacherSessionDetailsScreen({
  session,
  onBack,
  onNotify,
}: TeacherSessionDetailsScreenProps) {
  const presentPct = computeAttendancePct(session.presentCount, session.totalCount);

  const handleExport = () => {
    triggerCsvDownload(
      `presence-${session.subjectCode.toLowerCase()}-${session.isoDate}.csv`,
      buildSessionRosterCsv(session),
    );
    onNotify(`Exported ${session.subjectCode} (${session.dateLabel}) CSV`);
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start md:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to records"
            className="hidden md:inline-flex w-10 h-10 rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] items-center justify-center text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-[26px] md:text-[24px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
              {session.subjectName}
            </h1>
            <p className="mt-0.5 text-xs md:text-sm text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
              {session.subjectCode} · {session.section} · {session.dateLabel} · {session.timeRange}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="hidden md:inline-flex min-h-[42px] px-4 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-3 gap-3 md:gap-4">
        <div className="p-4 md:p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
          <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
            <span className="md:hidden">Total</span>
            <span className="hidden md:inline">Total students</span>
          </p>
          <p className="mt-2 text-[26px] md:text-[30px] font-bold tracking-tight tabular-nums text-[#161614] dark:text-[#F3F3EE] leading-none">
            {session.totalCount}
          </p>
        </div>

        <div className="p-4 md:p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
          <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">Present</p>
          <div className="mt-2 flex items-baseline gap-2.5">
            <p className="text-[26px] md:text-[30px] font-bold tracking-tight tabular-nums text-[#166534] dark:text-[#86EFAC] leading-none">
              {session.presentCount}
            </p>
            <span className="hidden md:inline-block px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-[#ECFDF3] text-[#166534] dark:bg-[#0D3B20] dark:text-[#86EFAC]">
              {presentPct}%
            </span>
          </div>
        </div>

        <div className="p-4 md:p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
          <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">Absent</p>
          <p className="mt-2 text-[26px] md:text-[30px] font-bold tracking-tight tabular-nums text-[#991B1B] dark:text-[#FCA5A5] leading-none">
            {session.absentCount}
          </p>
        </div>
      </div>

      {/* Mobile Export Button */}
      <button
        type="button"
        onClick={handleExport}
        className="md:hidden mt-4 w-full min-h-[46px] rounded-xl bg-[#20211F] text-white dark:bg-[#C4F35E] dark:text-[#141513] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Export CSV</span>
      </button>

      {/* Roster */}
      <section className="mt-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] overflow-hidden">
        <div className="hidden md:flex px-5 py-3.5 items-center justify-between border-b border-[#ECECE6] dark:border-[#292B26]">
          <h2 className="text-sm font-bold text-[#161614] dark:text-[#F3F3EE]">
            Session roster (saved)
          </h2>
          <span className="text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
            Read-only record
          </span>
        </div>

        {/* Mobile List */}
        <ul className="md:hidden divide-y divide-[#ECECE6] dark:divide-[#292B26]">
          {session.roster.map((entry) => (
            <li
              key={entry.studentId}
              className="px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[15px] font-semibold text-[#161614] dark:text-[#F3F3EE]">
                  {entry.name}
                </p>
                <p className="font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                  {entry.rollId}
                </p>
              </div>
              <StatusBadge
                variant={entry.status === 'present' ? 'present' : 'absent'}
                label={entry.status === 'present' ? 'Present' : 'Absent'}
                compact
              />
            </li>
          ))}
        </ul>

        {/* Desktop Table */}
        <table className="hidden md:table w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#EFEFEA] dark:bg-[#222420] text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
              <th className="py-3 px-5 font-medium">Student name</th>
              <th className="py-3 px-4 font-medium">Student ID</th>
              <th className="py-3 px-5 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECECE6] dark:divide-[#292B26] text-sm">
            {session.roster.map((entry) => (
              <tr key={entry.studentId}>
                <td className="py-3.5 px-5 font-semibold text-[#161614] dark:text-[#F3F3EE]">
                  {entry.name}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                  {entry.rollId}
                </td>
                <td className="py-3.5 px-5 text-right">
                  <StatusBadge
                    variant={entry.status === 'present' ? 'present' : 'absent'}
                    label={entry.status === 'present' ? 'Present' : 'Absent'}
                    compact
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
