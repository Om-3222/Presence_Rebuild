import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} title={title} subtitle={description} onClose={onClose} maxWidthClass="max-w-[400px]">
      <div className="pt-3 border-t border-[#E6E6E0] dark:border-[#2C2D28] flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E6E6E0] dark:border-[#2C2D28] bg-white dark:bg-[#1B1C19] text-sm font-medium text-[#161614] dark:text-[#F3F3EE] hover:bg-[#F1F1EC] dark:hover:bg-[#252622] transition-colors cursor-pointer whitespace-nowrap"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            destructive
              ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C]'
              : 'bg-[#20211F] text-white hover:bg-[#2D2F2B] dark:bg-[#C4F35E] dark:text-[#141513] dark:hover:bg-[#B6E74F]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
