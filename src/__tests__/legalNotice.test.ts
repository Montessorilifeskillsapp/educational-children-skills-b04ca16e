import { describe, expect, it } from 'vitest';
import { noticeEn } from '@/content/legalNotice/notice.en';
import { noticeLoaders } from '@/content/legalNotice/loaders';
import { loadLegalDoc } from '@/content/legal/types';

describe('Owner-supplied company data', () => {
  for (const lang of ['en', 'es', 'de', 'zh', 'sw', 'hi']) {
    it(`${lang} preserves the supplied address`, async () => {
      const doc = await loadLegalDoc(noticeLoaders, lang, noticeEn);
      expect(doc.sections.find(s => s.id === 'address')?.blocks.slice(0, 2)).toEqual([{ p: '1507 Dundee park' }, { p: 'Bulverde, Texas 78163' }]);
    });
    it(`${lang} preserves the phone destination`, async () => {
      const doc = await loadLegalDoc(noticeLoaders, lang, noticeEn);
      expect(doc.sections.find(s => s.id === 'contact')?.blocks[1]).toEqual({ p: '[+12109290880](tel:+12109290880)' });
    });
    it(`${lang} preserves the LLC registration identifier`, async () => {
      const doc = await loadLegalDoc(noticeLoaders, lang, noticeEn);
      expect(doc.sections.find(s => s.id === 'registration')?.blocks).toEqual([{ p: '806672189' }]);
    });
  }
});