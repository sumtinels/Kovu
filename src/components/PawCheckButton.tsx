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
        className={`relative z-0 paw-btn ${pressed ? "paw-btn--pressed" : ""} ${popping ? "paw-pop" : ""} ${
          checked ? "paw-btn--checked" : ""
        }`}
      >
        {checked ? (
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <polyline
              points="5,13 10,18 19,7"
              fill="none"
              stroke="white"
              strokeWidth={3}
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <g fill="none" stroke="var(--kovu-navy)" strokeWidth={1.6}>
              <ellipse cx="12" cy="16" rx="6" ry="5" />
              <circle cx="5" cy="9" r="2.3" />
              <circle cx="9" cy="5.2" r="2.4" />
              <circle cx="15" cy="5.2" r="2.4" />
              <circle cx="19" cy="9" r="2.3" />
            </g>
          </svg>
        )}
      </button>
    </span>
  );
}
