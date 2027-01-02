import { X } from "lucide-react";
import { compactDocumentLabel } from "../../session/documents.js";
import { useStudio } from "../../state/studioContext.js";

export default function DocumentTabs() {
  const {
    C, activeDocument, closeDocument, crowdedTabs, documents, renameActiveDocument, switchDocument,
  } = useStudio();

  return (
    <div className="flex min-w-0 items-end gap-1 overflow-x-auto pb-1">
      {documents.map((document) => {
        const active = document.id === activeDocument?.id;
        return (
          <div
            key={document.id}
            className="flex items-center"
          >
            <button
              type="button"
              onClick={() => switchDocument(document.id)}
              onMouseDown={(event) => {
                if (event.button === 1) {
                  event.preventDefault();
                  closeDocument(document.id);
                }
              }}
              onDoubleClick={() => {
                if (document.id === activeDocument?.id) renameActiveDocument();
              }}
              className="inline-flex items-center gap-2 rounded-t-lg border border-b-0 px-3 py-1.5 pr-2 text-xs font-semibold"
              style={{
                background: active ? C.surface : C.surface2,
                borderColor: C.border,
                color: active ? C.text : C.muted,
                transition: "background-color 140ms ease, color 140ms ease, border-color 140ms ease",
              }}
              title={document.name}
              onMouseEnter={(event) => {
                if (document.id !== activeDocument?.id) {
                  event.currentTarget.style.background = C.surface;
                  event.currentTarget.style.color = C.text;
                }
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.background =
                  document.id === activeDocument?.id ? C.surface : C.surface2;
                event.currentTarget.style.color =
                  document.id === activeDocument?.id ? C.text : C.muted;
              }}
            >
              <span className={crowdedTabs ? "max-w-[74px] truncate" : "max-w-[116px] truncate"} title={document.name}>
                {compactDocumentLabel(document.name, crowdedTabs)}
              </span>
              <span
                role="button"
                tabIndex={0}
                onClick={(event) => {
                  event.stopPropagation();
                  closeDocument(document.id);
                }}
                onMouseDown={(event) => {
                  event.stopPropagation();
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    event.stopPropagation();
                    closeDocument(document.id);
                  }
                }}
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-[11px]"
                style={{
                  color: C.muted,
                  transition: "background-color 140ms ease, color 140ms ease",
                }}
                title={`Close ${document.name}`}
                aria-label={`Close ${document.name}`}
                onMouseEnter={(event) => {
                  event.currentTarget.style.background = "rgba(220, 38, 38, 0.14)";
                  event.currentTarget.style.color = "#f87171";
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.background = "transparent";
                  event.currentTarget.style.color = C.muted;
                }}
              >
                <X className="h-3 w-3" />
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
