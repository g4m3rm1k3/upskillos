// A page with a night mode and a little movement. The format is explained in engine.js.
// This app is public: use invented sample content.
import { buttonLook, focusRing, setup } from './shared.js'

const INK = '#392a23', PAPER = '#fff3df', ACCENT = '#893120'
const TOGGLE = "document.documentElement.classList.toggle('night')"

export default {
  id: 'theme',
  title: 'Color themes and motion',
  words: 'dark mode light night colors switch animation variables',
  use: 'Use it for a dark mode, or to change the colors of a whole site in one place.',
  steps: [
    {
      id: 'structure', want: 'Put something on the page to color', term: 'HTML elements',
      keywords: 'structure html start heading button',
      changes: [
        { file: 'html', add: '<main>\n</main>', says: 'The main part of the page.', see: 'Nothing. It is empty.' },
        { file: 'html', after: '<main>', add: '  <h1>Evening walks</h1>', says: 'A title.', see: 'A big bold line.' },
        { file: 'html', after: '<h1>Evening walks</h1>', add: '  <p>Meet at sunset by the lake.</p>', says: 'A line of text.', see: 'Text under the title.' },
        { file: 'html', after: 'Meet at sunset by the lake.</p>', add: '  <button>Night mode</button>', says: 'The switch.', see: 'A small gray button. It does nothing yet.' },
      ],
      why: 'A title, some text and a button. That is enough to see every color in a theme.',
      tweak: 'Add a second paragraph with a link in it.',
      breakIt: { file: 'html', find: '</p>', replace: '', task: 'Delete </p>.', see: 'The button moves up beside the text. A button is allowed inside a paragraph, so the browser thinks it belongs there.' },
    },
    setup({ color: INK, background: PAPER }),
    {
      id: 'colors', want: 'Use one strong color', term: 'Accent color',
      keywords: 'accent brand color button heading palette',
      changes: [
        { css: ['h1', `color: ${ACCENT};`], says: 'A strong color for the title.', see: 'The title turns red-brown.' },
        ...buttonLook(ACCENT, PAPER),
      ],
      why: 'The title and the button have the same color, so you have written it twice. That is fine for two places. It is not fine for fifty.',
      tweak: 'Change the color to #1d4ed8 everywhere. How many places did you have to change?',
      breakIt: { file: 'css', find: `background: ${ACCENT};`, replace: 'background: 893120;', task: 'Delete the # in front of the button color.', see: 'The button turns gray again, with pale words. A color code needs its #.' },
    },
    {
      id: 'variables', want: 'Give each color a name', term: 'Custom properties (CSS variables)',
      keywords: 'variable var root custom property reuse name one place change all',
      changes: [
        { css: [':root', `--accent: ${ACCENT};`], says: 'A variable. Two dashes, a name you choose, and a value. :root is the html element, the parent of everything, so everyone inherits it.', see: 'Nothing. It has a name, but nobody uses it.' },
        { css: ['h1', 'color: var(--accent);'], was: `color: ${ACCENT};`, says: 'var( ) reads the variable.', see: 'Nothing changes, and that is what you want. It is the same color, by its name.' },
        { css: ['button', 'background: var(--accent);'], was: `background: ${ACCENT};`, says: 'The same for the button.', see: 'Nothing changes. Now both follow one line.' },
        { css: [':root', `--paper: ${PAPER};`], says: 'Name the background after its job. "cream" would be a bad name on the day it turns blue.', see: 'Nothing yet.' },
        { css: ['body', 'background: var(--paper);'], was: `background: ${PAPER};`, says: 'Use it for the page.', see: 'Nothing changes.' },
        { css: ['button', 'color: var(--paper);'], was: `color: ${PAPER};`, says: 'The words on the button are the color of the page, as if they were cut out.', see: 'Nothing changes.' },
        { css: [':root', `--ink: ${INK};`], says: 'And the color of the text.', see: 'Nothing yet.' },
        { css: ['body', 'color: var(--ink);'], was: `color: ${INK};`, says: 'Use it for the text.', see: 'Nothing changes. Every color on the page now has a name.' },
      ],
      why: 'Changing how code is written without changing what it does is called refactoring. "Nothing changed" is the proof that you did it right.',
      tweak: 'Change --accent to #1d4ed8 in :root. One line, and the title and button both follow.',
      breakIt: { file: 'css', find: 'var(--accent)', replace: 'var(--acent)', task: 'Leave out one c in the button rule.', see: 'The button loses its color, and its pale words are almost invisible. There is no error: a variable that does not exist is just empty.' },
    },
    {
      id: 'night', want: 'Write a second set of colors', term: 'Theme',
      keywords: 'dark mode night theme palette class root second colors',
      changes: [
        { css: [':root.night', '--paper: #19283e;'], says: 'The html element when it has the class night. No space between them, because it is one element.', see: 'Nothing. Nobody has that class yet.' },
        { css: [':root.night', '--ink: #eef6ff;'], says: 'Light text for a dark page.', see: 'Nothing yet.' },
        { css: [':root.night', '--accent: #9fddf5;'], says: 'A paler accent. The red-brown would be hard to read on dark blue.', see: 'Nothing yet. The next step switches it on.' },
      ],
      why: 'You did not write new rules for the title or the button. They ask for --accent, and the answer changes.',
      tweak: 'To look at it now, change :root.night to :root for a moment, then change it back.',
      breakIt: { file: 'css', find: ':root.night', replace: ':root .night', invisible: true, task: 'Put a space before .night. You will notice it in the next step.', see: 'The switch does nothing. With a space, it means "something with the class night inside the html element".' },
    },
    {
      id: 'switch', want: 'Switch between the two', term: 'Toggling a class',
      keywords: 'toggle classList switch dark mode click button documentElement javascript',
      changes: [
        { file: 'js', add: "const button = document.querySelector('button')", says: 'Find the button.', see: 'Nothing yet.' },
        { file: 'js', add: "\nbutton.addEventListener('click', () => {\n})", says: 'Wait for a press.', see: 'Nothing yet.' },
        { file: 'js', after: "button.addEventListener('click', () => {", add: `  ${TOGGLE}`, says: 'documentElement is the html element, the one that :root selects. toggle puts the class on, or takes it off.', see: 'Press the button. The whole page turns dark. Press again and it is light.' },
      ],
      why: 'The JavaScript does not know a single color. It only says "night". The CSS knows what night looks like.',
      tweak: 'Write a third theme, with its own class name, and switch to that one instead.',
      breakIt: { file: 'js', find: "toggle('night')", replace: "toggle('dark')", invisible: true, task: "Change 'night' to 'dark', then press the button.", see: 'Nothing happens, and there is no error. The class goes on, but no CSS is waiting for it.' },
    },
    {
      id: 'announce', want: 'Say if it is on', term: 'ARIA pressed',
      keywords: 'aria-pressed toggle button accessibility screen reader on off state',
      changes: [
        { file: 'html', find: '<button>', replace: '<button aria-pressed="false">', says: 'This makes it a toggle button: one that is on or off.', see: 'Nothing on the screen. A screen reader says "Night mode, toggle button, not pressed".' },
        { file: 'js', find: `  ${TOGGLE}`, replace: `  const isNight = ${TOGGLE}`, says: 'toggle also gives an answer: true if the class is on now, false if it is off. Keep it.', see: 'Nothing changes.' },
        { file: 'js', after: 'const isNight =', add: "  button.setAttribute('aria-pressed', isNight)", says: 'Put that answer in the attribute.', see: 'Nothing on the screen, but a screen reader hears it change.' },
      ],
      why: 'The words stay "Night mode", and pressed says whether it is on. If you changed the words as well, it would say "Day mode, pressed", and nobody would know which one you have.',
      tweak: 'Add [aria-pressed="true"] { outline: 2px solid; }.',
      breakIt: { file: 'js', find: "'aria-pressed', isNight", replace: "'aria-pressed', 'isNight'", invisible: true, task: 'Put quotes around isNight.', see: 'It looks the same, but the attribute now says "isNight". In quotes it is only a word, not your variable.' },
    },
    {
      id: 'motion', want: 'Make the change soft', term: 'Transition',
      keywords: 'animation transition fade smooth motion hover transform move lift slow',
      changes: [
        { css: ['body', 'transition: background-color 0.4s, color 0.4s;'], says: 'When one of these properties changes, take 0.4 seconds over it.', see: 'Press the button. The page fades from light to dark.' },
        { css: ['button', 'transition: transform 0.2s;'], says: 'The same for transform, which you will use in the next line.', see: 'Nothing yet.' },
        { css: ['button:hover', 'transform: translateY(-3px);'], says: 'Move it 3px up. Y is up and down, and minus is up.', see: 'Move the mouse over the button. It lifts a little.' },
      ],
      why: 'transform moves something without pushing its neighbors, so it is smooth even on a slow phone.',
      tweak: 'Change 0.4s to 3s. Slow motion is a good way to see what a transition does.',
      breakIt: { file: 'css', find: 'transform 0.2s', replace: 'transform 0.2', invisible: true, task: 'Delete the s after 0.2, then move the mouse over the button.', see: 'It jumps instead of gliding. A time needs a unit, and the browser skips the line without one.' },
    },
    {
      id: 'reduce', want: 'Respect people who get dizzy', term: 'Reduced motion',
      keywords: 'prefers-reduced-motion accessibility dizzy animation off media query',
      changes: [
        { file: 'css', add: '\n@media (prefers-reduced-motion: reduce) {\n}', says: 'A media query can ask about more than size. This one asks if the person has turned off animation on their device.', see: 'Nothing. It is empty.' },
        { file: 'css', after: '@media (prefers-reduced-motion: reduce) {', add: '  body, button { transition: none; }', says: 'No soft changes for them.', see: 'Nothing, unless you have that setting on. Then the page changes at once.' },
        { file: 'css', after: 'body, button { transition: none; }', add: '  button:hover { transform: none; }', says: 'And no lifting.', see: 'The same: only people with that setting notice.' },
      ],
      why: 'Movement on a screen makes some people feel sick. They have already told their device, so all you have to do is listen.',
      tweak: 'In Windows, open Settings, Accessibility, Visual effects, and turn off Animation effects. Look at the page again.',
      breakIt: { file: 'css', find: 'reduce)', replace: 'no-preference)', invisible: true, task: 'Change reduce to no-preference, then press the button.', see: 'The fade is gone for you, and the people who asked for less movement now get all of it.' },
    },
    {
      id: 'system', want: 'Start with what they already use', term: 'Color scheme preference',
      keywords: 'prefers-color-scheme system dark automatic default matchmedia',
      changes: [
        { file: 'js', add: "\nif (matchMedia('(prefers-color-scheme: dark)').matches) button.click()", says: 'matchMedia asks a media query from JavaScript. matches is true or false. If the device is set to dark, press the button for them.', see: 'If your computer uses dark mode, the page now opens in night mode. If not, nothing changes.' },
      ],
      why: 'Someone with a dark screen at night should not get a bright page in the face. They can still press the button.',
      tweak: 'Change dark to light and see which one your computer uses.',
      breakIt: { file: 'js', find: ".matches) button", replace: ") button", task: 'Delete .matches.', see: 'The page always opens in night mode. matchMedia gives back an object, and an object always counts as true.' },
    },
    focusRing('#c2700a'),
  ],
  parts: [
    { selector: 'button', name: 'The switch', term: 'Toggle button', about: 'A button that is on or off. When it slides, people call it a switch.', steps: ['colors', 'switch', 'announce', 'motion'] },
    { selector: 'h1', name: 'The title', term: 'Heading in the accent color', about: 'It uses --accent, like the button.', steps: ['colors', 'variables'] },
    { selector: 'p', name: 'The text', term: 'Body text', about: 'It inherits --ink from the body.', steps: ['variables'] },
    { selector: 'main', name: 'The content', term: 'Main content', about: 'The parent of the title, text and button.', steps: ['structure'] },
    { selector: 'body', name: 'The page', term: 'Theme surface', about: 'Its background is --paper. You could say: "the paper color is too yellow in the light theme".', steps: ['setup', 'variables', 'night', 'motion'] },
  ],
}
