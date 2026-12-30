import { useEffect, useRef, type ReactNode } from 'react';

/** Messages start at the bottom, and the newest one is always in view. */
export function MessageList({ count, label, children }: { count: number; label: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [count]);
  return (
    <div className="scroll messages" ref={box} role="log" aria-label={label} tabIndex={0}>
      <div className="messages-inner"><p className="day"><span>Today</span></p>{children}</div>
    </div>
  );
}
