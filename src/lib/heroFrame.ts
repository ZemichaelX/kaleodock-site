"use client";

import { motionValue } from "framer-motion";

/**
 * How far (px) the site dock rises so it stays inside the hero's frame while
 * the hero desktop is shrunk into a framed card (round 8, point 10). Hero.tsx
 * writes it from the scroll position; Dock.tsx adds it to its own lift. A
 * motion value, so it moves the dock by transform without any React render.
 */
export const heroDockLift = motionValue(0);
