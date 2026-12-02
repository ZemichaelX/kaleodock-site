"use client";

import { createContext } from "react";
import type { WidgetId } from "@/lib/scenes";

/**
 * Where "Add to dock" goes. On the home page it adds straight to the
 * playground's dock; on /widgets (no playground there) it links home with
 * ?add=<widget>, which the home page reads once and then clears.
 */
export const AddAsLink = createContext(false);

/** The home page link that adds a playground widget: /?add=clock and so on. */
export const addHref = (family: WidgetId) => `/?add=${family}`;
