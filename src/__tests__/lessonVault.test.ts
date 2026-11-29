import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { vaultHash, vaultToken, stripDataModule, stripLessonJson, HASHES_FILE } from '../../lessonVaultPlugin';
import { FREE_STARTER_IDS } from '@/lib/activityEntitlement';
import { activityInvitations } from '@/data/activityInvitations';

/** Fields holding the instructional body of a lesson: paid content served only after a subscription check. */
const SECRET_FIELDS = new Set(['steps', 'detailedSteps', 'presentation', 'guidedPractice', 'independentPractice', 'mastery', 'keyPoints', 'supportStrategies', 'extensions', 'activities', 'objectives', 'invitation', 'learningProcess', 'instruction', 'troubleshooting', 'indicators', 'assessmentCriteria', 'variations']);
/** Public lessons: free starters plus the public Pouring Water sample. */
const PUBLIC_IDS = new Set([...FREE_STARTER_IDS, 'pouring-water']);
const LANGS = ['es', 'de', 'zh', 'sw', 'hi'] as const;

const mods = import.meta.glob('/src/data/*.ts', { eager: true }) as Record<string, Record<string, unknown>>;

function collect() {
  const paid = new Set<string>(); const free = new Set<string>();
  const strings = (v: unknown, into: Set<string>) => {
    if (typeof v === 'string') { if (v.trim().length >= 12 && /[A-Za-z]/.test(v)) into.add(v); return; }
    if (Array.isArray(v)) v.forEach((x) => strings(x, into));
    else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, into));
  };
  // No visited-set: a lesson reached under any public id must count as public.
  const visit = (v: any, key: string | undefined, id: string | undefined, depth = 0) => {
    if (!v || typeof v !== 'object' || depth > 12) return;
    const lesson = !Array.isArray(v) && ('steps' in v || 'detailedSteps' in v || 'presentation' in v);
    const keyId = key && /^[a-z0-9]+(-[a-z0-9]+)+$/.test(key) ? key : undefined;
    const ownId = typeof v.id === 'string' ? v.id : keyId ?? id ?? (lesson ? key : undefined);
    // Registry names are public, including when reused verbatim inside a paid presentation.
    if ((typeof v.id === 'string' || keyId) && typeof v.title === 'string') strings(v.title, free);
    for (const [k, x] of Object.entries(v)) {
      if (lesson && SECRET_FIELDS.has(k)) strings(x, PUBLIC_IDS.has(ownId!) || !ownId ? free : paid);
      else visit(x, Array.isArray(v) ? key : k, ownId, depth + 1);
    }
  };
  for (const m of Object.values(mods)) for (const [k, e] of Object.entries(m)) visit(e, k, undefined);
  for (const [id, text] of Object.entries(activityInvitations)) strings(text, PUBLIC_IDS.has(id) ? free : paid);
  const secret = [...paid].filter((s) => !free.has(s) && !free.has(s.trim()));
  const en: Record<string, string> = {};
  for (const s of secret) { en[vaultHash(s)] = s; en[vaultHash(s.trim())] ??= s; }
  return { secret, en };
}

describe('lesson vault', () => {
  const { secret, en } = collect();
  const hashes = Object.keys(en).sort();

  it('regenerates or matches the committed paid-lesson list', () => {
    if (process.env.WRITE_LESSON_VAULT) {
      writeFileSync(HASHES_FILE, JSON.stringify(hashes));
      const dir = 'supabase/functions/lesson-content/vault';
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${dir}/en.json`, JSON.stringify(en));
      for (const lang of LANGS) {
        const dict = JSON.parse(readFileSync(`src/i18n/lessons/${lang}.json`, 'utf8')) as Record<string, string>;
        const out: Record<string, string> = {};
        for (const [h, s] of Object.entries(en)) { const t = dict[s] ?? dict[s.trim()]; if (t) out[h] = t; }
        writeFileSync(`${dir}/${lang}.json`, JSON.stringify(out));
      }
    }
    // Stale list means new paid text would ship in the download: rerun with WRITE_LESSON_VAULT=1 and redeploy lesson-content.
    expect(JSON.parse(readFileSync(HASHES_FILE, 'utf8'))).toEqual(hashes);
    expect(secret.length).toBeGreaterThan(1000);
  });

  it('keeps free starter lesson steps public', () => {
    const { allPracticalLifeSkills } = mods['/src/data/practicalLifeAll.ts'] as any;
    const tray = allPracticalLifeSkills['carrying-a-tray'];
    const steps = JSON.stringify(tray);
    for (const s of secret.slice(0, 2000)) expect(steps.includes(JSON.stringify(s).slice(1, -1)) && s.length > 40 ? s : '').not.toBe(s);
  });

  it('replaces paid strings and translations with tokens', () => {
    const s = secret[0]; const h = new Set([vaultHash(s)]);
    expect(stripDataModule(`export const a = { steps: [${JSON.stringify(s)}] };`, h)).toContain(vaultToken(vaultHash(s)));
    expect(stripDataModule(`export const a = { steps: [${JSON.stringify(s)}] };`, h)).not.toContain(s);
    expect(JSON.parse(stripLessonJson(JSON.stringify({ [s]: 'x', keep: 'y' }), h))).toEqual({ keep: 'y' });
  });

  it('retains public registry names without exposing protected presentation steps', () => {
    const publicTitle = "Walking Around Another Child's Work";
    expect(secret).not.toContain(publicTitle);
    const protectedStep = secret.find(s => s.length > 100);
    if (!protectedStep) throw new Error('Missing protected presentation text');
    const stripped = stripDataModule(`export const activity = ${JSON.stringify({ title: publicTitle, steps: [protectedStep] })};`, new Set(hashes));
    expect(stripped).toContain(JSON.stringify(publicTitle));
    expect(stripped).not.toContain(JSON.stringify(protectedStep));
  });
});

describe('paid lesson tokens on screen', () => {
  it('show the server-provided text, translated when available, and nothing before it arrives', async () => {
    const { lessonText } = await import('@/i18n/lessonText');
    const { __setLessonVault, purgeLessonVault } = await import('@/lib/lessonVault');
    const tok = vaultToken('0123456789abcdef');
    expect(lessonText(tok, 'en')).toBe('');
    __setLessonVault({ en: { '0123456789abcdef': 'Pour slowly' }, de: { '0123456789abcdef': 'Langsam gießen' } });
    expect(lessonText(tok, 'en')).toBe('Pour slowly');
    expect(lessonText(tok, 'de')).toBe('Langsam gießen');
    expect(lessonText(tok, 'sw')).toBe('Pour slowly');
    await purgeLessonVault();
    expect(lessonText(tok, 'en')).toBe('');
  });
});
