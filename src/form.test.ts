// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { readForm, writeForm } from './form';
import { DEFAULT_STATE } from './state';

const html = `
  <form>
    <input name="url" value="https://a.b">
    <input type="radio" name="dots" value="square">
    <input type="radio" name="dots" value="dots" checked>
    <input type="range" name="margin" value="40">
    <input type="checkbox" name="bgTransparent" checked>
    <select name="ec"><option>L</option><option selected>Q</option></select>
  </form>`;

const getForm = () => {
  const form = document.querySelector('form');
  if (!form) throw new Error('form missing');
  return form;
};

describe('form binding', () => {
  it('reads values with the types of the base state', () => {
    document.body.innerHTML = html;
    const form = getForm();
    const s = readForm(form, DEFAULT_STATE);
    expect(s).toMatchObject({
      url: 'https://a.b',
      dots: 'dots',
      margin: 40,
      bgTransparent: true,
      ec: 'Q',
    });
    expect(s.text).toBe(DEFAULT_STATE.text);
  });

  it('writes state back, round-tripping exactly', () => {
    document.body.innerHTML = html;
    const form = getForm();
    const next = { ...DEFAULT_STATE, dots: 'square', margin: 12, bgTransparent: false } as const;
    writeForm(form, next);
    expect(readForm(form, DEFAULT_STATE)).toMatchObject({
      dots: 'square',
      margin: 12,
      bgTransparent: false,
    });
  });
});
