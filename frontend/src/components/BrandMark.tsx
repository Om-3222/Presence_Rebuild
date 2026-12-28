interface BrandMarkProps {
  onClick?: () => void;
  className?: string;
}

export function BrandMark({ onClick, className = '' }: BrandMarkProps) {
  const inner = (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span
        aria-hidden="true"
        className="w-8 h-8 rounded-lg bg-[#20211F] text-white dark:bg-[#C4F35E] dark:text-[#141513] flex items-center justify-center font-bold text-sm leading-none tracking-tight shrink-0"
      >
        P
      </span>
      <span className="text-[17px] font-bold tracking-tight text-[#161614] dark:text-[#F3F3EE]">
        Presence
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-label="Presence home"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
