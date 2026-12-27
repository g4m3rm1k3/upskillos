// The lab's style sheet.

// ─────────────────────────────────────────────────────────────────
//  STYLES
// ─────────────────────────────────────────────────────────────────
export const STYLES = `
#physlab-root {
  --bg:         var(--app-bg);
  --surface:    var(--app-sunk);
  --surface2:   var(--app-panel);
  --surface3:   var(--app-sunk);
  --border:     var(--app-line);
  --border2:    var(--app-line);
  --phosphor:   var(--app-accent);
  --phosphor2:  var(--app-accent);
  --phosphor-d: var(--app-accent-soft);
  --amber:      var(--app-warn);
  --amber-d:    color-mix(in srgb, var(--app-warn) 12%, transparent);
  --red:        var(--app-error);
  --blue:       var(--app-chart-blue);
  --blue-d:     color-mix(in srgb, var(--app-chart-blue) 12%, transparent);
  --violet:     var(--app-chart-purple);
  --text:       var(--app-text);
  --text2:      var(--app-muted);
  --text3:      var(--app-muted);
  --text-bright:var(--app-text);
  --mono:       'JetBrains Mono','Fira Code',monospace;
  --sans:       'Segoe UI','Inter',system-ui,sans-serif;
  --serif:      'Georgia',Cambria,serif;
  --header-h:   58px;
  --sidebar-w:  320px;
  --controls-h: 84px;
}
#physlab-root *, #physlab-root *::before, #physlab-root *::after { box-sizing: border-box; margin:0; padding:0; }
#physlab-root { font-family: var(--sans); font-size:14px; line-height:1.6; }
#physlab-root ::-webkit-scrollbar { width:4px; height:4px; }
#physlab-root ::-webkit-scrollbar-track { background:var(--surface); }
#physlab-root ::-webkit-scrollbar-thumb { background:var(--border); border-radius:2px; }

/* Header */
#physlab-root .pl-header {
  display:flex; align-items:center; gap:0;
  background:var(--app-panel); border-bottom:1px solid var(--border);
  padding:0; z-index:10; height:var(--header-h); flex-shrink:0;
  
}
#physlab-root .pl-logo {
  display:flex; align-items:center; gap:10px;
  padding:0 20px; height:100%; border-right:1px solid var(--border); flex-shrink:0;
}
#physlab-root .pl-logo-mark {
  width:28px; height:28px; border:2px solid var(--phosphor); border-radius:6px;
  display:flex; align-items:center; justify-content:center;
  font-size:12px; font-weight:600; color:var(--phosphor);
  background:var(--app-panel);
}
#physlab-root .pl-logo-text {
  font-size:15px; font-weight:700; letter-spacing:.12em;
  text-transform:uppercase; color:var(--text-bright);
}
#physlab-root .pl-lab-tabs { display:flex; height:100%; flex:1; overflow-x:auto; }
#physlab-root .pl-lab-tabs::-webkit-scrollbar { height:0; }
#physlab-root .pl-lab-tab {
  display:flex; align-items:center; gap:6px; padding:0 16px; height:100%;
  cursor:pointer; font-size:11px; font-weight:600; letter-spacing:.08em;
  text-transform:uppercase; color:var(--text3);
  border-right:1px solid var(--border2); border-bottom:2px solid transparent;
  white-space:nowrap; transition:color .15s,border-color .15s,background .15s;
  user-select:none; border:none; background:transparent;
}
#physlab-root .pl-lab-tab:hover { color:var(--text); background:var(--surface2); }
#physlab-root .pl-lab-tab.active {
  color:var(--phosphor); border-bottom:2px solid var(--phosphor);
  background:var(--app-accent-soft);
}
#physlab-root .pl-tab-dot { width:6px; height:6px; border-radius:50%; background:currentColor; opacity:.4; }
#physlab-root .pl-lab-tab.active .pl-tab-dot { opacity:1; }
#physlab-root .pl-tab-cat {
  font-size:10px; opacity:.6; margin-left:2px; font-weight:500;
}
#physlab-root .pl-header-actions {
  display:flex; align-items:center; gap:8px; padding:0 16px;
  height:100%; border-left:1px solid var(--border); flex-shrink:0;
}
#physlab-root .pl-hbtn {
  font-size:11px; font-weight:700; letter-spacing:.08em; text-transform:uppercase;
  padding:8px 16px; border-radius:8px; border:1px solid var(--border);
  background:var(--surface2); color:var(--text2); cursor:pointer; transition:all .14s;
  white-space:nowrap;
}
#physlab-root .pl-hbtn:hover { border-color:var(--text2); color:var(--text); }
#physlab-root .pl-hbtn.run { border-color:var(--phosphor); color:var(--phosphor); }
#physlab-root .pl-hbtn.run:hover, #physlab-root .pl-hbtn.run.active {
  background:var(--phosphor); color:var(--bg);
}
#physlab-root .pl-hbtn.stop { border-color:var(--red); color:var(--red); }
#physlab-root .pl-hbtn.stop:hover { background:var(--red); color:var(--app-on-accent); }

/* Body */
#physlab-root .pl-body { display:flex; flex:1; overflow:hidden; min-height:0; }

/* Sidebar */
#physlab-root .pl-sidebar {
  width:var(--sidebar-w); flex-shrink:0;
  display:flex; flex-direction:column;
  background:var(--app-panel); border-right:1px solid var(--border); overflow:hidden;
}
#physlab-root .pl-sb-section { padding:12px 14px 10px; border-bottom:1px solid var(--border2); }
#physlab-root .pl-sb-label {
  font-size:10px; font-weight:700; letter-spacing:.14em;
  text-transform:uppercase; color:var(--text3); margin-bottom:5px;
}
#physlab-root .pl-lab-name { font-size:18px; font-weight:700; color:var(--text-bright); margin-bottom:6px; line-height:1.35; }
#physlab-root .pl-lab-obj { font-size:13px; color:var(--text2); line-height:1.6; }
#physlab-root .pl-proc-scroll { flex:1; overflow-y:auto; padding:6px 0; }
#physlab-root .pl-step {
  display:flex; gap:11px; align-items:flex-start; padding:10px 14px;
  cursor:pointer; transition:background .12s; border-left:3px solid transparent;
}
#physlab-root .pl-step:hover { background:var(--surface2); }
#physlab-root .pl-step.active { background:color-mix(in srgb, var(--app-ok) 10%, transparent); border-left-color:var(--phosphor); }
#physlab-root .pl-step.done .pl-step-n {
  background:var(--phosphor2); color:var(--bg); border-color:var(--phosphor2);
}
#physlab-root .pl-step-n {
  width:24px; height:24px; flex-shrink:0; border-radius:50%;
  border:1px solid var(--border); display:flex; align-items:center;
  justify-content:center; font-size:10px; color:var(--text3); margin-top:1px;
}
#physlab-root .pl-step-title { font-size:13px; font-weight:700; color:var(--text); margin-bottom:2px; }
#physlab-root .pl-step-desc { font-size:12px; color:var(--text3); line-height:1.5; }

/* Guided question callout */
#physlab-root .pl-question {
  margin:8px 14px; padding:10px 12px;
  background:color-mix(in srgb, var(--app-chart-purple) 11%, transparent); border:1px solid color-mix(in srgb, var(--app-chart-purple) 30%, transparent);
  border-radius:10px; font-size:12px; color:var(--violet); line-height:1.6;
}
#physlab-root .pl-question::before { content:"? "; font-weight:700; }

#physlab-root .pl-sb-status {
  padding:9px 13px; border-top:1px solid var(--border2);
  font-size:10px; color:var(--text3);
}
#physlab-root .pl-status-row { display:flex; justify-content:space-between; margin-bottom:3px; }
#physlab-root .pl-status-val { color:var(--phosphor); font-weight:500; }

/* Main */
#physlab-root .pl-main { display:flex; flex-direction:column; flex:1; overflow:hidden; background:var(--app-bg); }

/* Panel tabs */
#physlab-root .pl-panel-tabs {
  display:flex; background:var(--surface);
  border-bottom:1px solid var(--border); padding:0 16px; flex-shrink:0;
}
#physlab-root .pl-ptab {
  font-size:12px; font-weight:700; letter-spacing:.08em; text-transform:uppercase;
  padding:14px 16px; cursor:pointer; color:var(--text3);
  border-bottom:2px solid transparent; transition:all .14s;
  user-select:none; border:none; background:transparent; border-bottom:2px solid transparent;
}
#physlab-root .pl-ptab:hover { color:var(--text); }
#physlab-root .pl-ptab.active { color:var(--amber); border-bottom:2px solid var(--amber); }

/* Panels */
#physlab-root .pl-panels { flex:1; overflow:hidden; position:relative; }
#physlab-root .pl-panel { position:absolute; inset:0; overflow-y:auto; display:none; }
#physlab-root .pl-panel.active { display:block; }

/* Theory */
#physlab-root .pl-theory-wrap { padding:32px 36px 44px; }
#physlab-root .pl-theory-block { max-width:960px; margin:0 auto; }
#physlab-root .pl-overview-grid {
  display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px;
  max-width:980px; margin:0 auto 20px;
}
#physlab-root .pl-overview-card {
  background:var(--surface2); border:1px solid var(--border); border-radius:10px;
  padding:14px 16px; box-shadow:0 8px 24px rgba(15,23,42,0.05);
}
#physlab-root .pl-overview-card.wide { grid-column:1 / -1; }
#physlab-root .pl-overview-head {
  font-size:10px; font-weight:700; letter-spacing:.14em; text-transform:uppercase;
  color:var(--phosphor); margin-bottom:8px; font-family:var(--mono);
}
#physlab-root .pl-overview-copy {
  font-size:13px; color:var(--text2); line-height:1.7;
}
#physlab-root .pl-chip-row { display:flex; flex-wrap:wrap; gap:8px; }
#physlab-root .pl-chip {
  padding:6px 10px; border-radius:999px; background:var(--app-accent-soft); border:1px solid color-mix(in srgb, var(--app-accent) 35%, transparent);
  font-size:12px; color:var(--app-accent);
}
#physlab-root .pl-chip b { color:var(--phosphor); }
#physlab-root .pl-theory-h1 {
  font-family:var(--serif); font-size:34px; font-weight:700;
  color:var(--text-bright); margin-bottom:8px; letter-spacing:-.02em;
}
#physlab-root .pl-theory-sub {
  font-size:11px; color:var(--text3); letter-spacing:.12em; text-transform:uppercase;
  margin-bottom:24px; padding-bottom:16px; border-bottom:1px solid var(--border);
}
#physlab-root .pl-theory-section { margin-bottom:28px; }
#physlab-root .pl-theory-h2 {
  font-size:13px; font-weight:700; letter-spacing:.1em; text-transform:uppercase;
  color:var(--amber); margin-bottom:12px;
}
#physlab-root .pl-theory-p {
  font-family:var(--sans); font-size:16px; color:var(--text2);
  line-height:1.85; margin-bottom:12px;
}
#physlab-root .pl-theory-p em { color:var(--text); font-style:italic; }
#physlab-root .pl-theory-p strong { color:var(--text-bright); font-weight:500; }

#physlab-root .pl-eq {
  background:var(--surface2); border:1px solid var(--border);
  border-left:3px solid var(--amber); border-radius:0 4px 4px 0;
  padding:12px 16px; margin:14px 0; box-shadow:0 8px 24px rgba(15,23,42,0.05);
}
#physlab-root .pl-eq-tag {
  font-size:9px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--text3); margin-bottom:7px;
}
#physlab-root .pl-eq-formula {
  font-size:28px; font-weight:700; color:var(--text-bright);
  letter-spacing:.04em; margin-bottom:8px;
}
#physlab-root .pl-eq-vars { display:flex; flex-wrap:wrap; gap:5px; margin-top:7px; }
#physlab-root .pl-eq-var {
  font-size:11px; padding:3px 8px; background:var(--surface3);
  border:1px solid var(--border); border-radius:3px; color:var(--text2);
}
#physlab-root .pl-eq-var b { color:var(--phosphor); }

#physlab-root .pl-live {
  background:var(--surface3); border:1px solid var(--border);
  border-radius:4px; padding:12px 14px; margin:12px 0;
  display:flex; flex-wrap:wrap; gap:14px; align-items:center; box-shadow:0 8px 24px rgba(15,23,42,0.04);
}
#physlab-root .pl-live-label {
  font-size:9px; letter-spacing:.1em; text-transform:uppercase;
  color:var(--text3); width:100%; margin-bottom:-6px;
}
#physlab-root .pl-live-ctl { display:flex; align-items:center; gap:7px; }
#physlab-root .pl-live-ctl span { font-size:11px; color:var(--text2); white-space:nowrap; }
#physlab-root .pl-live-ctl input[type=range] { width:80px; accent-color:var(--phosphor); cursor:pointer; }
#physlab-root .pl-live-ctl .pv { color:var(--phosphor); font-weight:500; min-width:50px; }
#physlab-root .pl-live-result {
  font-size:14px; font-weight:500; color:var(--amber);
  padding:5px 12px; background:var(--amber-d);
  border:1px solid color-mix(in srgb, var(--app-warn) 30%, transparent); border-radius:3px; white-space:nowrap;
}
#physlab-root .pl-live-worked {
  font-size:11px; color:var(--text2); padding:7px 10px;
  background:var(--surface2); border:1px solid var(--border);
  border-radius:3px; margin-top:6px; width:100%;
}
#physlab-root .pl-hl { color:var(--amber); }

#physlab-root .pl-insight {
  background:color-mix(in srgb, var(--app-ok) 10%, transparent); border:1px solid color-mix(in srgb, var(--app-ok) 30%, transparent);
  border-radius:4px; padding:11px 13px; margin:12px 0;
  font-family:var(--sans); font-size:13px; color:var(--text2); line-height:1.7;
}
#physlab-root .pl-insight-head {
  font-size:9px; font-weight:600; letter-spacing:.12em; text-transform:uppercase;
  color:var(--phosphor); margin-bottom:4px; font-family:var(--mono);
}
#physlab-root .pl-hypothesis {
  background:color-mix(in srgb, var(--app-chart-purple) 10%, transparent); border:1px solid color-mix(in srgb, var(--app-chart-purple) 30%, transparent);
  border-radius:4px; padding:11px 13px; margin:12px 0;
  font-family:var(--sans); font-size:13px; color:var(--violet); line-height:1.7;
}
#physlab-root .pl-hypothesis-head {
  font-size:9px; font-weight:600; letter-spacing:.12em; text-transform:uppercase;
  color:var(--violet); margin-bottom:4px; font-family:var(--mono);
}

/* Apparatus */
#physlab-root .pl-apparatus { display:flex; flex-direction:column; height:100%; }
#physlab-root .pl-canvas-wrap { flex:1; position:relative; overflow:hidden; min-height:0; }
#physlab-root .pl-canvas-wrap canvas { position:absolute; inset:0; display:block; }
#physlab-root .pl-controls {
  flex-shrink:0; display:flex; align-items:center; gap:0;
  background:var(--surface); border-top:1px solid var(--border);
  height:var(--controls-h); overflow-x:auto; padding:0 14px;
}
#physlab-root .pl-controls::-webkit-scrollbar { height:0; }
#physlab-root .pl-ctrl-group {
  display:flex; align-items:center; gap:7px; padding:0 14px;
  border-right:1px solid var(--border2); height:100%; flex-shrink:0;
}
#physlab-root .pl-ctrl-group:last-child { border-right:none; }
#physlab-root .pl-ctrl-label {
  font-size:10px; letter-spacing:.1em; text-transform:uppercase;
  color:var(--text3); white-space:nowrap;
}
#physlab-root .pl-ctrl-val {
  font-size:12px; font-weight:500; color:var(--phosphor);
  min-width:46px; text-align:right; white-space:nowrap;
}
#physlab-root .pl-ctrl-group input[type=range] {
  appearance:none; width:88px; height:3px;
  background:var(--border); border-radius:2px; outline:none; cursor:pointer;
}
#physlab-root .pl-ctrl-group input[type=range]::-webkit-slider-thumb {
  appearance:none; width:12px; height:12px;
  border-radius:50%; background:var(--phosphor); cursor:pointer;
}
#physlab-root .pl-rec-btn {
  font-size:10px; font-weight:600; letter-spacing:.1em; text-transform:uppercase;
  padding:6px 13px; border-radius:3px; border:1px solid var(--blue);
  background:var(--blue-d); color:var(--blue); cursor:pointer;
  transition:all .13s; white-space:nowrap; flex-shrink:0;
}
#physlab-root .pl-rec-btn:hover { background:var(--blue); color:var(--bg); }

/* Data */
#physlab-root .pl-data-wrap { padding:28px 32px; }
#physlab-root .pl-data-header {
  display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:14px;
}
#physlab-root .pl-panel-title { font-size:14px; font-weight:600; color:var(--text-bright); }
#physlab-root .pl-panel-sub {
  font-size:10px; color:var(--text3); letter-spacing:.08em;
  text-transform:uppercase; margin-top:2px;
}
#physlab-root .pl-data-actions { display:flex; gap:7px; }
#physlab-root .pl-dbtn {
  font-size:10px; font-weight:600; letter-spacing:.1em; text-transform:uppercase;
  padding:5px 11px; border-radius:3px; border:1px solid var(--border);
  background:transparent; color:var(--text2); cursor:pointer; transition:all .13s;
}
#physlab-root .pl-dbtn:hover { border-color:var(--text2); color:var(--text); }
#physlab-root .pl-dbtn.danger:hover { border-color:var(--red); color:var(--red); }
#physlab-root .pl-tbl-wrap { overflow-x:auto; margin-bottom:14px; }
#physlab-root .pl-tbl { width:100%; border-collapse:collapse; font-size:12px; }
#physlab-root .pl-tbl thead tr { background:var(--surface2); border-bottom:1px solid var(--border); }
#physlab-root .pl-tbl th {
  padding:7px 12px; text-align:left; font-size:10px; font-weight:600;
  letter-spacing:.1em; text-transform:uppercase; color:var(--text3); white-space:nowrap;
}
#physlab-root .pl-tbl td {
  padding:7px 12px; border-bottom:1px solid var(--border2); color:var(--text2);
}
#physlab-root .pl-tbl tr:hover td { background:var(--surface2); }
#physlab-root .pl-tbl td.cm { color:var(--blue); }
#physlab-root .pl-tbl td.cd { color:var(--amber); }
#physlab-root .pl-tbl td.ci { color:var(--text3); }
#physlab-root .pl-data-note {
  font-size:11px; color:var(--text3); padding:9px 12px;
  background:var(--surface2); border:1px solid var(--border2); border-radius:4px;
}

/* Analysis */
#physlab-root .pl-analysis-wrap { padding:28px 32px; }
#physlab-root .pl-analysis-layout {
  display:grid; grid-template-columns:1fr 300px; gap:18px; max-width:1060px;
}
#physlab-root .pl-plot-outer {
  background:var(--surface2); border:1px solid var(--border);
  border-radius:10px; overflow:hidden; aspect-ratio:4/3; position:relative;
}
#physlab-root .pl-plot-outer canvas { width:100%; height:100%; display:block; }
#physlab-root .pl-analysis-right { display:flex; flex-direction:column; gap:12px; }
#physlab-root .pl-result-card {
  background:var(--surface2); border:1px solid var(--border);
  border-radius:10px; padding:13px 15px; box-shadow:0 8px 24px rgba(15,23,42,0.05);
}
#physlab-root .pl-result-title {
  font-size:9px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--text3); margin-bottom:9px;
}
#physlab-root .pl-result-row {
  display:flex; justify-content:space-between; align-items:baseline;
  padding:4px 0; border-bottom:1px solid var(--border2); font-size:12px;
}
#physlab-root .pl-result-row:last-child { border-bottom:none; }
#physlab-root .pl-rk { color:var(--text2); }
#physlab-root .pl-rv { color:var(--phosphor); font-weight:500; }
#physlab-root .pl-rv.theory { color:var(--amber); }
#physlab-root .pl-rv.good { color:var(--phosphor); }
#physlab-root .pl-rv.warn { color:var(--red); }
#physlab-root .pl-analysis-insight {
  background:color-mix(in srgb, var(--app-ok) 10%, transparent); border:1px solid color-mix(in srgb, var(--app-ok) 25%, transparent);
  border-radius:4px; padding:11px 13px;
  font-family:var(--sans); font-size:12px; color:var(--text2); line-height:1.7;
}
#physlab-root .pl-analysis-insight strong { color:var(--phosphor); }
#physlab-root .pl-plot-btn {
  font-size:11px; font-weight:600; letter-spacing:.1em; text-transform:uppercase;
  padding:8px 16px; border-radius:3px; border:1px solid var(--phosphor);
  background:var(--phosphor-d); color:var(--phosphor); cursor:pointer;
  transition:all .13s; width:auto;
}
#physlab-root .pl-plot-btn:hover { background:var(--phosphor); color:var(--bg); }

/* Guide panel */
#physlab-root .pl-guide { max-width:700px; margin:0 auto; }
#physlab-root .pl-guide-title {
  font-family:var(--serif); font-size:20px; font-weight:600;
  color:var(--text-bright); margin-bottom:10px; letter-spacing:-.01em;
}
#physlab-root .pl-guide-intro {
  font-size:14px; color:var(--text2); line-height:1.7; margin-bottom:22px;
  padding-bottom:16px; border-bottom:1px solid var(--border);
}
#physlab-root .pl-guide-steps { margin-bottom:20px; }
#physlab-root .pl-gs {
  display:flex; gap:14px; align-items:flex-start;
  padding:10px 0; border-bottom:1px solid var(--border2);
}
#physlab-root .pl-gs:last-child { border-bottom:none; }
#physlab-root .pl-gsn {
  flex-shrink:0; width:24px; height:24px; border-radius:50%;
  background:var(--phosphor-d); border:1px solid var(--phosphor2);
  display:flex; align-items:center; justify-content:center;
  font-size:11px; font-weight:700; color:var(--phosphor); margin-top:1px;
}
#physlab-root .pl-gs div { font-size:13px; color:var(--text2); line-height:1.6; }
#physlab-root .pl-gs div strong { color:var(--text-bright); }
#physlab-root .pl-gs div em { color:var(--amber); font-style:normal; }
#physlab-root .pl-guide-callout {
  border-radius:4px; padding:11px 14px; margin:10px 0;
  font-size:12px; line-height:1.65; color:var(--text2);
}
#physlab-root .pl-guide-callout.tip {
  background:color-mix(in srgb, var(--app-ok) 10%, transparent); border:1px solid color-mix(in srgb, var(--app-ok) 30%, transparent);
}
#physlab-root .pl-guide-callout.warn {
  background:color-mix(in srgb, var(--app-warn) 10%, transparent); border:1px solid color-mix(in srgb, var(--app-warn) 35%, transparent);
  color:var(--amber);
}
#physlab-root .pl-gc-head {
  font-size:9px; font-weight:700; letter-spacing:.12em; text-transform:uppercase;
  margin-bottom:4px; font-family:var(--mono);
}
#physlab-root .pl-guide-callout.tip .pl-gc-head { color:var(--phosphor); }
#physlab-root .pl-guide-callout.warn .pl-gc-head { color:var(--amber); }
`;
