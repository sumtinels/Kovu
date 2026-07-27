"use client";

import { useState } from "react";
import { CheckInBurst } from "./CheckInBurst";

interface PawCheckButtonProps {
  checked: boolean;
  pointValue: number;
  onCheckIn: () => void;
  onCheckOut: () => void;
}

export function PawCheckButton({ checked, pointValue, onCheckIn, onCheckOut }: PawCheckButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [popping, setPopping] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  function handleClick() {
    if (checked) {
      onCheckOut();
      return;
    }
    onCheckIn();
    setPopping(true);
    setBurstKey((k) => k + 1);
    window.setTimeout(() => setPopping(false), 400);
  }

  return (
    <span className="relative inline-flex items-center justify-center">
      <CheckInBurst points={pointValue} burstKey={burstKey} />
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
