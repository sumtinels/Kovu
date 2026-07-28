"use client";

import { useEffect, useState } from "react";

const SAVANNA_PARTICLE_COLORS = ["#e0a548", "#c4652b", "#5b7b3c", "#b8863a", "#3a2b52"];
const BURST_VISIBLE_MS = 650;

interface Particle {
  id: number;
  color: string;
  tx: number;
  ty: number;
}

function makeParticles(count = 8): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const distance = 28 + Math.random() * 18;
    return {
      id: i,
      color: SAVANNA_PARTICLE_COLORS[i % SAVANNA_PARTICLE_COLORS.length],
      tx: Math.cos(angle) * distance,
      ty: Math.sin(angle) * distance,
    };
  });
}

interface CheckInBurstProps {
  points: number;
  burstKey: number;
}

export function CheckInBurst({ points, burstKey }: CheckInBurstProps) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (burstKey === 0) return;
    setParticles(makeParticles());
    const timeoutId = window.setTimeout(() => setParticles([]), BURST_VISIBLE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [burstKey]);

  if (burstKey === 0 || particles.length === 0) return null;

  return (
    <span data-testid="checkin-burst" className="relative inline-block">
      {particles.map((p) => (
        <span
          key={p.id}
          data-testid="burst-particle"
          className="burst-particle"
          style={{ backgroundColor: p.color, "--tx": `${p.tx}px`, "--ty": `${p.ty}px` } as React.CSSProperties}
        />
      ))}
      <span data-testid="points-pop" className="points-pop">
        +{points} pts
      </span>
    </span>
  );
}
