// Song artwork matching the website (montessoristorybooks.com/songs), keyed by song title.
import child from '@/assets/songs/child.jpg.asset.json';
import numbers from '@/assets/songs/numbers.jpg.asset.json';
import shapes from '@/assets/songs/shapes.jpg.asset.json';
import rainbow from '@/assets/songs/rainbow.jpg.asset.json';
import dwarf from '@/assets/songs/dwarf.webp.asset.json';
import lineup from '@/assets/songs/lineup.jpg.asset.json';
import a2_0 from '@/assets/songs/album2-i-can-do-it-by-myself.jpg.asset.json';
import a2_1 from '@/assets/songs/album2-i-am-brave.jpg.asset.json';
import a2_2 from '@/assets/songs/album2-grace-and-courtesy-everyday.jpg.asset.json';
import a2_3 from '@/assets/songs/album2-a-friendly-hello.jpg.asset.json';
import a2_4 from '@/assets/songs/album2-the-joy-of-sharing.jpg.asset.json';
import a2_5 from '@/assets/songs/album2-the-world-is-our-home.jpg.asset.json';
import a2_6 from '@/assets/songs/album2-peace-begins-with-me.jpg.asset.json';
import a2_7 from '@/assets/songs/album2-every-living-thing.jpg.asset.json';
import a2_8 from '@/assets/songs/album2-i-focus-on-my-work.jpg.asset.json';
import a2_9 from '@/assets/songs/album2-around-the-sun.jpg.asset.json';

// Album 2 artwork (official Suno covers), matched by exact song title before the Album 1 rules.
const ALBUM_2: Record<string, string> = {
  "i can do it by myself": a2_0.url,
  "i am brave": a2_1.url,
  "grace and courtesy everyday": a2_2.url,
  "a friendly hello": a2_3.url,
  "the joy of sharing": a2_4.url,
  "the world is our home": a2_5.url,
  "peace begins with me": a2_6.url,
  "every living thing": a2_7.url,
  "i focus on my work": a2_8.url,
  "around the sun": a2_9.url,
};

const PICKLES = '/__l5e/assets-v1/8c31a694-a4ee-4ee1-a44d-a46b4ed1be8b/pickles-cat-learns-to-clean-up.jpg';
const RED_FOX = '/__l5e/assets-v1/7c373cf1-78c9-4090-9698-d85a88cb4725/red-velvet-fox-learns-to-read.jpg';
const FUDGE = '/__l5e/assets-v1/100d9963-d393-43c9-a379-4ce32f93dbc9/fudge-bear-continents.jpg';
const MACAROON = '/__l5e/assets-v1/9ca50038-23b2-4775-a051-e94f4f153bd0/macaroon-owl-planets.jpg';

// Order matters: "dwarf" must match before "planet".
const RULES: [RegExp, string][] = [
  [/montessori child/i, child.url],
  [/love our work|clean.?up/i, PICKLES],
  [/letter sounds/i, RED_FOX],
  [/numbers/i, numbers.url],
  [/shapes/i, shapes.url],
  [/continent/i, FUDGE],
  [/dwarf/i, dwarf.url],
  [/planet|round the sun/i, MACAROON],
  [/rainbow|colou?rs/i, rainbow.url],
  [/line.?up/i, lineup.url],
];

export function songCoverFor(title: string): string | null {
  const exact = ALBUM_2[title.trim().toLowerCase()];
  if (exact) return exact;
  return RULES.find(([re]) => re.test(title))?.[1] ?? null;
}
