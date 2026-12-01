import drafts from './content/album-2.json' with { type: 'json' };

export const album2Drafts = drafts;

type ImportedRow = {
  id: string;
  album_key: string;
  storage_path: string;
  preview_path: string | null;
};

export function album2ImportComplete(rows: ImportedRow[]) {
  return album2Drafts.every(draft => {
    const row = rows.find(song => song.id === draft.id && song.album_key === 'album-2');
    if (!row?.storage_path || !row.preview_path || row.storage_path === row.preview_path) return false;
    return row.storage_path.startsWith('tracks/') && row.preview_path.startsWith('previews/');
  });
}