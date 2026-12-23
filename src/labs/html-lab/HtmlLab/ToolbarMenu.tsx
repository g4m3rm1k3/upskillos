import { useEffect, useRef, useState } from "react";
import styles from "./HtmlLab.module.css";

export interface MenuItem {
  label: string;
  onSelect: () => void;
  /** A setting that is on or off: shown with a tick. */
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
  hint?: string;
}

// A toolbar button that opens a short list of commands. Arrow keys move
// through the list, Escape closes it and returns focus to the button.
export default function ToolbarMenu({ label, items }: { label: string; items: (MenuItem | "separator")[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", outside);
    list.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    return () => window.removeEventListener("mousedown", outside);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent): void => {
    const buttons = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") { setOpen(false); button.current?.focus(); }
    else if (e.key === "ArrowDown") buttons[(i + 1) % buttons.length]?.focus();
    else if (e.key === "ArrowUp") buttons[(i - 1 + buttons.length) % buttons.length]?.focus();
    else if (e.key === "Tab") setOpen(false);
    else return;
    if (e.key !== "Tab") e.preventDefault();
  };

  return (
    <div className={styles.menuWrap} ref={wrap}>
      <button
        ref={button}
        type="button"
        className={`${styles.tbBtn} ${open ? styles.tbBtnActive : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); } }}
      >
        {label} <span aria-hidden="true" className={styles.menuCaret}>▾</span>
      </button>
      {open && (
        <div className={styles.menuList} role="menu" aria-label={label} ref={list} onKeyDown={onKeyDown}>
          {items.map((item, i) => item === "separator" ? (
            <div key={i} className={styles.menuSeparator} role="separator" />
          ) : (
            <button
              key={item.label}
              type="button"
              role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
              aria-checked={item.checked}
              disabled={item.disabled}
              className={`${styles.menuItem} ${item.danger ? styles.menuItemDanger : ""}`}
              onClick={() => { setOpen(false); item.onSelect(); }}
            >
              <span className={styles.menuTick} aria-hidden="true">{item.checked ? "✓" : ""}</span>
              <span className={styles.menuText}>
                {item.label}
                {item.hint && <span className={styles.menuHint}>{item.hint}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
