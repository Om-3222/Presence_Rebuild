import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { ReviewDraft } from '../../types';
import { ApiError } from '../../api/client';
import { computeDraftCounts } from '../../utils/attendance';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StatusBadge } from '../../components/StatusBadge';

interface ReviewAttendanceScreenProps {
  draft: ReviewDraft;
  onToggleStudent: (studentId: string) => void;
  onResolveUnmatched: (faceId: string, action: 'assign' | 'skip', studentId?: string) => void;
  onDiscard: () => void;
  onConfirmSave: () => Promise<void>;
}

export function ReviewAttendanceScreen({
  draft,
  onToggleStudent,
  onResolveUnmatched,
  onDiscard,
  onConfirmSave,
}: ReviewAttendanceScreenProps) {
  const [activeTab, setActiveTab] = useState<'review' | 'unmatched'>('review');
  const [query, setQuery] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [selectedAssignments, setSelectedAssignments] = useState<Record<string, string>>({});

  const counts = computeDraftCounts(
    draft.entries,
    draft.basePresentOffset,
    draft.baseAbsentOffset,
  );

  const pendingUnmatchedCount = draft.unmatchedFaces.filter(
    (f) => f.resolvedStatus === 'pending',
  ).length;

  const filteredEntries = draft.entries.filter((entry) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.rollId.toLowerCase().includes(q)
    );
  });

  const handleConfirm = async () => {
    setSaveError(null);
    setSaving(true);
    try {
      await onConfirmSave();
    } catch (err) {
      if (err instanceof ApiError) {
        setSaveError(err.detail);
      } else {
        setSaveError('Unable to save attendance. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Desktop Top Header */}
      <div className="hidden md:flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDiscardOpen(true)}
            aria-label="Back to take attendance"
            className="w-10 h-10 rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] flex items-center justify-center text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
              Review attendance · {draft.subjectCode}
            </h1>
            <p className="text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
              {draft.subjectName} · {draft.dateLabel}, {draft.timeRange}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setDiscardOpen(true)}
            disabled={saving}
            className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm font-semibold text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer whitespace-nowrap"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving}
            className="px-5 py-2.5 min-h-[42px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-60 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Confirm &amp; save</span>
          </button>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Review tabs"
        className="md:mt-5 inline-flex w-full md:w-auto p-1 rounded-xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'review'}
          onClick={() => setActiveTab('review')}
          className={`flex-1 md:flex-none px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'review'
              ? 'bg-[#C4F35E] text-[#141513]'
              : 'text-[#5C5D56] dark:text-[#A8AA9F] hover:text-[#161614] dark:hover:text-[#F3F3EE]'
          }`}
        >
          Reviewing (unsaved)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'unmatched'}
          onClick={() => setActiveTab('unmatched')}
          className={`flex-1 md:flex-none px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            activeTab === 'unmatched'
              ? 'bg-[#C4F35E] text-[#141513]'
              : 'text-[#5C5D56] dark:text-[#A8AA9F] hover:text-[#161614] dark:hover:text-[#F3F3EE]'
          }`}
        >
          Unmatched faces ({pendingUnmatchedCount})
        </button>
      </div>

      {/* Unsaved Warning Banner */}
      <div
        role="status"
        className="mt-4 p-3.5 sm:p-4 rounded-xl bg-[#FFF6E5] text-[#7C3F00] dark:bg-[#432800] dark:text-[#FDE68A] flex items-start gap-3"
      >
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs sm:text-sm">
          <p className="font-semibold md:hidden">Not saved yet</p>
          <p className="md:hidden mt-0.5 opacity-90">
            Tap Confirm to save this session to Records.
          </p>
          <p className="hidden md:block font-medium">
            Nothing is saved yet. Review the AI results (
            {draft.mode === 'voice'
              ? `${draft.totalSegments ?? 0} voice segments analysed`
              : `${draft.totalFacesDetected} faces detected`}
            ) and click Confirm &amp; save.
          </p>
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="mt-4 p-3.5 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#491010] dark:text-[#FCA5A5] text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{saveError}</span>
        </div>
      )}

      {/* Summary & Search Bar */}
      <div className="mt-4 p-4 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center justify-between md:justify-start gap-4">
          <div className="flex items-center gap-2 shrink-0">
            {draft.photos.slice(0, 3).map((photo, idx) => (
              <img
                key={photo.id}
                src={photo.url}
                alt={`Analysed photo ${idx + 1}`}
                className="w-12 h-9 sm:w-14 sm:h-10 rounded-lg object-cover border border-[#E6E6E0] dark:border-[#2C2D28]"
              />
            ))}
            <span className="hidden lg:inline text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F] ml-1 whitespace-nowrap tabular-nums">
              {draft.photos.length} {draft.photos.length === 1 ? 'photo' : 'photos'} analysed
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge variant="present" label={`${counts.present} Present`} compact />
            <StatusBadge variant="absent" label={`${counts.absent} Absent`} compact />
          </div>
        </div>

        <div className="relative w-full md:w-[260px]">
          <Search
            className="w-4 h-4 text-[#808278] dark:text-[#9A9C92] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student name or ID"
            aria-label="Search students"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93]"
          />
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'review' ? (
        <section className="mt-4 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] overflow-hidden">
          {filteredEntries.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
                No students match &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-2 text-xs font-semibold underline underline-offset-2 text-[#161614] dark:text-[#C4F35E] cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Rows */}
              <ul className="md:hidden divide-y divide-[#ECECE6] dark:divide-[#292B26]">
                {filteredEntries.map((entry) => (
                  <li
                    key={entry.studentId}
                    className="px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#161614] dark:text-[#F3F3EE] truncate">
                        {entry.name}
                      </p>
                      <p className="font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                        {entry.rollId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleStudent(entry.studentId)}
                      aria-label={`Mark ${entry.name} as ${entry.status === 'present' ? 'absent' : 'present'}`}
                      className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        entry.status === 'present'
                          ? 'bg-[#ECFDF3] text-[#166534] dark:bg-[#0D3B20] dark:text-[#86EFAC]'
                          : 'bg-[#FEF2F2] text-[#991B1B] dark:bg-[#5B1111] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {entry.status === 'present' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{entry.status === 'present' ? 'Present' : 'Absent'}</span>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Desktop Table */}
              <table className="hidden md:table w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFEFEA] dark:bg-[#222420] text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F]">
                    <th className="py-3 px-5 font-medium">Student</th>
                    <th className="py-3 px-4 font-medium">Student ID</th>
                    <th className="py-3 px-4 font-medium">Similarity</th>
                    <th className="py-3 px-5 font-medium text-right">Status (click to correct)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE6] dark:divide-[#292B26] text-sm">
                  {filteredEntries.map((entry) => (
                    <tr
                      key={entry.studentId}
                      className="hover:bg-[#FAFAF7] dark:hover:bg-[#21221E] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-semibold text-[#161614] dark:text-[#F3F3EE]">
                        {entry.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                        {entry.rollId}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#5C5D56] dark:text-[#A8AA9F] tabular-nums">
                        {entry.status === 'present' && entry.confidence !== undefined
                          ? `${entry.confidence}%`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleStudent(entry.studentId)}
                          aria-label={`Toggle attendance for ${entry.name}, currently ${entry.status}`}
                          className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            entry.status === 'present'
                              ? 'bg-[#ECFDF3] text-[#166534] hover:bg-[#DCFCE7] dark:bg-[#0D3B20] dark:text-[#86EFAC] dark:hover:bg-[#14532D]'
                              : 'bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2] dark:bg-[#5B1111] dark:text-[#FCA5A5] dark:hover:bg-[#7F1D1D]'
                          }`}
                        >
                          {entry.status === 'present' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{entry.status === 'present' ? 'Present' : 'Absent'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>
      ) : (
        <section className="mt-4">
          {draft.unmatchedFaces.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] text-center">
              <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
                No unmatched faces
              </p>
              <p className="mt-1 text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
                Every detected face in the uploaded classroom photos was matched to an enrolled student.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {draft.unmatchedFaces.map((face) => {
                const sourcePhoto = draft.photos[face.photoIndex];
                const chosenStudentId =
                  selectedAssignments[face.id] ??
                  draft.entries.find((e) => e.status === 'absent')?.studentId ??
                  '';

                return (
                  <div
                    key={face.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#1B1C19] border border-[#E6E6E0] dark:border-[#2C2D28] flex gap-4 items-start"
                  >
                    {sourcePhoto ? (
                      <img
                        src={sourcePhoto.url}
                        alt={`Source photo for ${face.photoLabel}`}
                        className="w-16 h-16 rounded-xl object-cover border border-[#E6E6E0] dark:border-[#2C2D28] shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-[#EFEFEA] dark:bg-[#242621] flex items-center justify-center text-xs font-mono text-[#5C5D56] dark:text-[#A8AA9F] shrink-0">
                        #{face.faceId + 1}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#161614] dark:text-[#F3F3EE]">
                        {face.photoLabel}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5C5D56] dark:text-[#A8AA9F]">
                        Unmatched face detected in uploaded photo
                      </p>

                      {face.resolvedStatus === 'pending' ? (
                        <div className="mt-3 flex flex-col gap-2">
                          {draft.entries.length > 0 && (
                            <div className="flex items-center gap-2">
                              <select
                                value={chosenStudentId}
                                onChange={(e) =>
                                  setSelectedAssignments((prev) => ({
                                    ...prev,
                                    [face.id]: e.target.value,
                                  }))
                                }
                                aria-label="Select student to assign"
                                className="flex-1 h-9 px-2.5 rounded-lg border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#141513] text-xs text-[#161614] dark:text-[#F3F3EE]"
                              >
                                {draft.entries.map((entry) => (
                                  <option key={entry.studentId} value={entry.studentId}>
                                    {entry.name} ({entry.status})
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={!chosenStudentId}
                                onClick={() =>
                                  onResolveUnmatched(face.id, 'assign', chosenStudentId)
                                }
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-[#20211F] text-white dark:bg-[#C4F35E] dark:text-[#141513] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Mark Present</span>
                              </button>
                            </div>
                          )}
                          <div>
                            <button
                              type="button"
                              onClick={() => onResolveUnmatched(face.id, 'skip')}
                              className="px-3 py-1.5 rounded-lg border border-[#DFDFD8] dark:border-[#32342E] text-xs font-medium text-[#5C5D56] dark:text-[#A8AA9F] hover:text-[#161614] dark:hover:text-[#F3F3EE] cursor-pointer"
                            >
                              Skip
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3">
                          <StatusBadge
                            variant={face.resolvedStatus === 'assigned' ? 'verified' : 'warning'}
                            label={
                              face.resolvedStatus === 'assigned'
                                ? 'Assigned as Present'
                                : 'Skipped'
                            }
                            compact
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Mobile Sticky Footer Actions */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 py-3 bg-white/95 dark:bg-[#161715]/95 backdrop-blur-sm border-t border-[#E6E6E0] dark:border-[#242521] grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setDiscardOpen(true)}
          disabled={saving}
          className="min-h-[46px] rounded-xl border border-[#DFDFD8] dark:border-[#32342E] bg-white dark:bg-[#1B1C19] text-sm font-semibold text-[#161614] dark:text-[#F3F3EE] cursor-pointer"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={saving}
          className="min-h-[46px] rounded-xl bg-[#20211F] text-white dark:bg-[#C4F35E] dark:text-[#141513] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Confirm</span>
        </button>
      </div>

      <ConfirmDialog
        open={discardOpen}
        title="Discard attendance draft?"
        description="Unsaved AI review changes for this session will be lost."
        confirmLabel="Discard"
        destructive
        onConfirm={onDiscard}
        onClose={() => setDiscardOpen(false)}
      />
    </div>
  );
}
