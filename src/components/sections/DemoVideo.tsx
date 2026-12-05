"use client";

import { createContext } from "react";

/** The owner's demo video (public/demo/demo.mp4), when there is one. Its own module, so the page shell doesn't load the tour to provide it. */
export const DemoVideoContext = createContext<string | null>(null);
