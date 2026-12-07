"use client";

import { MoodsSection, moodsCopy } from "@/components/sections/moods/MoodsSection";

/** The Scenes intro's copy, for anything that quotes it. */
export const sceneIntro = { title: moodsCopy.title, body: moodsCopy.lead };

/**
 * "Seven moods. One key." on phones and with reduced motion (no hero scroll
 * stage). From md up with motion, the hero renders the same section right after
 * its framed desktop (Hero.tsx), with the cards rising in on scroll.
 */
export function ScenesStatic() {
  return <MoodsSection />;
}
