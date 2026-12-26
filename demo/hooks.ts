import { useEffect, useRef, useState } from 'react';

/** Whether an element is on screen, so figures out of sight can rest. */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry!.isIntersecting));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return [ref, inView] as const;
}

export function useCopy() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1_600);
    return () => clearTimeout(timer);
  }, [copied]);
  return { copied, copy: (value: string) => navigator.clipboard.writeText(value).then(() => setCopied(true), () => undefined) };
}
