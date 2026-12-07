/** Variantes del español en que se narra. Deben coincidir con las carpetas de narracion/. */
export const NARRATION_LANGUAGES = [
  { id: 'es-ES', name: 'Español de España' },
  { id: 'es-419', name: 'Español latinoamericano' },
] as const;

const KEY = 'avalon:idioma-narracion';

/** El idioma elegido se recuerda en el dispositivo: quien narra suele ser siempre el mismo. */
export function loadNarrationLanguage(): string {
  const saved = localStorage.getItem(KEY);
  return NARRATION_LANGUAGES.some((language) => language.id === saved) ? (saved as string) : 'es-ES';
}

export function saveNarrationLanguage(language: string): void {
  localStorage.setItem(KEY, language);
}
