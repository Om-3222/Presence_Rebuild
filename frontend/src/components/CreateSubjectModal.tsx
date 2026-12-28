import { useState, type FormEvent } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Loader2 } from 'lucide-react';
import type { Subject } from '../types';
import { ApiError } from '../api/client';
import { validateSubjectForm } from '../utils/attendance';
import { Modal } from './Modal';
import { QrCodeSvg } from './QrCodeSvg';

interface CreateSubjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: { name: string; code: string; section: string }) => Promise<Subject>;
  onCopyCode: (code: string) => void;
}

export function CreateSubjectModal({
  open,
  onClose,
  onCreate,
  onCopyCode,
}: CreateSubjectModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [section, setSection] = useState('Section A');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    code?: string;
    section?: string;
  }>({});
  const [createdSubject, setCreatedSubject] = useState<Subject | null>(null);
  const [copied, setCopied] = useState(false);

  const resetAndClose = () => {
    setName('');
    setCode('');
    setSection('Section A');
    setSubmitting(false);
    setServerError(null);
    setFieldErrors({});
    setCreatedSubject(null);
    setCopied(false);
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    const validation = validateSubjectForm({ name, code, section });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await onCreate({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        section: section.trim(),
      });
      setCreatedSubject(created);
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.detail);
      } else {
        setServerError('Unable to create subject. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={createdSubject ? 'Subject created' : 'Create subject'}
      subtitle={
        createdSubject
          ? 'Share this subject code or QR with your students so they can enroll.'
          : 'Add subject details. Students join using the subject code.'
      }
    >
      {createdSubject ? (
        <div className="flex flex-col items-center text-center gap-4 pt-2 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#ECFDF3] text-[#166534] dark:bg-[#0D3B20] dark:text-[#86EFAC] text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {createdSubject.code} · {createdSubject.name}
            </span>
          </div>

          <QrCodeSvg value={createdSubject.joinCode} size={148} />

          <div className="w-full p-3.5 rounded-xl bg-[#F7F7F5] dark:bg-[#141513] border border-[#E6E6E0] dark:border-[#2C2D28] flex items-center justify-between gap-3">
            <div className="text-left">
              <p className="text-xs text-[#5C5D56] dark:text-[#A8AA9F]">Joining code</p>
              <p className="font-mono text-xl font-bold tracking-wider text-[#161614] dark:text-[#F3F3EE] tabular-nums">
                {createdSubject.joinCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onCopyCode(createdSubject.joinCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] inline-flex items-center gap-1.5 hover:bg-[#F1F1EC] dark:hover:bg-[#252622] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            className="w-full min-h-[44px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {serverError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FEF2F2] text-[#991B1B] dark:bg-[#491010] dark:text-[#FCA5A5] text-xs sm:text-sm flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="subject-name-input"
              className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
            >
              Subject name
            </label>
            <input
              id="subject-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="Computer Networks"
              className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93] ${
                fieldErrors.name
                  ? 'border-[#B91C1C] dark:border-[#EF4444]'
                  : 'border-[#DFDFD8] dark:border-[#32342E]'
              }`}
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-[#991B1B] dark:text-[#FCA5A5] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{fieldErrors.name}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="subject-code-input"
                className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
              >
                Subject code
              </label>
              <input
                id="subject-code-input"
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (fieldErrors.code) setFieldErrors((p) => ({ ...p, code: undefined }));
                }}
                placeholder="CS-402"
                className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-[#141513] font-mono text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93] ${
                  fieldErrors.code
                    ? 'border-[#B91C1C] dark:border-[#EF4444]'
                    : 'border-[#DFDFD8] dark:border-[#32342E]'
                }`}
              />
              {fieldErrors.code && (
                <p className="mt-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                  {fieldErrors.code}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="subject-section-input"
                className="block text-xs font-semibold text-[#161614] dark:text-[#E5E6DF] mb-1.5"
              >
                Section
              </label>
              <input
                id="subject-section-input"
                type="text"
                value={section}
                onChange={(e) => {
                  setSection(e.target.value);
                  if (fieldErrors.section) setFieldErrors((p) => ({ ...p, section: undefined }));
                }}
                placeholder="Section A"
                className={`w-full h-11 px-3.5 rounded-xl border bg-white dark:bg-[#141513] text-sm text-[#161614] dark:text-[#F3F3EE] placeholder:text-[#9A9B93] ${
                  fieldErrors.section
                    ? 'border-[#B91C1C] dark:border-[#EF4444]'
                    : 'border-[#DFDFD8] dark:border-[#32342E]'
                }`}
              />
              {fieldErrors.section && (
                <p className="mt-1 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                  {fieldErrors.section}
                </p>
              )}
            </div>
          </div>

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
              disabled={submitting}
              className="flex-1 sm:flex-none px-5 py-2.5 min-h-[42px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Create subject</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
