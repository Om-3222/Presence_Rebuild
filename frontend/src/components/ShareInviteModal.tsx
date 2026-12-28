import { useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import type { Subject } from '../types';
import { Modal } from './Modal';
import { QrCodeSvg } from './QrCodeSvg';

interface ShareInviteModalProps {
  subject: Subject | null;
  onClose: () => void;
  onCopy: (label: string, value: string) => void;
}

export function ShareInviteModal({ subject, onClose, onCopy }: ShareInviteModalProps) {
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);

  if (!subject) return null;

  const inviteLink = `https://presence.app/join/${subject.joinCode}`;

  const handleCopy = (kind: 'code' | 'link') => {
    const val = kind === 'code' ? subject.joinCode : inviteLink;
    onCopy(kind === 'code' ? 'Joining code' : 'Invite link', val);
    setCopiedKey(kind);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <Modal
      open={Boolean(subject)}
      onClose={onClose}
      title={`Share ${subject.code}`}
      subtitle={`${subject.name} · ${subject.section}`}
      maxWidthClass="max-w-[420px]"
    >
      <div className="flex flex-col items-center gap-5 pt-1">
        <QrCodeSvg value={subject.joinCode} size={184} />

        <div className="w-full p-4 rounded-xl bg-[#F7F7F5] dark:bg-[#141513] border border-[#E6E6E0] dark:border-[#2C2D28] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#5C5D56] dark:text-[#A8AA9F]">Student joining code</p>
            <p className="font-mono text-2xl font-bold tracking-wider text-[#161614] dark:text-[#F3F3EE] tabular-nums">
              {subject.joinCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('code')}
            className="px-3.5 py-2 min-h-[40px] rounded-lg border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] text-xs font-semibold text-[#161614] dark:text-[#F3F3EE] inline-flex items-center gap-1.5 hover:bg-[#F1F1EC] dark:hover:bg-[#252622] cursor-pointer whitespace-nowrap"
          >
            {copiedKey === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'code' ? 'Copied' : 'Copy code'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleCopy('link')}
          className="w-full min-h-[44px] rounded-xl bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {copiedKey === 'link' ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
          <span>{copiedKey === 'link' ? 'Invite link copied' : 'Copy invite link'}</span>
        </button>
      </div>
    </Modal>
  );
}
