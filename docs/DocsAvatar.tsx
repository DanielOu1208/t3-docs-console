import type { ReactNode } from "react";

import { ANIMAL_NAME, type Animal } from "./agents";

const COLOR: Record<Animal, string> = {
  capybara: "#b3530b",
  axolotl: "#c2185b",
  frog: "#2e7d32",
  penguin: "#1565c0",
  fox: "#d84315",
  koala: "#6a4fa3",
};

/** White silhouettes on a 32-unit square; `currentColor` cuts the face out of them. */
const ART: Record<Animal, ReactNode> = {
  capybara: (
    <>
      <path d="M4 17c0-5 3-8 7-8.600L12 6.200c.4-1 2-1 2.400 0l.6 1.700C22 8 29 11 29 19c0 5-2 8-3 8H12c-2 0-2.500-1.500-2.500-4C6 22.800 4 21 4 17z" />
      <circle cx="11.500" cy="13.500" r="1.300" fill="currentColor" />
      <path d="M5.500 17.500h2" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" />
    </>
  ),
  axolotl: (
    <>
      <path
        d="M9 11 4 7m4.500 8.500L2.500 15m6 4L4 22.500M23 11l5-4m-4.500 8.500 6-.5m-6 4 4.500 3.500"
        className="docs-gills"
        strokeWidth="2.400"
        strokeLinecap="round"
      />
      <ellipse cx="16" cy="16.500" rx="9.500" ry="8.500" />
      <circle cx="11.500" cy="15.500" r="1.400" fill="currentColor" />
      <circle cx="20.500" cy="15.500" r="1.400" fill="currentColor" />
      <path
        d="M13.500 19.500q2.500 2 5 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.300"
        strokeLinecap="round"
      />
    </>
  ),
  frog: (
    <>
      <circle cx="9.500" cy="10" r="4.500" />
      <circle cx="22.500" cy="10" r="4.500" />
      <ellipse cx="16" cy="18" rx="12" ry="8.500" />
      <circle cx="9.500" cy="10" r="1.800" fill="currentColor" />
      <circle cx="22.500" cy="10" r="1.800" fill="currentColor" />
      <path
        d="M9 19q7 4.500 14 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.500"
        strokeLinecap="round"
      />
    </>
  ),
  penguin: (
    <>
      <path d="M16 4c6 0 9.500 5 9.500 12S22 28 16 28 6.500 23 6.500 16 10 4 16 4z" />
      <path
        d="M16 12c-2-3-6.500-1.500-6.500 3.500C9.500 21 12 25 16 25s6.500-4 6.500-9.500c0-5-4.500-6.500-6.500-3.500z"
        fill="currentColor"
        opacity=".35"
      />
      <circle cx="12.500" cy="14" r="1.300" fill="currentColor" />
      <circle cx="19.500" cy="14" r="1.300" fill="currentColor" />
      <path d="m14 17 2 2.500 2-2.500z" fill="currentColor" />
    </>
  ),
  fox: (
    <>
      <path d="M5 5l7 4.500h8L27 5l.5 11L16 28 4.500 16z" />
      <circle cx="11.500" cy="15.500" r="1.400" fill="currentColor" />
      <circle cx="20.500" cy="15.500" r="1.400" fill="currentColor" />
      <path d="m13.800 22.500 2.200 2.700 2.200-2.700z" fill="currentColor" />
    </>
  ),
  koala: (
    <>
      <circle cx="7.500" cy="11" r="5" />
      <circle cx="24.500" cy="11" r="5" />
      <ellipse cx="16" cy="17" rx="9" ry="9.500" />
      <circle cx="12" cy="14.500" r="1.300" fill="currentColor" />
      <circle cx="20" cy="14.500" r="1.300" fill="currentColor" />
      <ellipse cx="16" cy="18.500" rx="2" ry="3" fill="currentColor" />
    </>
  ),
};

export function DocsAvatar({ animal }: { readonly animal: Animal }) {
  return (
    <span
      role="img"
      aria-label={ANIMAL_NAME[animal]}
      className="docs-avatar"
      style={{ background: COLOR[animal], color: COLOR[animal] }}
    >
      <svg viewBox="0 0 32 32" aria-hidden>
        {ART[animal]}
      </svg>
    </span>
  );
}
