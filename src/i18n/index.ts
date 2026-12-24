import en from './en.json';

export type Key = keyof typeof en;
/** To add a language: copy en.json, translate the values and list it here. Missing keys fall back to English. */
const languages: Record<string, Partial<Record<Key, string>>> = { en };
let current = 'en';

export const setLanguage = (code: string) => {
  if (languages[code]) current = code;
};

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const text = languages[current]?.[key] ?? en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
