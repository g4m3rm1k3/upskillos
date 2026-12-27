// Steps that several pages share. Each page still starts from an empty editor, so nothing is hidden.

/** The first styles of nearly every page. */
export const setup = ({ color, background, padding = true }) => ({
  id: 'setup', want: 'Set up the page', term: 'Base styles',
  keywords: 'box-sizing margin font color background start reset body',
  changes: [
    { css: ['*', 'box-sizing: border-box;'],
      says: '* means everything. From now on, a width includes the padding and the border.',
      see: 'Nothing yet. It saves you trouble with widths later.' },
    { css: ['body', 'margin: 0;'],
      says: 'Remove the space the browser puts around every page.',
      see: 'Everything moves out to the edge.' },
    ...(padding ? [{ css: ['body', 'padding: 24px;'],
      says: 'Your own space inside the page, the same on all sides.',
      see: 'Everything moves in from the edges.' }] : []),
    { css: ['body', 'font-family: system-ui, sans-serif;'],
      says: 'Use the font of the computer. Children inherit it, except buttons and form fields.',
      see: 'The font changes.' },
    { css: ['body', `color: ${color};`],
      says: 'The color of the text.',
      see: 'The text is not pure black any more. Look closely, it is a small change.' },
    { css: ['body', `background: ${background};`],
      says: 'The color behind everything.',
      see: 'The page gets a soft color.' },
  ],
  why: 'These lines start almost every page you will ever make. Set them once on the body, and most of what is inside follows.',
  tweak: 'Swap the text color and the background color. Is it still easy to read?',
  breakIt: padding
    ? { file: 'css', find: 'padding: 24px;', replace: '', task: 'Delete padding: 24px;.', see: 'The text sticks to the edge of the window. Text needs some room around it to be easy to read.' }
    : { file: 'css', find: 'margin: 0;', replace: '', task: 'Delete margin: 0;.', see: 'A thin gap comes back around the page. That one is from the browser, not from you.' },
})

/** A strong main button, one line at a time. */
export const buttonLook = (background, color = 'white', selector = 'button') => [
  { css: [selector, `background: ${background};`],
    says: 'The color of the button itself.',
    see: 'The button gets a strong color, and the words on it are hard to read.' },
  { css: [selector, `color: ${color};`],
    says: 'The color of the words.',
    see: 'The words are easy to read again.' },
  { css: [selector, 'padding: 10px 16px;'],
    says: 'Space inside: 10px above and below, 16px at the sides.',
    see: 'The button gets bigger, so it is easier to press.' },
  { css: [selector, 'border: 0;'],
    says: 'No border.',
    see: 'The thin edge around the button goes.' },
  { css: [selector, 'border-radius: 8px;'],
    says: 'Round the corners.',
    see: 'The corners go round.' },
  { css: [selector, 'font: inherit;'],
    says: 'Use the font and size of the page. Buttons do not inherit them unless you ask.',
    see: 'The words get a little bigger and match the rest.' },
]

/** Something to see when you use the Tab key. */
export const focusRing = (color, inside = false) => ({
  id: 'focus', want: 'Show where the keyboard is', term: 'Focus indicator',
  keywords: 'tab keyboard outline focus-visible accessibility accessible ring',
  changes: [
    { css: [':focus-visible', `outline: 3px solid ${color};`],
      says: 'With no element in front of the colon, this is any element the keyboard has reached. An outline is drawn around it and takes no space.',
      see: 'Click the preview, then press Tab. A strong line shows where you are.' },
    { css: [':focus-visible', `outline-offset: ${inside ? '-3px' : '3px'};`],
      says: inside ? 'Move the line in by its own width, because the edge of a panel cuts it off outside.' : 'The gap between the element and the line.',
      see: inside ? 'The whole line shows, even on a panel that touches the edge.' : 'The line moves away from the element and is easier to see.' },
  ],
  why: 'Some people never touch a mouse. Without this line they cannot tell what Enter will press.',
  tweak: 'Change solid to dashed, then press Tab again.',
  breakIt: { file: 'css', find: `outline: 3px solid ${color};`, replace: 'outline: none;', invisible: true, task: `Change the outline to outline: none;, then press Tab.`, see: 'You can still move with Tab, but you cannot see where you are. This line is on many real websites, because someone thought the outline was ugly.' },
})
