// The Studio sidebar's pieces: the docs tree, personal doc rows and notes.

import { useState, useEffect } from "react";
import { X, ChevronDown, ChevronRight, File, Folder, FilePenLine, Check } from "lucide-react";
import { displayName, nodeContainsFile } from "./docTree";

export function TreeNode({
  node,
  activeFile,
  onSelect,
  depth = 0,
  overriddenPaths = new Set(),
  accentColor = "#0ea5e9",
  ui = {},
  docProgress = {},
}) {
  const [open, setOpen] = useState(
    () => node.open !== false || nodeContainsFile(node, activeFile),
  );
  const indent = depth * 14;

  useEffect(() => {
    if (nodeContainsFile(node, activeFile)) setOpen(true);
  }, [activeFile]); // eslint-disable-line react-hooks/exhaustive-deps

  if (node.type === "dir") {
    // FOLDER UI
    return (
      <div 
        className={`mb-2 relative transition-all duration-500 rounded-xl ${open ? 'py-1' : ''}`}
        style={open ? { backgroundColor: `${accentColor}0A` } : {}}
      >
        {/* Vertical tree line connecting folder to its children */}
        {open && node.children.length > 0 && (
          <div 
            className="absolute top-10 bottom-2 border-l border-black/5 dark:border-white/5"
            style={{ left: 18 + indent }}
          />
        )}
        <div
          onClick={() => setOpen((value) => !value)}
          className={`relative flex items-center gap-2 px-3 py-2 mx-2 mb-1 cursor-pointer transition-all duration-300 select-none group border rounded-lg ${ui.txt1} ${
            open 
              ? 'z-10' 
              : 'bg-black/[0.02] dark:bg-white/[0.02] border-black/5 dark:border-white/5 hover:border-black/10 dark:hover:border-white/10 shadow-sm hover:-translate-y-0.5'
          }`}
          style={{ 
            marginLeft: 8 + indent,
            ...(open ? {
              backgroundColor: `${accentColor}15`,
              borderColor: `${accentColor}80`,
              boxShadow: `3px 3px 0px ${accentColor}60, 0 0 15px ${accentColor}25`,
              transform: `translateY(-2px)`
            } : {})
          }}
        >
          {open ? (
            <ChevronDown className="w-4 h-4 opacity-70 transition-transform shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 opacity-70 group-hover:scale-110 transition-transform shrink-0" />
          )}
          <Folder 
            className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" 
            style={{ color: accentColor, fill: `${accentColor}40` }} 
          />
          <span
            className="text-[12px] font-bold tracking-wide truncate min-w-0 flex-1 drop-shadow-sm"
            style={{ color: accentColor }}
          >
            {displayName(node.name)}
          </span>
        </div>
        {open &&
          node.children.map((child, index) => (
            <TreeNode
              key={`${child.name}-${index}`}
              node={child}
              activeFile={activeFile}
              onSelect={onSelect}
              depth={depth + 1}
              overriddenPaths={overriddenPaths}
              accentColor={accentColor}
              ui={ui}
              docProgress={docProgress}
            />
          ))}
      </div>
    );
  }

  // FILE UI
  const isActive = activeFile === node.path;
  const isOverridden = overriddenPaths.has(node.path);
  const progress = docProgress[node.path] || 0;
  const isDone = progress === 100;
  
  return (
    <div
      onClick={() => onSelect(node.path)}
      className={`relative overflow-hidden flex items-center gap-2 px-3 py-2 mb-1 mx-2 cursor-pointer text-xs transition-all duration-300 rounded-md border ${
        isActive
          ? `${ui.txt1} font-medium z-10`
          : `${ui.txt2} border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] hover:border-black/10 dark:hover:border-white/10 hover:-translate-y-0.5`
      }`}
      style={{
        marginLeft: 28 + indent,
        ...(isActive
          ? {
              borderColor: `${accentColor}80`,
              backgroundColor: `${accentColor}1A`,
              color: accentColor,
              boxShadow: `3px 3px 0px ${accentColor}60, 0 0 10px ${accentColor}15`,
              transform: `translateY(-2px)`
            }
          : {
              boxShadow: `0 1px 2px rgba(0,0,0,0.05)`
            }),
      }}
    >
      {/* Progress background fill */}
      <div 
        id={`progress-${node.path.replace(/[^a-zA-Z0-9-]/g, '-')}`}
        className="absolute top-0 left-0 h-full transition-all duration-300 pointer-events-none" 
        style={{ 
          width: `${progress}%`,
          backgroundColor: isDone ? `${accentColor}25` : `${accentColor}10`,
          ...(isDone ? { backgroundImage: `linear-gradient(90deg, ${accentColor}10, ${accentColor}30)` } : {})
        }} 
      />
      
      <File
        className={`w-3.5 h-3.5 shrink-0 relative z-10 transition-transform ${isActive ? "opacity-100 scale-110" : "opacity-70 group-hover:opacity-100"}`}
        style={isActive ? { color: accentColor } : {}}
      />
      <span className="truncate min-w-0 flex-1 relative z-10">{displayName(node.name)}</span>
      
      {isDone && (
        <Check 
          className="w-3.5 h-3.5 shrink-0 relative z-10 opacity-75" 
          style={{ color: accentColor }} 
        />
      )}
      
      {isOverridden && (
        <span className="ml-auto text-[9px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400 relative z-10 shrink-0">
          Override
        </span>
      )}
    </div>
  );
}

