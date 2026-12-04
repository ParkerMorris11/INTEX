'use strict';

/**
 * Rough Flesch–Kincaid grade level for short UI strings (English).
 * Used to guard field-staff copy at about 3rd-grade reading level.
 */

function countSyllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const groups = w.match(/[aeiouy]+/g);
  let count = groups ? groups.length : 1;
  if (w.endsWith('e') && count > 1 && !w.endsWith('le')) count -= 1;
  return Math.max(1, count);
}

function stats(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (!clean) return { words: 0, sentences: 0, syllables: 0, grade: 0 };
  const words = clean.split(' ').filter(Boolean);
  const sentences = Math.max(1, (clean.match(/[.!?]+/g) || []).length);
  const syllables = words.reduce((n, w) => n + countSyllables(w), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
  return { words: words.length, sentences, syllables, grade };
}

/** FK grade level; returns 0 for empty or very short labels (buttons, badges). */
function fleschKincaidGrade(text) {
  const { grade, words } = stats(text);
  if (!words) return 0;
  if (words <= 2) return 0;
  return grade;
}

module.exports = { fleschKincaidGrade, stats };