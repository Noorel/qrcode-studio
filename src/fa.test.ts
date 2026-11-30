import { describe, expect, it } from 'vitest';
import { fromPack, isFaId, loadFontAwesome, normalize, searchIcons } from './fa';
import { builtinIcon } from './icons';
import { toQrOptions } from './qr-options';
import { DEFAULT_STATE } from './state';

const raw = (prefix: string, iconName: string, aliases: (string | number)[] = []) => ({
  prefix,
  iconName,
  icon: [512, 512, aliases, 'f000', 'M0 0h1'],
});

describe('fromPack', () => {
  it('dedupes alias exports and skips non-icons', () => {
    const house = raw('fas', 'house', ['home', 127968]);
    const icons = fromPack({ faHouse: house, faHome: house, version: '7', x: null });
    expect(icons).toHaveLength(1);
    expect(icons[0]).toMatchObject({
      id: 'fa-solid:house',
      set: 'solid',
      terms: ['house', 'home'],
    });
    expect(icons[0]?.def).toEqual({
      viewBox: '0 0 512 512',
      body: '<path d="M0 0h1"/>',
      fill: true,
    });
  });
});

describe('searchIcons', () => {
  const icons = fromPack({
    a: raw('fas', 'house', ['home']),
    b: raw('fas', 'house-chimney'),
    c: raw('fab', 'instagram'),
    d: raw('far', 'heart'),
    e: raw('fas', 'mug-hot', ['coffee']),
  });

  it('ranks exact names first and filters by family', () => {
    expect(searchIcons(icons, 'house').results.map((i) => i.name)).toEqual([
      'house',
      'house-chimney',
    ]);
    expect(searchIcons(icons, '', 'brands').results.map((i) => i.name)).toEqual(['instagram']);
  });

  it('understands French words and accents', () => {
    expect(searchIcons(icons, 'Maison').results[0]?.name).toBe('house');
    expect(searchIcons(icons, 'café').results[0]?.name).toBe('mug-hot');
    expect(searchIcons(icons, 'cœur').total).toBe(0); // « cœur » n'est pas dans la table
    expect(searchIcons(icons, 'coeur').results[0]?.name).toBe('heart');
  });

  it('requires every word and honours the limit', () => {
    expect(searchIcons(icons, 'house chimney').results.map((i) => i.name)).toEqual([
      'house-chimney',
    ]);
    expect(searchIcons(icons, '', 'all', 2)).toMatchObject({ total: 5 });
    expect(searchIcons(icons, '', 'all', 2).results).toHaveLength(2);
  });

  it('normalizes queries', () => {
    expect(normalize('  Évènement ')).toBe('evenement');
  });
});

describe('real Font Awesome packs', () => {
  it('loads about 2 000 unique icons with brand logos', async () => {
    const icons = await loadFontAwesome();
    expect(icons.length).toBeGreaterThan(1900);
    expect(new Set(icons.map((i) => i.id)).size).toBe(icons.length);
    expect(searchIcons(icons, 'instagram', 'brands').results[0]?.id).toBe('fa-brands:instagram');
    expect(searchIcons(icons, 'telephone').total).toBeGreaterThan(0);
  });

  it('embeds a Font Awesome icon through the resolver', async () => {
    const icons = await loadFontAwesome();
    const index = new Map(icons.map((i) => [i.id, i.def]));
    const resolve = (id: string) => builtinIcon(id) ?? index.get(id) ?? null;
    const state = { ...DEFAULT_STATE, logo: 'icon' as const, icon: 'fa-brands:github' };
    expect(isFaId(state.icon)).toBe(true);
    const o = toQrOptions(state, 'x', 256, null, resolve);
    expect(decodeURIComponent(o.image ?? '')).toContain('viewBox="0 0 512 512"');
    expect(toQrOptions(state, 'x', 256).image).toBe(''); // pas encore chargée : pas de logo
  });
});
