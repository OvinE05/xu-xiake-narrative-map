import { useEffect, useState } from 'react';
import { ImageOff, RotateCw } from 'lucide-react';
import { imageSources } from './imageSources';

interface ImageProps {
  src: string;
  alt: string;
  variant?: 'thumb' | 'content';
  className?: string;
  contain?: boolean;
}

export function ResponsiveImage(props: ImageProps) {
  // 切换古迹时一并清除旧图的错误、重试和解码状态。
  return <ImageRequest key={props.src + props.variant} {...props} />;
}

function ImageRequest({ src, alt, variant = 'content', className = 'aspect-[4/3] w-full', contain }: ImageProps) {
  const thumb = variant === 'thumb';
  const sources = imageSources(src, variant);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [retried, setRetried] = useState(false);
  const current = sources[index];

  // 名录与图带的缩图已在按钮中，自动重试一次，避免嵌套按钮。
  useEffect(() => {
    if (current) return;
    const retry = () => { setRetried(true); setIndex(0); };
    const timer = thumb && !retried ? window.setTimeout(retry, 2000) : undefined;
    window.addEventListener('online', retry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', retry);
    };
  }, [current, thumb, retried]);

  return (
    <span className={`relative block overflow-hidden ${className}`}
      aria-busy={!!current && !loaded}>
      {!loaded && <span aria-hidden="true" className="paper-surface absolute inset-0 bg-[var(--bg-subtle)]" />}
      {current ? (
        <img key={current} src={current} alt={alt} draggable={false} decoding="async" loading={thumb ? 'lazy' : 'eager'}
          className={`absolute inset-0 size-full ${contain ? 'object-contain' : 'object-cover'} ${loaded ? '' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)} onError={() => { setLoaded(false); setIndex(index + 1); }} />
      ) : thumb ? (
        <span className="absolute inset-0 grid place-items-center text-[var(--text-muted)]">
          <ImageOff size={16} aria-label={alt || '图片暂不可用'} />
        </span>
      ) : (
        <button type="button" onClick={() => setIndex(0)} aria-label={`重新加载${alt}`}
          className="absolute inset-0 z-20 m-auto flex size-fit items-center gap-2 p-2 text-[var(--text-secondary)]">
          <RotateCw size={16} />重试
        </button>
      )}
    </span>
  );
}
