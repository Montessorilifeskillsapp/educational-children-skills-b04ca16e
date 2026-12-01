/** Stable identities preserve legacy purchases while keeping albums independent. */
export const SONG_ALBUMS = [
  { key: 'album-1', planId: 'songs-bundle', product: 'songs_bundle', title: "Kerry's Montessori Songs — Album 1", unitAmount: 9999 },
  { key: 'album-2', planId: 'songs-bundle-2', product: 'songs_bundle_vol2', title: "Kerry's Montessori Songs — Album 2", unitAmount: 9999 },
] as const;
export type SongAlbumKey = typeof SONG_ALBUMS[number]['key'];
export const songAlbumByKey = (key: unknown) => SONG_ALBUMS.find(album => album.key === key);
export const songAlbumByPlan = (plan: unknown) => SONG_ALBUMS.find(album => album.planId === plan);
export function ownsSongAlbum(key: unknown, products: readonly string[], fullAccess = false): boolean {
  const album = songAlbumByKey(key);
  return Boolean(album && (fullAccess || products.includes(album.product)));
}