import type { MDXComponents } from "mdx/types";

/**
 * Required by @next/mdx in the App Router. The guides get their components where they are
 * rendered (src/components/docs/GuideParts.tsx, passed by /docs/[guide]), so nothing is global.
 */
const components: MDXComponents = {};

export function useMDXComponents(): MDXComponents {
  return components;
}
