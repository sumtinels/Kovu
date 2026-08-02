const COLORS = [
  "var(--kovu-gold)",
  "var(--kovu-green)",
  "var(--kovu-burnt)",
  "var(--kovu-cat-hygiene)",
];

const PIECES = Array.from({ length: 14 }, (_, i) => ({
  left: ((i * 37) % 100) + (i % 3),
  delay: (i % 7) * 0.18,
  color: COLORS[i % COLORS.length],
}));

export function LevelUpConfetti() {
  return (
    <div className="levelup-confetti" aria-hidden="true">
      {PIECES.map((piece, i) => (
        <span
          key={i}
          className="levelup-confetti-piece"
          style={{
            left: `${piece.left}%`,
            background: piece.color,
            animationDelay: `${piece.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
