import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { Subject } from '../types';
import { ApiError } from '../api/client';
import { Modal } from './Modal';

interface JoinSubjectModalProps {
  open: boolean;
  availableSubjects?: Subject[];
  onClose: () => void;
  onJoin: (subjectCode: string) => Promise<Subject>;
}

export function JoinSubjectModal({
  open,
  availableSubjects = [],
  onClose,
  onJoin,
}: JoinSubjectModalProps) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedSubject, setJoinedSubject] = useState<Subject | null>(null);

  const resetAndClose = () => {
    setCode('');
    setLoading(false);
    setError(null);
    setJoinedSubject(null);
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setError('Enter the subject code shared by your teacher.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const subject = await onJoin(normalized);
      setJoinedSubject(subject);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Unable to join subject. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={joinedSubject ? 'Joined subject' : 'Join subject'}
      subtitle={
        joinedSubject
          ? `You are now enrolled in ${joinedSubject.code}.`
          : 'Enter the subject code shared by your teacher.'
      }
      maxWidthClass="max-w-[420px]"
    >
      {joinedSubject ? (
        <div className="flex flex-col items-center text-center gap-4 pt-2 animate-fade-in">
          <span className="w-12 h-12 rounded-full bg-[#ECFDF3] text-[#166534] dark:bg-[#0D3B20] dark:text-[#86EFAC] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </span>
          <div>
            <p className="text-base font-bold text-[#161614] dark:text-[#F3F3EE]">
              {joinedSubject.name}
            </p>
            <p className="mt-0.5 text-xs font-mono text-[#5C5D56] dark:text-[#A8AA9F]">
              {joinedSubject.code} · {joinedSubject.section}
              {joinedSubject.teacherName ? ` · ${joinedSubject.teacherName}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-full min-h-[44px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold cursor-pointer"
          >
            Back to My subjects
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div>
            <label
              htmlFor="join-code-input"
              className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
            >
              Subject code
            </label>
            <input
              id="join-code-input"
              type="text"
              maxLength={30}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              placeholder="e.g. CS-402"
              className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-[#141513] font-mono text-base tracking-wider uppercase text-[#161614] dark:text-[#F3F3EE] placeholder:normal-case placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-[#9A9B93] ${
                error
                  ? 'border-[#B91C1C] dark:border-[#EF4444]'
                  : 'border-[#DFDFD8] dark:border-[#32342E]'
              }`}
            />
            {error && (
              <p
                role="alert"
                className="mt-2 text-xs text-[#991B1B] dark:text-[#FCA5A5] flex items-start gap-1.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}
          </div>

          {availableSubjects.length > 0 && (
            <div className="p-3 rounded-xl bg-[#F7F7F5] dark:bg-[#141513] border border-[#E6E6E0] dark:border-[#2C2D28]">
              <p className="text-[11px] font-medium text-[#5C5D56] dark:text-[#A8AA9F] mb-1.5">
                Available subjects:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {availableSubjects.slice(0, 6).map((subj) => (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => {
                      setCode(subj.code);
                      setError(null);
                    }}
                    className="px-2.5 py-1 rounded-md bg-white dark:bg-[#1B1C19] border border-[#DFDFD8] dark:border-[#32342E] font-mono text-xs font-medium text-[#161614] dark:text-[#E5E6DF] hover:border-[#20211F] dark:hover:border-[#C4F35E] cursor-pointer"
                  >
                    {subj.code} · {subj.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 mt-1 border-t border-[#E6E6E0] dark:border-[#2C2D28] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={resetAndClose}
              className="flex-1 sm:flex-none px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] text-sm font-medium text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 sm:flex-none px-5 py-2.5 min-h-[42px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Join subject</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
