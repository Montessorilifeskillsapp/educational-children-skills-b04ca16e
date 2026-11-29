import en from './storage/en.json';
import { recoverIfStale } from '@/lib/staleBuild';

export type StorageInventory = typeof en;
export const inventoryEn: StorageInventory = en;
const loaders: Record<string, () => Promise<{ default: StorageInventory }>> = {
  es: () => import('./storage/es.json'),
  de: () => import('./storage/de.json'),
  zh: () => import('./storage/zh.json'),
  sw: () => import('./storage/sw.json'),
  hi: () => import('./storage/hi.json'),
};
export async function loadStorageInventory(lang: string): Promise<StorageInventory> {
  const load = loaders[lang];
  if (!load) return en;
  try { return (await load()).default; }
  catch (error) { recoverIfStale(error); return en; }
}