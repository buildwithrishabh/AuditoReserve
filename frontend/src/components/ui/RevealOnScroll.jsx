import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight, GPU-accelerated scroll reveal wrapper.
 * Immediately renders content visible when IntersectionObserver is unavailable
 * or when the user prefers reduced motion.
 */
export default function RevealOnScroll({
  children,
  delay = 0,
  className = '',
  offsetClass = 'translate-y-5',
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delay}ms` : '0ms' }}
      className={`transition-[opacity,transform] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-y-0 opacity-100' : `${offsetClass} opacity-0`
      } ${className}`}
    >
      {children}
    </div>
  );
}
