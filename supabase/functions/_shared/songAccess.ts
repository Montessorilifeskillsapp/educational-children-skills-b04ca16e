/** Public samples must be distinct uploaded clips, never the purchased file. */
export function publicSongPreviewPath(song: { preview_path?: string | null; storage_path?: string | null }): string | null {
  const preview = song.preview_path?.trim();
  const normalize = (path: string) => path.replace(/^\/+/, '').split('/').map((part) => decodeURIComponent(part)).join('/');
  if (!preview || !song.storage_path || normalize(preview) === normalize(song.storage_path)) return null;
  return preview;
}