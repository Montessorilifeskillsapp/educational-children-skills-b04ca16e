import { describe, expect, it } from 'vitest';
import { inventoryEn, loadStorageInventory } from '@/content/legal/storageInventory';

describe('legal inventory loading', () => {
  for (const lang of ['es', 'de', 'zh', 'sw', 'hi']) {
    it(`loads ${lang} with the same storage identifiers and categories`, async () => {
      const translated = await loadStorageInventory(lang);
      expect(translated.rows.map(({ identifier, provider, category }) => ({ identifier, provider, category })))
        .toEqual(inventoryEn.rows.map(({ identifier, provider, category }) => ({ identifier, provider, category })));
    });
  }
  it('falls back to English for unsupported languages', async () => {
    expect(await loadStorageInventory('xx')).toBe(inventoryEn);
  });
});