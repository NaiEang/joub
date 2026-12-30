import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => { listeners.delete(listener); window.removeEventListener('popstate', listener); };
};

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname);

export function go(path: string) {
  if (path !== window.location.pathname) window.history.pushState(null, '', path);
  listeners.forEach((listener) => listener());
}
