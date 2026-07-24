"use client";

import { useState } from "react";

interface PawCheckButtonProps {
  checked: boolean;
  onCheckIn: () => void;
  onCheckOut: () => void;
}

const CONFETTI_COLORS = ["#f87171", "#fbbf24", "#34d399", "#60a5fa", "#a78bfa", "#f472b6"];

interface Particle {
  id: number;
  color: string;
  tx: number;
  ty: number;
}

function makeParticles(count = 10): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    // Must clear the button's own radius (~23px) before the burst midpoint,
    // or the opaque circle paints over the particles for their whole flight.
    const distance = 32 + Math.random() * 22;
    return {
      id: i,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      tx: Math.cos(angle) * distance,
      ty: Math.sin(angle) * distance,
    };
  });
}

export function PawCheckButton({ checked, onCheckIn, onCheckOut }: PawCheckButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [popping, setPopping] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);

  function handleClick() {
    if (checked) {
      onCheckOut();
      return;
    }
    onCheckIn();
    setPopping(true);
    setParticles(makeParticles());
    window.setTimeout(() => setPopping(false), 400);
    window.setTimeout(() => setParticles([]), 650);
  }

  return (
    <span className="relative inline-flex items-center justify-center">
      {particles.map((p) => (
        <span
          key={p.id}
          className="confetti-particle z-10"
          style={{ backgroundColor: p.color, "--tx": `${p.tx}px`, "--ty": `${p.ty}px` } as React.CSSProperties}
        />
      ))}
      <button
        type="button"
        aria-label={checked ? "Checked in — tap to undo" : "Check in"}
        aria-pressed={checked}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onClick={handleClick}
        className={`relative z-0 rounded-full p-2.5 transition-transform duration-150 ease-out ${
          pressed ? "scale-75" : "scale-100"
        } ${popping ? "paw-pop" : ""} ${
          checked ? "bg-emerald-600" : "bg-gray-700 hover:bg-gray-600"
        }`}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
          <g fill={checked ? "white" : "none"} stroke="white" strokeWidth={checked ? 0 : 1.6}>
            <ellipse cx="12" cy="16" rx="6" ry="5" />
            <circle cx="5" cy="9" r="2.3" />
            <circle cx="9" cy="5.2" r="2.4" />
            <circle cx="15" cy="5.2" r="2.4" />
            <circle cx="19" cy="9" r="2.3" />
          </g>
        </svg>
      </button>
    </span>
  );
}
