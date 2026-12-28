import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { ApiError, enrollStudentVoice } from '../api/client';
import { Modal } from './Modal';
import { VoiceRecorderCard } from './VoiceRecorderCard';

interface EnrollVoiceModalProps {
  open: boolean;
  onClose: () => void;
  onEnrolled: () => void;
}

export function EnrollVoiceModal({
  open,
  onClose,
  onEnrolled,
}: EnrollVoiceModalProps) {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const resetAndClose = () => {
    setAudioFile(null);
    setSubmitting(false);
    setError(null);
    setDone(false);
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!audioFile) {
      setError('Record or upload a WAV/FLAC voice clip first.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await enrollStudentVoice(audioFile);
      setDone(true);
      onEnrolled();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : 'Could not save voice profile. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={done ? 'Voice profile saved' : 'Voice profile'}
      subtitle={
        done
          ? 'Your voice sample is saved for voice-based attendance.'
          : 'Record a 3–5 second voice clip or upload a WAV/FLAC audio file.'
      }
      maxWidthClass="max-w-[440px]"
    >
      {done ? (
        <div className="flex flex-col items-center text-center gap-4 pt-2 animate-fade-in">
          <span className="w-12 h-12 rounded-full bg-[#ECFDF3] text-[#166534] dark:bg-[#0D3B20] dark:text-[#86EFAC] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </span>
          <p className="text-sm text-[#5C5D56] dark:text-[#A8AA9F]">
            Teachers can now match your voice during classroom voice attendance.
          </p>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-full min-h-[44px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#491010] dark:text-[#FCA5A5] text-xs sm:text-sm flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <VoiceRecorderCard
            audioFile={audioFile}
            onChangeAudio={(file) => {
              setAudioFile(file);
              setError(null);
            }}
          />

          <div className="pt-3 border-t border-[#E6E6E0] dark:border-[#2C2D28] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] text-sm font-medium text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !audioFile}
              className="px-5 py-2.5 min-h-[42px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-50 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save voice profile</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
