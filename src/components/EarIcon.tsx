import React from "react";

interface EarIconProps {
  className?: string;
  size?: number;
  /** Kept for compatibility with existing call sites; the mark stays flat and glow-free. */
  glow?: boolean;
}

export function EarIcon({ className = "", size = 48 }: EarIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="100 100 535 650"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g
        stroke="#FFFFFF"
        strokeWidth="18"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M250 720 C177 680 132 587 134 470 C136 326 220 194 333 158 C451 120 568 184 591 296 C612 397 559 475 501 535 C456 581 414 612 408 665 C403 707 430 737 468 735 C501 733 522 709 519 676" />
        <path d="M231 491 C237 372 300 286 385 273 C442 264 486 297 492 344 C500 397 469 427 433 454 C399 480 378 510 387 541 C395 569 422 580 446 568" />
        <path d="M354 494 C361 464 389 444 416 450 C442 456 453 481 442 501 C432 520 410 527 396 516 C385 507 391 491 405 488" />
      </g>
    </svg>
  );
}
