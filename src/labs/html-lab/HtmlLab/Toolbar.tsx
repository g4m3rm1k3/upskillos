import styles from "./HtmlLab.module.css";
import PageSettingsControl from "./PageSettingsControl";
import ToolbarMenu from "./ToolbarMenu";

interface Props {
  showOverlay: boolean;
  showLabels: boolean;
  previewMode: boolean;
  multiPageMode: boolean;
  pageTitle: string;
  faviconUrl: string;
  onChangePageMeta: (next: { pageTitle?: string; faviconUrl?: string }) => void;
  onToggleOverlay: () => void;
  onToggleLabels: () => void;
  onTogglePreview: () => void;
  onToggleMultiPage: () => void;
  onImport: () => void;
  onNew: () => void;
  onUndo: () => void;
  onClear: () => void;
  onExport: () => void;
  onExportSplit: () => void;
  canUndo: boolean;
  onBack?: () => void;
  onLoadExample: () => void;
  onLoadStarter: () => void;
}

export default function Toolbar({
  showOverlay,
  showLabels,
  previewMode,
  multiPageMode,
  pageTitle,
  faviconUrl,
  onChangePageMeta,
  onToggleOverlay,
  onToggleLabels,
  onTogglePreview,
  onToggleMultiPage,
  onImport,
  onNew,
  onUndo,
  onClear,
  onExport,
  onExportSplit,
  canUndo,
  onBack,
  onLoadExample,
  onLoadStarter,
}: Props) {
  return (
    <div className={styles.toolbar}>
      {onBack && (
        <button className={styles.backBtn} onClick={onBack} title="Back to Labs">
          ✕ Close
        </button>
      )}
      <span className={styles.toolbarLogo}>HTML Lab</span>
      <div className={styles.toolbarSep} />

      {/* The two things done all the time: try the page, take back a change. */}
      <button
        className={`${styles.tbBtn} ${previewMode ? styles.tbBtnGoEdit : styles.tbBtnGoPreview}`}
        onClick={onTogglePreview}
        title={previewMode ? "Go back to selecting and editing elements (Esc)" : "Click and type in your page as a visitor would"}
      >
        {previewMode ? "✎ Inspect" : "▶ Interact"}
      </button>
      <button className={styles.tbBtn} onClick={onUndo} disabled={!canUndo} title="Undo the last change">
        ↩ Undo
      </button>

      <div className={styles.toolbarSep} />

      {/* Where a project comes from. */}
      <button className={`${styles.tbBtn} ${styles.tbBtnNew}`} onClick={onNew} title="Start a new blank page">
        <span className={styles.newIcon}>+</span> New
      </button>
      <button className={`${styles.tbBtn} ${styles.tbBtnExample}`} onClick={onLoadExample} title="Open a finished example project to explore">
        🌟 Examples
      </button>
      <button className={`${styles.tbBtn} ${styles.tbBtnStarter}`} onClick={onLoadStarter} title="Open a small starting file for one tool or technique">
        🧩 Starters
      </button>

      <div className={styles.toolbarSep} />

      <ToolbarMenu
        label="File"
        items={[
          { label: "Import files…", hint: "HTML, CSS or JavaScript", onSelect: onImport },
          { label: multiPageMode ? "Export all pages" : "Export as one HTML file", onSelect: onExport },
          ...(!multiPageMode ? [{ label: "Export as separate files", hint: "index.html, styles.css, script.js", onSelect: onExportSplit }] : []),
          "separator",
          { label: multiPageMode ? "Join pages into one" : "Use several pages", onSelect: onToggleMultiPage },
          "separator",
          { label: "Clear the page…", danger: true, onSelect: onClear },
        ]}
      />
      <ToolbarMenu
        label="View"
        items={[
          { label: "Tag labels on the page", checked: showLabels, onSelect: onToggleLabels },
          { label: "Box model of the selection", checked: showOverlay, onSelect: onToggleOverlay },
        ]}
      />
      <PageSettingsControl pageTitle={pageTitle} faviconUrl={faviconUrl} onChange={onChangePageMeta} />
    </div>
  );
}
