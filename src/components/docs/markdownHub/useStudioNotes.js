// The Studio's notes: kept in localStorage, grouped by series, searchable.
import { useState, useCallback, useMemo } from "react";
import { seriesFromPath, displayName } from "./docTree";
import { loadNotes, saveNotes } from "./hubStorage.js";

export function useStudioNotes({ activeFile, setSidebarTab }) {
  const [notes, setNotes] = useState(loadNotes);
  const [noteSearch, setNoteSearch] = useState("");
  const [activeNoteId, setActiveNoteId] = useState(null);
  const createNote = useCallback(() => {
    const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    const newNote = {
      id,
      title: "Untitled note",
      series: seriesFromPath(activeFile),
      docPath: activeFile,
      docTitle: activeFile ? displayName(activeFile.split("/").pop()) : "",
      body: "",
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => {
      const updated = [newNote, ...prev];
      saveNotes(updated);
      return updated;
    });
    setActiveNoteId(id);
    setSidebarTab("notes");
  }, [activeFile]);
  const updateNote = useCallback((id, patch) => {
    setNotes((prev) => {
      const updated = prev.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n,
      );
      saveNotes(updated);
      return updated;
    });
  }, []);
  const deleteNote = useCallback((id) => {
    setNotes((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      saveNotes(updated);
      return updated;
    });
    setActiveNoteId((prev) => (prev === id ? null : prev));
  }, []);
  const filteredNotesBySeries = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    const matches = q
      ? notes.filter((n) =>
          [n.title, n.series, n.body]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : notes;
    const groups = new Map();
    for (const note of matches) {
      const key = note.series || "General";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(note);
    }
    for (const list of groups.values()) {
      list.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [notes, noteSearch]);

  // Flat list of all doc paths for search — derived once from the glob keys

  return {
    notes, noteSearch, setNoteSearch, activeNoteId, setActiveNoteId, createNote,
    updateNote, deleteNote, filteredNotesBySeries,
  };
}
