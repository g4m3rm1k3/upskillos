// @vitest-environment happy-dom
import React,{act} from 'react';import{createRoot}from'react-dom/client';import{it,expect,vi}from'vitest';
vi.mock('react-router-dom',()=>({useNavigate:()=>()=>{}}));
vi.mock('../../hooks/useThemeColors',()=>({useThemeColors:()=>({dark:true,canvasSurface:'#1e293b',bg:'#020617',surface:'#1e293b',surface2:'#0f172a',text:'#e2e8f0',border:'#475569',hint:'#94a3b8'})}));
vi.mock('../../context/ThemeContext.jsx',()=>({useGlobalTheme:()=>({themeStyles:{}})}));
vi.mock('./progress.js',()=>{const state={position:{trackKey:'cpp-foundations'},savePosition:vi.fn(),isDone:()=>false,markDone:vi.fn()};return{useProgress:()=>state};});
vi.mock('./useProjectFs.js',()=>{const readFile=async()=>'';const refresh=async()=>{};return{useProjectFs:key=>({available:true,root:key==='cpp-foundations'?null:'/memory',entries:[],readFile,refresh,pick:vi.fn(),writeFile:async()=>({ok:true})})};});
vi.mock('./EditorPane.jsx',()=>({default:()=> <div>Code editor</div>}));
vi.mock('./TerminalPanel.jsx',()=>({default:()=> <div>Terminal</div>}));
vi.mock('./CppProjectRuntime.jsx',()=>({default:()=>null}));
vi.mock('../../components/math/MarkdownProse.jsx',()=>({default:({text})=><p>{text}</p>}));
import ProjectStudio from './index.jsx';
import {TRACKS} from './trackLoader.js';
import {setEntryLink} from '../../utils/entryLinks.js';
it('shows grouped C++ chapters, keeps explorer available without a folder, and confines the bottom pane',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;localStorage.clear();window.openCalcDesktop={onScriptOutput:()=>()=>{}};
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 try{
  await act(async()=>root.render(<ProjectStudio/>));
  // Where you are is one button in the header; it opens the course picker.
  const where=()=>host.querySelector('.ps-head-where');const picker=()=>host.querySelector('dialog');
  const openPicker=async()=>{await act(async()=>where().click());return picker();};
  expect(where().textContent).toContain('C++');expect(where().textContent).toContain('Tools of the Trade');
  expect(host.querySelector('[data-pane="explorer"]').textContent).toContain('No folder selected for this chapter');
  await act(async()=>host.querySelector('[title="Hide the file explorer"]').click());
  expect(host.querySelector('[data-pane="explorer"]')).toBeNull();
  const memory=TRACKS['cpp-memory'][0];
  expect((await openPicker()).querySelector('[data-course="cpp-mastery"]').getAttribute('aria-current')).toBe('true');
  // Looking at another course changes nothing until one of its lessons is opened.
  await act(async()=>picker().querySelector('[data-course="swe"]').click());
  expect(picker().querySelector('main').textContent).toContain('Software Engineering for the Age of AI');
  expect(where().textContent).toContain('Tools of the Trade');
  await act(async()=>picker().querySelector('[data-course="cpp-mastery"]').click());
  await act(async()=>picker().querySelector(`[data-lesson="${memory.id}"]`).click());
  expect(picker()).toBeNull();expect(where().textContent).toContain('Memory, Lifetime and Ownership');
  await act(async()=>host.querySelector('[title="Show the file explorer"]').click());
  expect(host.querySelector('[data-pane="explorer"]')).not.toBeNull();
  const terminal=[...host.querySelectorAll('div')].find(el=>el.textContent==='Terminal'&&el.children.length===0);
  expect(terminal.parentElement.style.overflow).toBe('hidden');expect(terminal.parentElement.style.position).toBe('relative');
  expect(terminal.parentElement.style.background).toBe('#1e293b');
  await act(async()=>setEntryLink('project-studio','?track=circuit-clash'));
  const clash=where().textContent;expect(clash).toContain('Circuit Clash');
  expect(host.textContent).toContain('Launch Circuit Clash');
  await act(async()=>setEntryLink('project-studio','?track=missing-track'));
  expect(where().textContent).toBe(clash);
  // The terminal is a thin bar until it is opened, stays mounted, and folds away again.
  const tab=()=>[...host.querySelectorAll('[data-pane="bottom"] button')].find(b=>b.textContent==='Terminal');
  const pane=()=>host.querySelector('[data-pane="bottom"]').lastElementChild;
  expect(pane().style.display).toBe('none');expect(pane().textContent).toContain('Terminal');
  await act(async()=>tab().click());expect(pane().style.display).toBe('block');expect(tab().getAttribute('aria-expanded')).toBe('true');
  await act(async()=>tab().click());expect(pane().style.display).toBe('none');
  // The lesson can take the whole window; the editor stays mounted behind it.
  const layout=name=>[...host.querySelectorAll('[aria-label="Layout"] button')].find(b=>b.textContent.trim()===name);
  await act(async()=>layout('Lesson').click());
  expect(host.querySelector('[data-pane="editor"]').style.display).toBe('none');
  expect(host.querySelector('[data-pane="editor"]').textContent).toContain('Terminal');
  expect(host.querySelector('[data-pane="explorer"]')).toBeNull();
  await act(async()=>layout('Lesson + editor').click());
  expect(host.querySelector('[data-pane="editor"]').style.display).toBe('flex');
  expect(host.querySelector('[data-pane="explorer"]')).not.toBeNull();
  // Another lesson of the same chapter, and closing without choosing.
  const second=TRACKS['circuit-clash'][1];await openPicker();
  await act(async()=>picker().querySelector(`[data-lesson="${second.id}"]`).click());
  expect(where().textContent).toContain(second.title);
  await openPicker();await act(async()=>picker().querySelector('[aria-label="Close"]').click());
  expect(picker()).toBeNull();expect(where().textContent).toContain(second.title);
 }finally{await act(async()=>root.unmount());host.remove();delete window.openCalcDesktop;delete globalThis.IS_REACT_ACT_ENVIRONMENT;localStorage.clear();}
});
