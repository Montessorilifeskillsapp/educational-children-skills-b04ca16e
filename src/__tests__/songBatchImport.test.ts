import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { matchSongImport, type SongImportDraft } from '../lib/songBatchImport';

const drafts = JSON.parse(readFileSync('supabase/functions/admin-songs/content/album-2.json', 'utf8')) as SongImportDraft[];
const validationSource = readFileSync('supabase/functions/admin-songs/album2Import.ts', 'utf8').replace(/^import .*$/gm, '');
const validationCode = ts.transpileModule(validationSource.replace(/export /g, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const complete = new Function('drafts', `${validationCode}; return album2ImportComplete;`)(drafts) as (rows: unknown[]) => boolean;
const rows = drafts.map(draft => ({ id: draft.id, album_key: 'album-2', storage_path: `tracks/${draft.id}.mp3`, preview_path: `previews/${draft.id}.wav` }));

function handler(isAdmin: boolean, user: boolean, imported = rows) {
  const update = vi.fn();
  const q: Record<string, unknown> = {
    then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data: imported, error: null }).then(resolve),
  };
  for (const method of ['select', 'eq', 'in']) q[method] = () => q;
  q.update = (value: unknown) => { update(value); return q; };
  const admin = { auth: { getUser: async () => ({ data: { user: user ? { id: 'admin' } : null } }) }, rpc: async () => ({ data: isAdmin }), from: () => q };
  let serve: ((req: Request) => Promise<Response>) | undefined;
  const source = readFileSync('supabase/functions/admin-songs/index.ts', 'utf8').replace(/^import .*$/gm, '');
  const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const deps = { Deno: { env: { get: () => 'server-only-test-key' }, serve: (fn: typeof serve) => { serve = fn; } },
    createClient: () => admin, corsHeaders: {}, album2Drafts: drafts, album2ImportComplete: complete };
  new Function(...Object.keys(deps), code)(...Object.values(deps));
  if (!serve) throw new Error('Missing handler');
  return { serve, update };
}
const post = (action: string) => new Request('https://app.test/admin-songs', { method: 'POST', headers: { Authorization: 'Bearer test-account', 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });

describe('Supplied Album 2 batch import', () => {
  it('matches all ten supplied MP3 filenames despite their differing PDF names and selection order', () => {
    const names = ['The_World_Is_Our_Home.mp3', 'The_Joy_of_Sharing.mp3', 'Peace_Begins_With_Me.mp3', 'I_Focus_on_My_Work.mp3', 'I_Can_Do_It_By_Myself.mp3', 'I_Am_Brave.mp3', 'Grace_and_Courtesy.mp3', 'Every_Living_Thing_Has_a_Part.mp3', 'Around_the_Sun.mp3', 'A_Friendly_Hello.mp3'];
    const matched = matchSongImport(drafts, names.map(name => ({ name })));
    expect(matched).toHaveLength(10);
    expect(matched.map(item => item.file.name)).toEqual([...names].reverse());
    expect(new Set(matched.map(item => item.draft.id)).size).toBe(10);
    expect(matched.every(item => item.draft.album_key === 'album-2')).toBe(true);
  });
  it('rejects missing, duplicate and unrelated recordings before starting uploads', () => {
    const files = drafts.map(draft => ({ name: draft.filename }));
    expect(() => matchSongImport(drafts, files.slice(1))).toThrow('Missing song file');
    expect(() => matchSongImport(drafts, [...files, files[0]])).toThrow('Duplicate song file');
    expect(() => matchSongImport(drafts, [...files.slice(1), { name: 'Album_1.mp3' }])).toThrow('Unrecognized Album 2 file');
  });
  it('never publishes a partial album or a full track reused as a public preview', () => {
    expect(complete(rows)).toBe(true);
    expect(complete(rows.slice(1))).toBe(false);
    expect(complete(rows.map((row, i) => i === 0 ? { ...row, preview_path: row.storage_path } : row))).toBe(false);
    expect(complete(rows.map(row => ({ ...row, album_key: 'album-1' })))).toBe(false);
  });
  it('keeps lyric drafts inaccessible to anonymous and non-administrator callers', async () => {
    expect((await handler(false, false).serve(post('album-2-drafts'))).status).toBe(401);
    expect((await handler(false, true).serve(post('album-2-drafts'))).status).toBe(403);
    const response = await handler(true, true).serve(post('album-2-drafts'));
    expect(response.status).toBe(200);
    expect((await response.json()).drafts).toHaveLength(10);
  });
  it('publishes all ten staged songs only after the server validates the complete import', async () => {
    const partial = handler(true, true, rows.slice(1));
    expect((await partial.serve(post('publish-album-2-import'))).status).toBe(409);
    expect(partial.update).not.toHaveBeenCalled();
    const ready = handler(true, true);
    expect((await ready.serve(post('publish-album-2-import'))).status).toBe(200);
    expect(ready.update).toHaveBeenCalledWith(expect.objectContaining({ active: true }));
    const other = handler(false, true);
    expect((await other.serve(post('publish-album-2-import'))).status).toBe(403);
    expect(other.update).not.toHaveBeenCalled();
  });
});