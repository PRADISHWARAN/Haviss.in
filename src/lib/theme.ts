import { useCallback, useEffect, useState } from 'react';

/*
 * Theme store. Dark/light with a system-preference default, persisted to localStorage.
 * The FOUC-preventing bootstrap lives inline in index.html, so first paint already has the
 * right theme before this hook runs. This module only reacts to user and system changes.
 */
export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const KEY = 'haviss-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function systemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

function readStored(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  try {
    const value = window.localStorage.getItem(KEY);
    if (value === 'light' || value === 'dark' || value === 'system') return value;
  } catch { /* storage unavailable */ }
  return 'system';
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === 'system' ? systemTheme() : mode;
}

let animatingTimer = 0;
function apply(resolved: ResolvedTheme) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', resolved);
  const meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#060b17' : '#0B1730');
}

function markTransition() {
  if (typeof document === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('theme-animating');
  window.clearTimeout(animatingTimer);
  animatingTimer = window.setTimeout(() => {
    document.documentElement.classList.remove('theme-animating');
  }, 420);
}

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>('system');
  const [resolved, setResolved] = useState<ResolvedTheme>('light');

  useEffect(() => {
    const stored = readStored();
    const next = resolveTheme(stored);
    setMode(stored);
    setResolved(next);
    apply(next);
  }, []);

  useEffect(() => {
    if (mode !== 'system') return;
    const query = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      const next = query.matches ? 'dark' : 'light';
      setResolved(next);
      apply(next);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [mode]);

  const toggle = useCallback(() => {
    setMode(prev => {
      const current = resolveTheme(prev);
      const next: ResolvedTheme = current === 'dark' ? 'light' : 'dark';
      try { window.localStorage.setItem(KEY, next); } catch { /* ignore */ }
      markTransition();
      setResolved(next);
      apply(next);
      return next;
    });
  }, []);

  return { mode, resolved, toggle };
}
