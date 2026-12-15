export function imageSources(src: string, variant: 'thumb' | 'content') {
  const photo = /^\/assets\/photos\/([^/]+)\.(?:jpe?g|png|webp)$/i.exec(src);
  if (!photo) return [src];
  const sizes = variant === 'thumb' ? ['thumbs', 'medium'] : ['medium', 'thumbs'];
  return [...sizes.map((size) => `/assets/photos/${size}/${photo[1]}.webp`), src];
}
