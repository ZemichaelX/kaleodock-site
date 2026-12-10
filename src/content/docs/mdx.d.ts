// Round 25: every guide in this folder exports its meta next to its content (src/lib/docs.ts).
declare module "*.mdx" {
  export const meta: import("@/lib/docs").GuideMeta;
}
