import { useEffect, useState } from 'react';

// Width ÷ height of an image, cached by source so each photo is measured once.
const cache = new Map();

export function useImageAspect(src) {
  const [aspect, setAspect] = useState(() => (src ? cache.get(src) ?? null : null));
  useEffect(() => {
    if (!src) return setAspect(null);
    if (cache.has(src)) return setAspect(cache.get(src));
    let alive = true;
    const img = new Image();
    img.onload = () => {
      const a = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
      cache.set(src, a);
      if (alive) setAspect(a);
    };
    img.src = src;
    return () => { alive = false; };
  }, [src]);
  return aspect;
}

/**
 * Size and position of a photo inside a square frame, as percentages of the frame.
 * zoom 1 fills the frame (like object-fit: cover); lower values zoom out and show
 * more of the photo, down to the whole picture and beyond.
 * x / y (0–100) work like object-position.
 */
export function photoBox(aspect, { x = 50, y = 50, zoom = 1 } = {}) {
  const w = (aspect >= 1 ? aspect : 1) * 100 * zoom;
  const h = (aspect >= 1 ? 1 : 1 / aspect) * 100 * zoom;
  return { width: `${w}%`, height: `${h}%`, left: `${((100 - w) * x) / 100}%`, top: `${((100 - h) * y) / 100}%` };
}

/** Zoom level at which the whole photo just fits the frame. */
export const fitZoom = (aspect) => (aspect ? Math.min(aspect, 1 / aspect) : 1);
