/**
 * help.js — the Help tab. Short answers in plain words (about 3rd-grade English),
 * all inside the app, so it works with no internet. Every answer matches what
 * the app really does today; if a screen changes, change its answer here.
 *
 *   #/help   list of questions; tap one to open the answer
 */

import { h } from './form.js';

export const HELP = [
  ['How do I add an entry?', [
    'Tap "Entries", then "+ New entry".',
    'Pick what you are writing down. Fill in the numbers. Tap "Save".',
    'You can add photos too.']],
  ['I have no internet. Is that OK?', [
    'Yes. Your work is saved on this device first.',
    'When you have internet, the app sends it by itself. You can also tap "Send now".']],
  ['What do the words on my entries mean?', [
    '"Saved on phone": it is safe here. It is not sent yet.',
    '"Sending": it is going to the office now.',
    '"Sent": the office has it.',
    '"Please check" or "Please fix this one": a leader sent it back. Tap it and read the note.']],
  ['How do I take a photo of a receipt?', [
    'Hold the receipt flat. Use good light.',
    'Pick "A receipt (no people)" when it asks "What is in this photo?".',
    'Look at the photo. If you cannot read the numbers, take it again.']],
  ['A photo has people in it. What do I do?', [
    'Ask them first. Tell them where the photo will be used.',
    'Pick "People" and write each name.',
    'If a person is under 18, a parent or guardian must say yes.']],
  ['What are Notes?', [
    'Notes are short messages to your leaders.',
    'Tap "Notes", then "+ Write a note". Your leader can read it.',
    'Do not put secret things in a note.']],
  ['I see two copies of one entry. Which one?', [
    'This happens when someone changed the entry while you had no internet.',
    'You will see "My phone\'s copy" and "Office copy".',
    'Pick the one that is right. If you are not sure, ask your leader.']],
  ['I am sharing this device.', [
    'Tap "Sign out" while you have internet. Wait for the sign-in screen.',
    'Your unsent work stays on the device. The next person cannot open it.']],
  ['Something is wrong. Who do I ask?', [
    'Ask your leader. Tell them what you tapped and what you saw.']],
];

// Draws the Help tab. The answers are on the phone, so they work with no internet.
export function renderHelp(main) {
  main.replaceChildren(
    h('h2', {}, 'Help'),
    h('p', { class: 'help' }, 'Tap a question to see the answer. This works with no internet.'),
    ...HELP.map(([q, lines]) => h('details', { class: 'help-box help-q' },
      h('summary', {}, q),
      h('div', { class: 'help-a' }, lines.map((l) => h('p', {}, l))))));
}
