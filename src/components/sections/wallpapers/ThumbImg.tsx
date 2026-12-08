import type { ImgHTMLAttributes, Ref } from "react";

/**
 * A wallpaper image with its AVIF twin where it has one (round 17, the owner's pack):
 * a <picture> with the AVIF source first, the WebP (or the painted set's only file) as the
 * <img>. Everything else (lazy, async, sizes) is the caller's, on the <img>.
 */
export function ThumbImg({ src, avif, srcSet, sizes, ref, ...img }: { src: string; avif?: string | null; srcSet?: string; sizes?: string; ref?: Ref<HTMLImageElement> } & Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet">) {
  const el = (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- static wallpaper files, already sized; alt comes from the caller
    <img ref={ref} src={src} srcSet={srcSet} sizes={sizes} draggable={false} {...img} />
  );
  if (!avif) return el;
  return (
    <picture>
      <source type="image/avif" srcSet={avif} sizes={sizes} />
      {el}
    </picture>
  );
}
