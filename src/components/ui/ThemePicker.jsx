import { lazy, Suspense, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useGlobalTheme } from '../../context/ThemeContext.jsx';
import { STUDIO_THEMES } from '../../utils/studioThemes.js';

const loadThemeModal = () => import('./ThemeModal.jsx');
const ThemeModal = lazy(loadThemeModal);

/** The top bar's button for the theme and text settings. */
export default function ThemePicker() {
  const [isOpen, setIsOpen] = useState(false);
  const { studioTheme, isDarkGlobal } = useGlobalTheme();
  const Icon = isDarkGlobal ? Moon : Sun;

  return (
    <>
      <button
        onPointerEnter={loadThemeModal}
        onClick={() => setIsOpen(o => !o)}
        className={`relative flex items-center justify-center nav-tool-btn transition-colors ${
          isOpen
            ? 'text-indigo-500 dark:text-indigo-400'
            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
        aria-label="Appearance and themes"
        data-hint="Appearance and themes"
        data-hint-more="Light or dark, colours, fonts, and how the taskbar looks."
      >
        <span
          className="absolute top-1 right-1 w-2 h-2 rounded-full border border-white dark:border-slate-800 shadow-sm transition-colors duration-300"
          style={{ background: STUDIO_THEMES[studioTheme]?.accentHex || '#0ea5e9' }}
        />
        <Icon className="w-[18px] h-[18px]" />
      </button>

      {/* Suspense has to be the inner one: around AnimatePresence, the opening animation never starts. */}
      <AnimatePresence>
        {isOpen && (
          <Suspense key="theme-modal" fallback={null}>
            <ThemeModal onClose={() => setIsOpen(false)} />
          </Suspense>
        )}
      </AnimatePresence>
    </>
  );
}
