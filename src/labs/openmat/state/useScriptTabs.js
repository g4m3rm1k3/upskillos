import { useCallback, useEffect, useMemo } from "react";
import { useLocalStorage } from "../../../hooks/useLocalStorage.js";
import { DEFAULT_CODE } from "../data/examples.js";
import { createOpenMatDocument, getInitialActiveDocumentId, getInitialOpenMatDocuments } from "../session/documents.js";

// The open scripts, and the one being edited.
export function useScriptTabs() {
  const [documents, setDocuments] = useLocalStorage("openmat-documents", getInitialOpenMatDocuments());

  const [activeDocumentId, setActiveDocumentId] = useLocalStorage(
    "openmat-active-document-id",
    getInitialActiveDocumentId(getInitialOpenMatDocuments()),
  );

  const activeDocument = useMemo(
    () => documents.find((doc) => doc.id === activeDocumentId) || documents[0] || null,
    [activeDocumentId, documents],
  );

  const code = activeDocument?.code ?? "";

  useEffect(() => {
    if (!documents.length) {
      const fallback = createOpenMatDocument("untitled.m", DEFAULT_CODE);
      setDocuments([fallback]);
      setActiveDocumentId(fallback.id);
      return;
    }
    if (!documents.some((doc) => doc.id === activeDocumentId)) {
      setActiveDocumentId(documents[0].id);
    }
  }, [activeDocumentId, documents, setActiveDocumentId, setDocuments]);

  const setCode = useCallback((value) => {
    if (!activeDocument) return;
    setDocuments((current) =>
      current.map((doc) => {
        if (doc.id !== activeDocument.id) return doc;
        const nextCode = value instanceof Function ? value(doc.code) : value;
        return { ...doc, code: String(nextCode ?? "") };
      }),
    );
  }, [activeDocument, setDocuments]);

  const crowdedTabs = documents.length >= 6;

  return {
    documents, setDocuments, activeDocumentId, setActiveDocumentId, activeDocument, code, setCode,
    crowdedTabs,
  };
}
