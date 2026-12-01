export interface SongImportDraft {
  id: string;
  album_key: 'album-2';
  filename: string;
  title: string;
  description: string;
  sort_order: number;
}

export function matchSongImport<T extends { name: string }>(drafts: SongImportDraft[], files: T[]) {
  if (drafts.length !== 10) throw new Error('The ten Album 2 lyric drafts could not be loaded.');
  const byName = new Map<string, T>();
  for (const file of files) {
    const name = file.name.toLowerCase();
    if (!drafts.some(draft => draft.filename.toLowerCase() === name)) {
      throw new Error(`Unrecognized Album 2 file: ${file.name}`);
    }
    if (byName.has(name)) throw new Error(`Duplicate song file: ${file.name}`);
    byName.set(name, file);
  }
  return drafts.map(draft => {
    const file = byName.get(draft.filename.toLowerCase());
    if (!file) throw new Error(`Missing song file: ${draft.filename}`);
    return { draft, file };
  });
}