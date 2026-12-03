import React from "react";

interface EarIconProps {
  className?: string;
  size?: number;
  /** Kept for compatibility with existing call sites; the mark stays flat and glow-free. */
  glow?: boolean;
}

export function EarIcon({ className = "", size = 48, glow = false }: EarIconProps) {
  return (
    <img
      src="/sino-ear-white.png"
      alt=""
      width={size}
      height={size}
      className={`${className} ${glow ? "drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]" : ""}`}
      aria-hidden="true"
      draggable={false}
      style={{ objectFit: "contain" }}
    />
  );
}
