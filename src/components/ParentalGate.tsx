import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { needsAdultConfirmation } from '@/lib/parentalGate';

const Modal = lazy(() => import('./ParentalGateModal'));

/** Capture before React handlers; authorization remains the server's responsibility. */
export default function ParentalGate() {
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const replay = useRef<HTMLElement | null>(null);
  const location = useLocation();
  useEffect(() => { setTrigger(null); }, [location.pathname, location.search]);
  useEffect(() => {
    const guard = (event: MouseEvent) => {
      // Dedicated staff workspaces are adult-only; do not interrupt classroom work.
      if (/^\/(school|admin)(\/|$)/.test(window.location.pathname)) return;
      const element = event.target instanceof Element ? event.target.closest<HTMLElement>('a[href], [data-adult-action]') : null;
      if (!element) return;
      if (replay.current === element) { replay.current = null; return; }
      if (element instanceof HTMLButtonElement && element.disabled) return;
      const href = element.getAttribute('href');
      if (!element.hasAttribute('data-adult-action') && (!href || !needsAdultConfirmation(href, window.location.origin))) return;
      event.preventDefault(); event.stopImmediatePropagation(); setTrigger(element);
    };
    document.addEventListener('click', guard, true);
    document.addEventListener('auxclick', guard, true);
    return () => {
      document.removeEventListener('click', guard, true);
      document.removeEventListener('auxclick', guard, true);
    };
  }, []);
  if (!trigger) return null;
  return <Suspense fallback={null}><Modal trigger={trigger} onCancel={() => { trigger.focus(); setTrigger(null); }} onConfirm={() => {
    setTrigger(null);
    if (!trigger.isConnected) return;
    replay.current = trigger;
    try { trigger.click(); } finally { replay.current = null; }
  }} /></Suspense>;
}