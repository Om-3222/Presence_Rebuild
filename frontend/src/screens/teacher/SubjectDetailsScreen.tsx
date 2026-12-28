import { useState } from 'react';
import { ArrowLeft, Camera, Check, Copy, Link2 } from 'lucide-react';
import type { Subject } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

interface TeacherSubjectDetailsScreenProps {
  subject: Subject;
  onBack: () => void;
  onTakeAttendance: (subjectId: string) => void;
  onCopy: (label: string, value: string) => void;
}

export function TeacherSubjectDetailsScreen({
  subject,
  onBack,
  onTakeAttendance,
  onCopy,
}: TeacherSubjectDetailsScreenProps) {
  const [tab, setTab] = useState<'enrolled' | 'empty'>('enrolled');
  const [copiedCode, setCopiedCode] = useState(false);

  const visibleRoster = tab === 'enrolled' ? subject.roster : [];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start md:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to subjects"
            className="hidden md:inline-flex w-10 h-10 rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] items-center justify-center text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-[26px] md:text-[24px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
              {subject.name}
            </h1>
            <p className="mt-0.5 text-xs md:text-sm font-mono text-[#5C5D56] dark:text-[#A8AA9F]">
              {subject.code} · {subject.section}
              <span className="md:hidden font-sans"> · {subject.enrolledCount} students enrolled</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onTakeAttendance(subject.id)}
          className="w-full md:w-auto min-h-[46px] md:min-h-[42px] px-5 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          <span>Take attendance</span>
        </button>
      </div>

      {/* Summary & Join Code Cards */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="hidden md:flex md:col-span-4 flex-col justify-between p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]">
          <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
            Total enrolled students
          </p>
          <p className="mt-4 text-[34px] font-bold tracking-tight tabular-nums text-[#161614] dark:text-[#F3F3EE] leading-none">
            {subject.enrolledCount}
          </p>
        </div>

        <div className="md:col-span-8 p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
              <span className="md:hidden">Joining code</span>
              <span className="hidden md:inline">Student joining code</span>
            </p>
            <p className="mt-1 font-mono text-[22px] font-bold tracking-wider text-[#161614] dark:text-[#F3F3EE] tabular-nums">
              {subject.joinCode}
            </p>
            <p className="mt-1 hidden md:block text-xs text-[#5C5D56] dark:text-[#9A9C92]">
              Share this code or invite link so students can join {subject.code}.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCopy('Joining code', subject.joinCode);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="px-3.5 py-2 min-h-[40px] rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copied' : 'Copy code'}</span>
            </button>
            <button
              type="button"
              onClick={() => onCopy('Invite link', `https://presence.app/join/${subject.joinCode}`)}
              className="hidden sm:inline-flex px-3.5 py-2 min-h-[40px] rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Share link</span>
            </button>
          </div>
        </div>
      </div>

      {/* View Toggle */}
      <div
        role="tablist"
        aria-label="Roster filter"
        className="mt-6 inline-flex p-1 rounded-xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'enrolled'}
          onClick={() => setTab('enrolled')}
          className={`px-4 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'enrolled'
              ? 'bg-[#C4F35E] text-[#141513]'
              : 'text-[#5C5D56] dark:text-[#A8AA9F] hover:text-[#161614] dark:hover:text-[#F3F3EE]'
          }`}
        >
          Enrolled ({subject.enrolledCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'empty'}
          onClick={() => setTab('empty')}
          className={`px-4 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'empty'
              ? 'bg-[#C4F35E] text-[#141513]'
              : 'text-[#5C5D56] dark:text-[#A8AA9F] hover:text-[#161614] dark:hover:text-[#F3F3EE]'
          }`}
        >
          Pending (0)
        </button>
      </div>

      {/* Roster */}
      <section className="mt-4 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] overflow-hidden">
        <div className="px-5 py-3.5 flex items-center justify-between border-b border-[#ECECE6] dark:border-[#292B26]">
          <h2 className="text-sm font-bold text-[#161614] dark:text-[#F3F3EE]">
            {tab === 'enrolled' ? 'Enrolled students' : 'Pending enrollments'}
          </h2>
          {tab === 'enrolled' && (
            <span className="text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
              Showing {visibleRoster.length} of {subject.enrolledCount}
            </span>
          )}
        </div>

        {visibleRoster.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
              No pending students
            </p>
            <p className="mt-1 text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
              Students who join with code <span className="font-mono font-semibold">{subject.joinCode}</span> appear here immediately.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile List */}
            <ul className="md:hidden divide-y divide-[#ECECE6] dark:divide-[#292B26]">
              {visibleRoster.map((student) => (
                <li
                  key={student.studentId}
                  className="px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
                      {student.name}
                    </p>
                    <p className="font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                      {student.rollId}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE] tabular-nums">
                    {student.attendancePct}%
                  </span>
                </li>
              ))}
            </ul>

            {/* Desktop Table */}
            <table className="hidden md:table w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFEFEA] dark:bg-[#222420] text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
                  <th className="py-3 px-5 font-medium">Student name</th>
                  <th className="py-3 px-4 font-medium">Student ID</th>
                  <th className="py-3 px-4 font-medium">Face profile</th>
                  <th className="py-3 px-5 font-medium text-right">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] dark:divide-[#292B26] text-sm">
                {visibleRoster.map((student) => (
                  <tr key={student.studentId}>
                    <td className="py-3.5 px-5 font-semibold text-[#161614] dark:text-[#F3F3EE]">
                      {student.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                      {student.rollId}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge variant="verified" label="Verified" compact />
                    </td>
                    <td className="py-3.5 px-5 text-right font-semibold text-[#161614] dark:text-[#F3F3EE] tabular-nums">
                      {student.attendancePct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </div>
  );
}
