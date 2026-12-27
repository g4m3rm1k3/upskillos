// The pages of Style a Page, in the order to learn them. To add one, write it in style-pages/ (engine.js
// explains the format), list it here, and give it challenges in src/labs/frontend-challenges.
import api from './style-pages/api.js'
import board from './style-pages/board.js'
import centeredCard from './style-pages/centered-card.js'
import dashboard from './style-pages/dashboard.js'
import dialog from './style-pages/dialog.js'
import form from './style-pages/form.js'
import hero from './style-pages/hero.js'
import menu from './style-pages/menu.js'
import sidebar from './style-pages/sidebar.js'
import table from './style-pages/table.js'
import theme from './style-pages/theme.js'

export const PAGES = [centeredCard, dashboard, hero, menu, form, dialog, sidebar, table, theme, api, board]
export { addChange, brokenCode, changeStates, codeAt, fileOf, isIn, removeChange, shown } from './style-pages/engine.js'
export { baseAfterTyping, newLines } from './style-pages/new-lines.js'
