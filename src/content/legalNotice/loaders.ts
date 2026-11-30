import type { LegalLoaders } from '@/content/legal/types';

export const noticeLoaders: LegalLoaders = {
  es: () => import('./es.json'),
  de: () => import('./de.json'),
  zh: () => import('./zh.json'),
  sw: () => import('./sw.json'),
  hi: () => import('./hi.json'),
};
