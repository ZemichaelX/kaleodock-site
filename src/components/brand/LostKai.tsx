"use client";

import { KAI_BOX, KAI_FOOT, Kai, type KaiAct, type KaiMood } from "./Kai";

/** Kai standing on the top edge of the card around him (the card must be `relative`). */
export function EdgeKai({ mood, act, size = 64, side = "right" }: { mood: KaiMood; act: KaiAct; size?: number; side?: "left" | "right" }) {
  const h = (size * KAI_BOX.h) / KAI_BOX.w;
  return (
    <span className={`pointer-events-none absolute ${side === "right" ? "right-8" : "left-8"}`} style={{ top: -h + h * KAI_FOOT }}>
      <Kai mood={mood} act={act} size={size} />
    </span>
  );
}

export function LostKai() {
  return <EdgeKai mood="focus" act="looking" size={72} />;
}
