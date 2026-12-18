// The simulator page's CSS.
import { C } from "./palette.js";

// ─── CSS ─────────────────────────────────────────────────────────────────────
export const getCSS = () => `
@keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}
/* Class names here are short (.btn, .tab), and inputs are styled by tag: @scope keeps both off the rest of the app. */
@scope (.sim) {
.sim *{box-sizing:border-box;margin:0;padding:0}
.sim{font-family:'Inter',sans-serif;font-size:12px;background:${C.bg};color:${C.txt};display:grid;grid-template-rows:42px 1fr;height:100%;width:100%;overflow:hidden}
.topbar{background:${C.grad};border-bottom:1px solid ${C.gradBorder};color:${C.brandTxt};display:flex;align-items:center;padding:0;z-index:20;overflow:hidden}
.brand{color:inherit;font-weight:700;font-size:13px;padding:0 14px;border-right:1px solid ${C.gradBorder};height:100%;display:flex;align-items:center;gap:8px;white-space:nowrap;letter-spacing:.5px}
.tseg{display:flex;align-items:center;gap:5px;padding:0 10px;border-right:1px solid ${C.gradBorder};height:100%;white-space:nowrap}
.tlbl{font-size:9px;color:${C.txt3};letter-spacing:1px;text-transform:uppercase}
.tval{font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:600}
.bdg{border-radius:3px;padding:2px 7px;font-size:9px;font-weight:700;border:1px solid}
.bdg-bl{background:${C.blueBg};color:${C.blue2};border-color:${C.blue}30}
.bdg-gr{background:${C.greenBg};color:${C.green2};border-color:${C.green}30}
.bdg-am{background:${C.amberBg};color:${C.amber2};border-color:${C.amber}30}
.bdg-rd{background:${C.redBg};color:${C.red2};border-color:${C.red}30}
.bdg-mt{background:${C.p2};color:${C.txt3};border-color:${C.bd}}
.run-dot{width:9px;height:9px;border-radius:50%;background:${C.txt3};flex-shrink:0;transition:.3s}
.run-dot.run{background:${C.green};box-shadow:0 0 0 3px ${C.green}25;animation:blink .9s infinite}
.run-dot.done{background:${C.amber}}
.run-dot.err{background:${C.red}}
.main{display:grid;grid-template-columns:260px minmax(320px,1fr) 6px 420px;overflow:auto hidden;height:100%}
.panel{background:${C.p1};border-right:1px solid ${C.bd};display:flex;flex-direction:column;overflow:hidden}
.panel-r{border-right:none;border-left:1px solid ${C.bd}}
.splitter{background:${C.bg};border-left:1px solid ${C.bd};border-right:1px solid ${C.bd};cursor:col-resize}
.splitter:hover{background:${C.p3}}
.tabrow{display:flex;background:${C.bg};border-bottom:1px solid ${C.bd};flex-shrink:0}
.tab{flex:1;padding:6px 2px;text-align:center;font-size:9px;font-weight:700;letter-spacing:.5px;color:${C.txt3};cursor:pointer;border-bottom:2px solid transparent;text-transform:uppercase}
.tab.on{color:${C.blue};border-bottom-color:${C.blue};background:${C.blueBg}}
.pscroll{flex:1;overflow-y:auto;overflow-x:hidden;padding:10px}
.pscroll::-webkit-scrollbar{width:4px}
.pscroll::-webkit-scrollbar-thumb{background:${C.bd2};border-radius:2px}
.sec{font-size:9px;font-weight:700;letter-spacing:2px;color:${C.txt3};text-transform:uppercase;margin:10px 0 6px;padding-bottom:4px;border-bottom:1px solid ${C.bd}}
.sec:first-child{margin-top:0}
.div{height:1px;background:${C.bd};margin:9px 0}
.dro{display:flex;align-items:center;background:${C.bg};border:1px solid ${C.bd};border-radius:4px;padding:5px 8px;margin-bottom:3px;gap:8px}
.dro-ax{font-family:monospace;font-size:12px;font-weight:700;width:14px;flex-shrink:0}
.dro-num{font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:700;flex:1;text-align:right;letter-spacing:-.5px}
.dro-unit{font-size:9px;color:${C.txt3};min-width:20px}
.mini{display:flex;justify-content:space-between;align-items:center;padding:3px 7px;background:${C.bg};border:1px solid ${C.bd};border-radius:3px;margin-bottom:2px}
.mini-l{font-size:9px;color:${C.txt3};font-family:monospace}
.mini-v{font-family:'JetBrains Mono',monospace;font-size:10px;color:${C.txt2}}
.sgrid{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:6px}
.sbox{background:${C.bg};border:1px solid ${C.bd};border-radius:4px;padding:5px 7px}
.sbox-l{font-size:8px;color:${C.txt3};font-weight:700;letter-spacing:1px;text-transform:uppercase}
.sbox-v{font-size:13px;font-weight:700;margin-top:2px;font-family:monospace}
input,select,textarea{background:${C.p2};border:1px solid ${C.bd};color:${C.txt};border-radius:3px;padding:4px 7px;font-family:inherit;font-size:11px;width:100%;outline:none;transition:.15s}
input:focus,select:focus,textarea:focus{border-color:${C.blue};background:${C.p3}}
select option{background:${C.p2}}
.lbl{font-size:9px;font-weight:600;color:${C.txt3};text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px}
.field{margin-bottom:5px}
.frow{display:flex;gap:5px}
.frow>.field{flex:1;min-width:0}
.btn{background:${C.p3};border:1px solid ${C.bd2};color:${C.txt};border-radius:3px;padding:5px 10px;font-family:inherit;font-size:11px;font-weight:500;cursor:pointer;white-space:nowrap}
.btn:hover{border-color:${C.blue};color:${C.blue2}}
.btn-bl{background:${C.blueBg};color:${C.blue2};border-color:${C.blue}30}
.btn-gr{background:${C.greenBg};color:${C.green2};border-color:${C.green}30}
.btn-am{background:${C.amberBg};color:${C.amber2};border-color:${C.amber}30}
.btn-rd{background:${C.redBg};color:${C.red2};border-color:${C.red}30}
.btn.full{width:100%;text-align:center}
.btn.lg{padding:7px 14px;font-size:12px;font-weight:600}
.btnrow{display:flex;gap:4px}
.mccard{background:${C.bg};border:1px solid ${C.bd};border-radius:4px;padding:7px 5px;cursor:pointer;text-align:center;transition:.15s}
.mccard:hover{border-color:${C.bd2}}
.mccard.on{border-color:${C.blue};background:${C.blueBg}}
.mccard-n{font-size:9px;font-weight:700;margin-top:3px}
.mccard-s{font-size:8px;color:${C.txt3};margin-top:1px}
.tcard{background:${C.bg};border:1px solid ${C.bd};border-radius:4px;padding:7px 9px;margin-bottom:4px;cursor:pointer;transition:.15s}
.tcard:hover{border-color:${C.bd2}}
.tcard.on{border-color:${C.amber};background:${C.amberBg}}
.tcard-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:2px}
.tcard-name{font-size:10px;font-weight:600}
.tcard-meta{font-size:9px;color:${C.txt3};font-family:monospace;line-height:1.6}
.wcs-item{display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:${C.bg};border:1px solid ${C.bd};border-radius:3px;margin-bottom:3px;cursor:pointer}
.wcs-item.on{border-color:${C.blue};background:${C.blueBg}}
.mvar{display:flex;justify-content:space-between;padding:3px 6px;border-bottom:1px solid ${C.bd}}
.mvar-k{font-size:9px;color:${C.teal};font-family:monospace}
.mvar-v{font-size:9px;color:${C.purple};font-family:monospace}
.alarm-i{background:${C.redBg};border:1px solid ${C.red}25;border-radius:3px;padding:4px 7px;color:${C.red2};font-size:9px;margin-bottom:3px}
#vpWrap{position:relative;background:${C.vpBg};overflow:hidden;flex:1}
#vpCvs{display:block}
.vp-hud{position:absolute;top:10px;left:10px;background:${C.p1}E6;border:1px solid ${C.bd};border-radius:4px;padding:7px 11px;font-size:10px;line-height:1.9;pointer-events:none;z-index:5;color:${C.txt}}
.vp-hud span{font-family:'JetBrains Mono',monospace;font-weight:600}
.coord-input-bar{position:absolute;bottom:0;left:0;right:0;background:${C.p1}FA;border-top:1px solid ${C.blue};padding:6px 10px;display:flex;gap:6px;align-items:center;z-index:10}
.snap-indicator{position:absolute;pointer-events:none;z-index:8}
.vp-legend{position:absolute;bottom:10px;left:10px;display:flex;gap:5px;pointer-events:none;z-index:5}
.leg{font-size:9px;padding:2px 7px;border-radius:2px;border:1px solid}
.vp-toolbar{position:absolute;top:10px;right:10px;display:flex;gap:4px;z-index:5}
.vp-btn{background:${C.p1}E6;border:1px solid ${C.bd};color:${C.txt3};border-radius:3px;padding:4px 9px;font-size:9px;font-weight:600;cursor:pointer;font-family:inherit}
.vp-btn:hover{border-color:${C.blue};color:${C.blue}}
.vp-btn.on{border-color:${C.green};color:${C.green};background:${C.greenBg}}
.ctrlbar{background:${C.p1};border-bottom:1px solid ${C.bd};padding:5px 10px;display:flex;align-items:center;gap:5px;flex-shrink:0;overflow-x:auto}
.ctrl-div{width:1px;height:22px;background:${C.bd};margin:0 2px;flex-shrink:0}
.trace-area{display:flex;flex-direction:column;flex:1;min-height:220px}
.trace-hdr{font-size:9px;font-weight:700;letter-spacing:1px;color:${C.txt3};padding:4px 10px;border-bottom:1px solid ${C.bd};flex-shrink:0;display:flex;gap:8px;align-items:center;text-transform:uppercase}
.trace-lines{flex:1;overflow-y:auto;padding:2px 8px}
.trace-lines::-webkit-scrollbar{width:3px}
.trace-lines::-webkit-scrollbar-thumb{background:${C.bd2}}
.tline{padding:1px 4px;display:flex;gap:8px;font-size:9px;font-family:monospace;line-height:1.6;border-radius:2px;cursor:pointer}
.tline:hover{background:${C.p3}}
.tline.cur{background:${C.greenBg};color:${C.green2}}
.tline.cmt{color:${C.txt3};font-style:italic}
.tline.rpl{border-left:2px solid ${C.rapid}}
.tline.fpl{border-left:2px solid ${C.feed}}
.tline.apl{border-left:2px solid ${C.arc}}
.tline-n{color:${C.bd2};min-width:30px;text-align:right;user-select:none;flex-shrink:0}
.tline-nn{color:${C.blue2};min-width:30px;text-align:right;flex-shrink:0;font-weight:700}
#ceditor{flex:1;resize:none;background:${C.codeBg};color:${C.green};font-family:'JetBrains Mono',monospace;font-size:11px;border:none;outline:none;line-height:1.7;padding:8px;width:100%}
.progbar{height:2px;background:${C.bd};border-radius:1px;overflow:hidden}
.progfill{height:100%;background:${C.blue};border-radius:1px;transition:.3s}
.draw-tb{display:flex;gap:3px;padding:5px 8px;border-bottom:1px solid ${C.bd};background:${C.bg};flex-shrink:0;flex-wrap:wrap;align-items:center}
.dbtn{background:${C.p3};border:1px solid ${C.bd};color:${C.txt3};border-radius:3px;padding:3px 7px;font-size:9px;font-weight:700;cursor:pointer}
.dbtn.on{border-color:${C.blue};color:${C.blue};background:${C.blueBg}}
.geom-item{display:flex;justify-content:space-between;align-items:center;padding:4px 8px;background:${C.bg};border:1px solid ${C.bd};border-radius:3px;margin-bottom:3px;cursor:pointer;font-size:9px}
.geom-item.on{border-color:${C.blue};background:${C.blueBg}}
.stock-cvs{width:100%;height:76px;background:${C.bg};border:1px solid ${C.bd};border-radius:4px;display:block;margin-bottom:6px}
.tool-cvs{width:100%;height:110px;background:${C.bg};border:1px solid ${C.bd};border-radius:4px;display:block;margin-bottom:6px}
.filedrop{border:1px dashed ${C.bd2};border-radius:4px;padding:12px;text-align:center;color:${C.txt3};font-size:9px;cursor:pointer}
.filedrop:hover{border-color:${C.blue};color:${C.blue2}}
input[type=range]{-webkit-appearance:none;height:3px;background:${C.bd};border-radius:2px;padding:0;border:none}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:${C.blue};cursor:pointer}
.mcfg-row{display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid ${C.bd}}
.mcfg-lbl{font-size:10px;color:${C.txt2}}
.toggle{display:flex;align-items:center;gap:6px}
.toggle input[type=checkbox]{width:auto;accent-color:${C.blue}}
}
`;

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
