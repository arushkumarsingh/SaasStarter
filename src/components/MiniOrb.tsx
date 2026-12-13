"use client";

import { OrbLoader } from "@/components/ui/orb-loader";

/** Small thermal orb on a dark disc, readable on both light and dark surfaces. */
export function MiniOrb({ size = 22, label = "Working" }: { size?: number; label?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#050410]" style={{ width: size, height: size }}>
      <OrbLoader size={size} speed={1.6} label={label} />
    </span>
  );
}
