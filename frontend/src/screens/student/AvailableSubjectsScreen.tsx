import { useState } from 'react';
import { Loader2, Plus, Search } from 'lucide-react';
import type { Subject } from '../../types';

interface AvailableSubjectsScreenProps {
  availableSubjects: Subject[];
  onJoinByCode: () => void;
  onQuickJoin: (subjectCode: string) => Promise<void>;
}

export function AvailableSubjectsScreen({
  availableSubjects,
  onJoinByCode,
  onQuickJoin,
}: AvailableSubjectsScreenProps) {
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = availableSubjects.filter((subj) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      subj.name.toLowerCase().includes(q) ||
      subj.code.toLowerCase().includes(q) ||
      subj.section.toLowerCase().includes(q) ||
      subj.teacherName.toLowerCase().includes(q)
    );
  });

  const handleJoin = async (subject: Subject) => {
    setJoiningId(subject.id);
    try {
      await onQuickJoin(subject.code);
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] md:text-[26px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
            Available subjects
          </h1>
          <p className="mt-0.5 hidden md:block text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Browse subjects you haven&apos;t joined yet or enter a subject code.
          </p>
        </div>

        <button
          type="button"
          onClick={onJoinByCode}
          className="min-h-[42px] px-4 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Join by code</span>
        </button>
      </div>

      {availableSubjects.length > 0 && (
        <div className="mt-5 relative w-full sm:max-w-[320px]">
          <Search
            className="w-4 h-4 text-[#808278] dark:text-[#9A9C92] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, code, or teacher"
            aria-label="Search available subjects"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93]"
          />
        </div>
      )}

      {availableSubjects.length === 0 ? (
        <div className="mt-8 p-10 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
          <p className="text-base font-semibold text-[#161614] dark:text-[#F3F3EE]">
            No available subjects
          </p>
          <p className="mt-1 text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            You have joined all available subjects, or no subjects have been created yet.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 p-8 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
          <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
            No subjects match &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-2 text-xs font-semibold underline underline-offset-2 text-[#161614] dark:text-[#C4F35E] cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((subject) => {
            const isJoining = joiningId === subject.id;
            return (
              <article
                key={subject.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <h2 className="text-[17px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE] truncate">
                    {subject.name}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] truncate">
                    {subject.code} · {subject.section}
                    {subject.teacherName ? ` · @${subject.teacherName}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleJoin(subject)}
                  disabled={joiningId !== null}
                  className="min-h-[40px] px-4 rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isJoining ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isJoining ? 'Joining…' : 'Join'}</span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
