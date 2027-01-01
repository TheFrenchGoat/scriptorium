// src/renderer/i18n/dict.ts
// Dictionnaire de traduction : un fichier par langue.
import { en } from './dict-en';
import { fr } from './dict-fr';

export { en, fr };
export type { TranslationKey } from './dict-fr';

export const dict = {
  fr,
  en
};
