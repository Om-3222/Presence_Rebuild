interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function isInFinder(row: number, col: number, modules: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= modules - 7;
  const inBottomLeft = row >= modules - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function finderBit(row: number, col: number, originR: number, originC: number): boolean {
  const r = row - originR;
  const c = col - originC;
  if (r === 0 || r === 6 || c === 0 || c === 6) return true;
  if (r >= 2 && r <= 4 && c >= 2 && c <= 4) return true;
  return false;
}

export function QrCodeSvg({ value, size = 160, className = '' }: QrCodeSvgProps) {
  const modules = 21;
  let seed = hashSeed(value.toUpperCase());
  const nextBit = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return ((seed >>> 24) & 1) === 1;
  };

  const rects: Array<{ x: number; y: number }> = [];
  for (let r = 0; r < modules; r += 1) {
    for (let c = 0; c < modules; c += 1) {
      let filled = false;
      if (r < 7 && c < 7) {
        filled = finderBit(r, c, 0, 0);
      } else if (r < 7 && c >= modules - 7) {
        filled = finderBit(r, c, 0, modules - 7);
      } else if (r >= modules - 7 && c < 7) {
        filled = finderBit(r, c, modules - 7, 0);
      } else if (r === 7 || c === 7 || (r === modules - 8 && c < 8) || (c === modules - 8 && r < 8)) {
        filled = false;
      } else if (isInFinder(r, c, modules)) {
        filled = false;
      } else {
        filled = nextBit();
      }
      if (filled) rects.push({ x: c, y: r });
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-2 -2 ${modules + 4} ${modules + 4}`}
      role="img"
      aria-label={`QR code for joining code ${value}`}
      className={`rounded-xl bg-white p-2 border border-[#E6E6E0] ${className}`}
    >
      <rect x={-2} y={-2} width={modules + 4} height={modules + 4} fill="#FFFFFF" />
      {rects.map((pt, idx) => (
        <rect
          key={idx}
          x={pt.x}
          y={pt.y}
          width={0.96}
          height={0.96}
          rx={0.12}
          fill="#161614"
        />
      ))}
    </svg>
  );
}