export function DocListItem({
  itemId,
  label,
  subtitle,
  isActive,
  onSelect,
  onDelete,
  kind,
  accentColor = "#0ea5e9",
  ui = {},
  progress = 0,
}) {
  const isDone = progress === 100;
  
  return (
    <div className="flex items-center group mb-1 mx-2">
      <div
        onClick={onSelect}
        className={`relative overflow-hidden flex-1 flex items-center gap-2 px-3 py-2 cursor-pointer text-xs transition-all rounded-md border shadow-sm ${
          isActive
            ? `${ui.txt1} font-medium border-transparent ring-1`
            : `${ui.txt2} border-black/5 dark:border-white/5 bg-black/[0.01] dark:bg-white/[0.01] hover:border-black/10 dark:hover:border-white/10 hover:shadow-md`
        }`}
        style={
          isActive
            ? {
                borderColor: accentColor,
                backgroundColor: `${accentColor}1A`,
                color: accentColor,
                boxShadow: `0 0 10px ${accentColor}15`,
                ringColor: `${accentColor}50`
              }
            : undefined
        }
      >
        {/* Progress background fill */}
        <div 
          id={itemId ? `progress-${itemId.replace(/[^a-zA-Z0-9-]/g, '-')}` : undefined}
          className="absolute top-0 left-0 h-full transition-all duration-300 pointer-events-none" 
          style={{ 
            width: `${progress}%`,
            backgroundColor: isDone ? `${accentColor}25` : `${accentColor}10`,
            ...(isDone ? { backgroundImage: `linear-gradient(90deg, ${accentColor}10, ${accentColor}30)` } : {})
          }} 
        />
      
        <FilePenLine
          className={`w-4 h-4 shrink-0 relative z-10 transition-transform ${isActive ? "opacity-100 scale-110" : "opacity-70 group-hover:opacity-100"}`}
        />
        <div className="truncate min-w-0 flex-1 relative z-10">
          <div className="truncate drop-shadow-sm">{label || "Untitled"}</div>
          {subtitle && (
            <div className={`truncate text-[10px] ${ui.txt3}`}>{subtitle}</div>
          )}
        </div>
        
        {isDone && (
          <Check 
            className="w-3.5 h-3.5 shrink-0 relative z-10 opacity-75" 
            style={{ color: accentColor }} 
          />
        )}
        
        <span
          className={`text-[9px] uppercase tracking-widest relative z-10 shrink-0 px-1.5 py-0.5 rounded-full ${kind === "override" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-indigo-500/10 text-indigo-500 dark:text-indigo-300"}`}
        >
          {kind}
        </span>
      </div>
      <button
        onClick={(event) => {
          event.stopPropagation();
          onDelete();
        }}
        className={`p-1.5 shrink-0 ${ui.txt3} opacity-0 group-hover:opacity-100 transition-opacity ml-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500`}
        title={kind === "override" ? "Restore built-in doc" : "Delete document"}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function NoteEditorItem({
  note,
  isActive,
  onOpen,
  onUpdate,
  onDelete,
  onOpenSource,
  accentColor = "#0ea5e9",
  ui = {},
}) {
  return (
    <div 
      className={`mx-2 mb-2 rounded-lg border transition-all duration-300 overflow-hidden ${
        isActive 
          ? `shadow-sm ring-1 bg-white dark:bg-[#0c1520]` 
          : `border-transparent bg-black/[0.03] dark:bg-white/[0.03] hover:bg-black/[0.06] dark:hover:bg-white/[0.06]`
      }`}
      style={isActive ? { borderColor: accentColor, boxShadow: `0 4px 20px ${accentColor}15`, ringColor: `${accentColor}30` } : {}}
    >
      <div
        onClick={onOpen}
        className={`flex items-center gap-2 px-3 py-2 cursor-pointer text-xs transition-colors group ${isActive ? "bg-white/40 dark:bg-black/40" : `${ui.txt2} ${ui.hoverBg}`}`}
      >
        {isActive ? (
          <ChevronDown className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
        ) : (
          <ChevronRight className="w-4 h-4 shrink-0 opacity-70 group-hover:scale-110 transition-transform" />
        )}
        <div className="truncate flex-1">
          <div className={`truncate font-medium transition-colors ${isActive ? "" : ui.txt1}`} style={isActive ? { color: accentColor } : {}}>
            {note.title || "Untitled note"}
          </div>
          {!isActive && note.body && (
            <div className={`truncate text-[10px] mt-0.5 ${ui.txt2}`}>
              {note.body.replace(/\s+/g, " ").trim()}
            </div>
          )}
        </div>
        <button
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          className={`p-1.5 ${ui.txt2} opacity-0 group-hover:opacity-100 transition-all rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500`}
          title="Delete note"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {isActive && (
        <div className={`px-3 pb-3 pt-2 border-t border-black/5 dark:border-white/5`}>
          <style>{`
            .note-field-${note.id}:focus {
              box-shadow: 0 0 0 1px ${accentColor} !important;
              border-color: ${accentColor} !important;
            }
          `}</style>
          <input
            type="text"
            value={note.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            placeholder="Note title"
            className={`note-field-${note.id} w-full mb-2 px-2.5 py-1.5 rounded-md border border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 focus:bg-transparent text-[12px] font-medium outline-none focus:outline-none transition-all`}
          />
          {note.docPath && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onOpenSource(note.docPath);
              }}
              title="Open the lesson this note came from"
              className={`note-field-${note.id} w-full mb-2 flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-[11px] font-medium transition-all truncate outline-none focus:outline-none`}
              style={{ color: accentColor }}
            >
              <File className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{note.docTitle || "Open source lesson"}</span>
            </button>
          )}
          <label className={`block mb-1 text-[9px] font-bold uppercase tracking-widest ${ui.txt2}`}>
            Series
          </label>
          <input
            type="text"
            value={note.series}
            onChange={(e) => onUpdate({ series: e.target.value })}
            placeholder="Series"
            className={`note-field-${note.id} w-full mb-2 px-2.5 py-1.5 rounded-md border border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 focus:bg-transparent text-[11px] outline-none focus:outline-none transition-all ${ui.txt2}`}
          />
          <textarea
            value={note.body}
            onChange={(e) => onUpdate({ body: e.target.value })}
            placeholder="Paste or type your note here…"
            rows={6}
            className={`note-field-${note.id} w-full px-2.5 py-2 rounded-md border border-transparent bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 focus:bg-transparent text-[12px] leading-relaxed outline-none focus:outline-none resize-y transition-all ${ui.txt1}`}
          />
        </div>
      )}
    </div>
  );
}

export function NotesSeriesGroup({
  seriesName,
  notes,
  activeNoteId,
  onOpen,
  onUpdate,
  onDelete,
  onOpenSource,
  accentColor = "#0ea5e9",
  ui = {},
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-2">
      <div
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 px-3 py-2 mb-1 mx-1 rounded-lg cursor-pointer select-none transition-colors hover:bg-black/5 dark:hover:bg-white/5 border border-transparent`}
      >
        {open ? (
          <ChevronDown className="w-4 h-4 opacity-70 transition-transform" />
        ) : (
          <ChevronRight className="w-4 h-4 opacity-70 transition-transform group-hover:scale-110" />
        )}
        <span
          className="text-[12px] font-bold tracking-wide drop-shadow-sm flex-1 truncate"
          style={{ color: accentColor }}
        >
          {seriesName}
        </span>
        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${ui.bg2} ${ui.txt2}`}>
          {notes.length}
        </span>
      </div>
      {open &&
        notes.map((note) => (
          <NoteEditorItem
            key={note.id}
            note={note}
            isActive={note.id === activeNoteId}
            onOpen={() => onOpen(note.id)}
            onUpdate={(patch) => onUpdate(note.id, patch)}
            onDelete={() => onDelete(note.id)}
            onOpenSource={onOpenSource}
            accentColor={accentColor}
            ui={ui}
          />
        ))}
    </div>
  );
}
