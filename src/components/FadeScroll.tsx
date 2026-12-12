import React, { useEffect, useRef, useState } from 'react';

interface FadeScrollProps {
  /** Tallest the list gets before it scrolls, in px. */
  maxHeight: number;
  /** Changes when the list starts over (a new search), so it jumps back to the top. */
  resetKey?: string;
  className?: string;
  children: React.ReactNode;
}

/** A list that scrolls inside its own box and fades out at the edges that have more, like a phone's lists. */
export const FadeScroll: React.FC<FadeScrollProps> = ({ maxHeight, resetKey, className = '', children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: true, bottom: true });

  const read = () => {
    const el = ref.current;
    if (!el) return;
    const top = el.scrollTop <= 2;
    const bottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    setEdges((cur) => (cur.top === top && cur.bottom === bottom ? cur : { top, bottom }));
  };

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [resetKey]);

  // The content can change on any render (a food added or removed), so look again after each one.
  useEffect(read);

  const mask = `linear-gradient(to bottom, ${edges.top ? '#000' : 'transparent'} 0, #000 28px, #000 calc(100% - 36px), ${
    edges.bottom ? '#000' : 'transparent'
  } 100%)`;

  return (
    <div
      ref={ref}
      onScroll={read}
      className={`overflow-y-auto overscroll-contain [scrollbar-width:none] ${className}`}
      style={{ maxHeight, maskImage: mask, WebkitMaskImage: mask }}
    >
      {children}
    </div>
  );
};
