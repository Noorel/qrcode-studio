// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { applyCustomCorners, bevelRect, dotPath, roundedRect, squarePath } from './corners';
import { PRESETS } from './presets';
import { toQrOptions } from './qr-options';
import { DEFAULT_STATE } from './state';

describe('corner paths', () => {
  it('draws a closed rounded rect and clamps radii', () => {
    const d = roundedRect(0, 0, 10, [20, 0, 2, 0]);
    expect(d.startsWith('M5 0')).toBe(true); // rayon ramené à la moitié du côté
    expect(d.endsWith('Z')).toBe(true);
  });

  it('draws an octagon', () => {
    expect(bevelRect(0, 0, 10, 2)).toBe('M2 0H8L10 2V8L8 10H2L0 8V2Z');
  });

  it('builds outer + inner rings for squares (two sub-paths)', () => {
    for (const t of ['leaf', 'bevel'] as const)
      expect(squarePath(t, 0, 0, 70).match(/M/g)).toHaveLength(2);
  });

  it('keeps the centre of every dot shape filled', () => {
    for (const t of ['leaf', 'bevel', 'diamond'] as const)
      expect(dotPath(t, 0, 0, 30)).toMatch(/Z$/);
  });
});

describe('applyCustomCorners', () => {
  const svgWithCorners = () => {
    document.body.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="clip-path-corners-square-color-0-0-1"><rect/></clipPath>
        <clipPath id="clip-path-corners-square-color-1-0-1"><rect/></clipPath>
        <clipPath id="clip-path-corners-dot-color-0-0-1"><rect/></clipPath>
      </defs>
      <rect x="10" y="10" width="70" height="70" clip-path="url('#clip-path-corners-square-color-0-0-1')"/>
      <rect x="200" y="10" width="70" height="70" clip-path="url('#clip-path-corners-square-color-1-0-1')"/>
      <rect x="30" y="30" width="30" height="30" clip-path="url('#clip-path-corners-dot-color-0-0-1')"/>
    </svg>`;
    return document.querySelector('svg') as unknown as SVGElement;
  };

  it('replaces library shapes and rotates the top-right finder', () => {
    const svg = svgWithCorners();
    applyCustomCorners(svg, 'leaf', 'diamond');
    const tl = svg.querySelector('#clip-path-corners-square-color-0-0-1 path');
    const tr = svg.querySelector('#clip-path-corners-square-color-1-0-1 path');
    const dot = svg.querySelector('#clip-path-corners-dot-color-0-0-1 path');
    expect(tl?.getAttribute('d')).toBe(squarePath('leaf', 10, 10, 70));
    expect(tl?.getAttribute('transform')).toBeNull();
    expect(tr?.getAttribute('transform')).toBe('rotate(90 235 45)');
    expect(dot?.getAttribute('d')).toBe(dotPath('diamond', 30, 30, 30));
    expect(svg.querySelectorAll('clipPath rect')).toHaveLength(0);
  });

  it('leaves native corner types untouched', () => {
    const svg = svgWithCorners();
    applyCustomCorners(svg, 'extra-rounded', 'dot');
    expect(svg.querySelectorAll('clipPath path')).toHaveLength(0);
  });
});

it('asks the library for square bases under custom corners', () => {
  const o = toQrOptions({ ...DEFAULT_STATE, cornerSquare: 'leaf', cornerDot: 'bevel' }, 'x', 100);
  expect(o.cornersSquareOptions?.type).toBe('square');
  expect(o.cornersDotOptions?.type).toBe('square');
});

it('offers plenty of presets with unique names', () => {
  expect(PRESETS.length).toBeGreaterThanOrEqual(16);
  expect(new Set(PRESETS.map((p) => p.name)).size).toBe(PRESETS.length);
});
