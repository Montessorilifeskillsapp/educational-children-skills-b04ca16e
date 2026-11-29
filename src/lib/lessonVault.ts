import { supabase } from '@/integrations/supabase/client';

/**
 * Paid lesson text is not in the app download: the build swaps each paid string for a token
 * (lessonVaultPlugin.ts) and the `lesson-content` function returns the text, by token hash, only
 * to entitled accounts. The text is kept on this device for offline use for 7 days after the
 * server last confirmed access, and removed on sign-out or when the server refuses access.
 */
type Dict = Record<string, string>;
const TOKEN = /^\u2063L([0-9a-f]{16})\u2063$/;
const CACHE = 'mls-lesson-vault-v1';
const ACCESS_KEY = 'mls:lesson-vault-access';
export const LESSON_VAULT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const dicts: Record<string, Dict> = {};
const listeners = new Set<() => void>();
let version = 0;
const emit = () => { version++; listeners.forEach((l) => l()); };

export const isVaultToken = (text: string) => TOKEN.test(text);
export function onLessonVaultChange(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export const lessonVaultVersion = () => version;

/** The paid text behind a token in the given language (English when untranslated); '' while unavailable. */
export function resolveVaultToken(text: string, lang: string): string | null {
  const m = TOKEN.exec(text);
  if (!m) return null;
  return dicts[lang]?.[m[1]] ?? dicts.en?.[m[1]] ?? '';
}

export function lessonVaultFresh(now = Date.now()) {
  try {
    const at = Date.parse(localStorage.getItem(ACCESS_KEY) ?? '');
    return Number.isFinite(at) && now - at < LESSON_VAULT_WINDOW_MS && at <= now + 60_000;
  } catch { return false; }
}

const cacheKey = (lang: string) => `/lesson-vault/${lang}.json`;
const hasCaches = () => typeof window !== 'undefined' && 'caches' in window;

export async function purgeLessonVault() {
  for (const k of Object.keys(dicts)) delete dicts[k];
  try { localStorage.removeItem(ACCESS_KEY); } catch { /* storage unavailable */ }
  try { if (hasCaches()) await caches.delete(CACHE); } catch { /* cache unavailable */ }
  emit();
}

async function readCached() {
  if (!hasCaches()) return;
  if (!lessonVaultFresh()) { await purgeLessonVault(); return; }
  try {
    const cache = await caches.open(CACHE);
    for (const req of await cache.keys()) {
      const lang = /\/lesson-vault\/([a-z]{2})\.json$/.exec(new URL(req.url).pathname)?.[1];
      const res = lang && await cache.match(req);
      if (lang && res && !dicts[lang]) dicts[lang] = await res.json();
    }
    emit();
  } catch { /* cache unavailable */ }
}

const ready = typeof window !== 'undefined' ? readCached() : Promise.resolve();
let inflight: Promise<void> | null = null;

/** Asks the server for paid lesson text in English and `lang`; stores it when entitled, removes it when refused. */
export function syncLessonVault(lang = 'en'): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return ready;
  inflight ??= (async () => {
    await ready;
    const langs = [...new Set(['en', lang, ...Object.keys(dicts)])];
    const { data, error } = await supabase.functions.invoke('lesson-content', { body: { langs } });
    if (error || !data) return; // offline or server trouble: keep what is saved, within the window
    if (!data.entitled) { if (Object.keys(dicts).length || lessonVaultFresh()) await purgeLessonVault(); return; }
    const cache = hasCaches() ? await caches.open(CACHE).catch(() => null) : null;
    for (const [l, d] of Object.entries(data.text as Record<string, Dict>)) {
      dicts[l] = d;
      try { await cache?.put(cacheKey(l), new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } })); } catch { /* storage full */ }
    }
    try { localStorage.setItem(ACCESS_KEY, new Date().toISOString()); } catch { /* storage unavailable */ }
    emit();
  })().finally(() => { inflight = null; });
  return inflight;
}

/** Test hook: install text directly. */
export function __setLessonVault(next: Record<string, Dict>) { Object.assign(dicts, next); emit(); }
