const DIACRITICS = /[\u064B-\u0652\u0670\u0640]/g;
const BIDI_AND_ZW = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Folding used only for matching signals, never for displaying text.
 * Arabic-Indic digits become ASCII, alef/ya/ta-marbuta variants unify,
 * diacritics and invisible characters drop out.
 */
/**
 * @param {string | null | undefined} text
 * @returns {string}
 */
export function normalizeArabic(text) {
  return String(text ?? '')
    .replace(DIACRITICS, '')
    .replace(BIDI_AND_ZW, '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[،,؛;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * @param {string | null | undefined} text
 * @param {number} [max]
 * @returns {string}
 */
export function snippet(text, max = 220) {
  const clean = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}
