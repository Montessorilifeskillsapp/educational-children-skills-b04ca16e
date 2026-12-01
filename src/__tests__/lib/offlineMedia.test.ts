import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { offlineAccessFresh, OFFLINE_ACCESS_WINDOW_MS, removeMedia, savedMedia, saveMedia } from '@/lib/offlineMedia';

describe('24-hour offline media access', () => {
  const verifiedAt = Date.parse('2026-11-30T01:00:00Z');
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('mls:offline-media-access', JSON.stringify({ video: new Date(verifiedAt).toISOString(), song: new Date(verifiedAt).toISOString() }));
  });
  it('sets the media window to exactly 24 hours', () => {
    expect(OFFLINE_ACCESS_WINDOW_MS).toBe(86_400_000);
  });
  for (const kind of ['video', 'song'] as const) {
    it(`${kind} allows access before 24 hours and denies it at the boundary`, () => {
      expect(offlineAccessFresh(kind, verifiedAt + 86_399_999)).toBe(true);
      expect(offlineAccessFresh(kind, verifiedAt + 86_400_000)).toBe(false);
      expect(offlineAccessFresh(kind, verifiedAt + 2 * 86_400_000)).toBe(false);
    });
    it(`${kind} refuses an old seven-day grant`, () => {
      expect(offlineAccessFresh(kind, verifiedAt + 6 * 86_400_000)).toBe(false);
    });
  }
});

describe('Separate album offline access', () => {
  it('removes revoked album songs without removing the other purchased album', async () => {
    const cache = { put: vi.fn(), delete: vi.fn() };
    vi.stubGlobal('caches', { open: async () => cache });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('audio')));
    try {
      await saveMedia('song', 'first-album-song', 'https://app.test/first', { title: 'First', meta: { album_key: 'album-1' } });
      await saveMedia('song', 'second-album-song', 'https://app.test/second', { title: 'Second', meta: { album_key: 'album-2' } });
      await removeMedia('song', ['second-album-song']);
      expect(savedMedia('song').map(s => s.id)).toEqual(['first-album-song']);
      expect(cache.delete).toHaveBeenCalledWith('/offline-media/song/second-album-song');
      expect(cache.delete).not.toHaveBeenCalledWith('/offline-media/song/first-album-song');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});