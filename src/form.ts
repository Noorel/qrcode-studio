import type { State } from './state';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | RadioNodeList;

const field = (form: HTMLFormElement, key: string) => form.elements.namedItem(key) as Field | null;

const isCheckbox = (f: Field): f is HTMLInputElement =>
  f instanceof HTMLInputElement && f.type === 'checkbox';

/** Lit le formulaire ; chaque valeur est convertie dans le type de la valeur de `base`. */
export function readForm(form: HTMLFormElement, base: State): State {
  const out = { ...base } as Record<string, unknown>;
  for (const [key, current] of Object.entries(base)) {
    const f = field(form, key);
    if (!f) continue;
    if (typeof current === 'boolean') out[key] = isCheckbox(f) && f.checked;
    else if (typeof current === 'number') {
      const n = Number(f.value);
      if (Number.isFinite(n) && f.value !== '') out[key] = n;
    } else out[key] = f.value;
  }
  return out as unknown as State;
}

/** Reflète l'état dans le formulaire (presets, réinitialisation, restauration). */
export function writeForm(form: HTMLFormElement, state: State) {
  for (const [key, value] of Object.entries(state)) {
    const f = field(form, key);
    if (!f) continue;
    if (isCheckbox(f)) f.checked = Boolean(value);
    else f.value = String(value);
  }
}
