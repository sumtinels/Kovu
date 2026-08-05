interface PixelRingProps {
  ratio: number; // 0..1
  size?: number;
  label?: string;
}

export function PixelRing({ ratio, size = 44, label }: PixelRingProps) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const strokeWidth = 4;
  const radius = size / 2 - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const center = size / 2;

  return (
    <svg
      data-testid="pixel-ring"
      data-ratio={clamped}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
    >
      <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--kovu-bone)" strokeWidth={strokeWidth} />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="var(--kovu-gold)"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${center} ${center})`}
      />
      {label && (
        <text
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={size * 0.26}
          fontFamily="var(--font-pixel), monospace"
          fill="#1a1224"
        >
          {label}
        </text>
      )}
    </svg>
  );
}
