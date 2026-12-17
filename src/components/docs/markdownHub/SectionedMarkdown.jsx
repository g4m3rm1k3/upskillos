// A doc rendered in sections, with paging, read-aloud and per-section
// collapse. Also used by the concept window.

import { useState, useEffect, useCallback, useMemo, useRef, memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import { ChevronDown, ChevronRight, Pause, Play, Volume2 } from "lucide-react";
import { useSpeech, cleanForSpeech } from "../../../utils/useSpeech.js";
import { convertTexDelimiters, normalizeDisplayMath, splitIntoPages, splitMarkdownSections } from "./markdownText";
import { highlightSpokenWord } from "./speechHighlight.js";
import { ChunkLineOffsetCtx } from "./hubContext.js";
import { MD_COMPONENTS, BASIC_MD_COMPONENTS } from "./markdownComponents.jsx";

export const SectionedMarkdown = memo(function SectionedMarkdown({
  content,
  ui,
  accentColor,
  isDark,
  font,
  width,
  lineHeight,
  fontSize,
  textAlign,
  basicWebpage = false,
  // True when this render is nested inside another chrome-providing box
  // (currently: ConceptEmbed's own bordered/padded card). The card already
  // supplies border/shadow/background/padding, so re-adding this component's
  // own "page" box on top of it just compounds padding on every level of
  // nesting (a concept embedding another concept stacks both boxes' padding
  // each time). When embedded, skip the page chrome entirely and let the
  // parent's box be the only chrome — only typography (font/size/line-height/
  // alignment) still applies, so embedded content still matches the reader's
  // chosen settings.
  embedded = false,
}) {
  const { speak, stop, pause, resume, isPaused } = useSpeech();
  const [playingIdx, setPlayingIdx] = useState(null);
  const playingIdxRef = useRef(null);
  const sectionRefs = useRef(new Map());
  const readerSearchRef = useRef({});

  const [collapsedPages, setCollapsedPages] = useState({});

  const togglePage = useCallback((idx) => {
    setCollapsedPages((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }, []);

  const pages = useMemo(() => {
    if (basicWebpage) {
      return [{
        title: "",
        titleLine: 1,
        sections: splitMarkdownSections(content, 1),
      }];
    }
    return splitIntoPages(content).map(({ content: pageContent, startLine }) => {
      let title = "";
      let body = pageContent;
      let bodyStartLine = startLine;
      if (pageContent.startsWith("## ")) {
        const newlineIdx = pageContent.indexOf("\n");
        if (newlineIdx !== -1) {
          title = pageContent.slice(0, newlineIdx).trim();
          body = pageContent.slice(newlineIdx + 1);
        } else {
          title = pageContent.trim();
          body = "";
        }
        bodyStartLine = startLine + 1;
      }
      return {
        title,
        titleLine: startLine,
        sections: splitMarkdownSections(body, bodyStartLine),
      };
    });
  }, [content, basicWebpage]);

  useEffect(
    () => () => {
      stop();
      window.CSS?.highlights?.delete('markdown-reader-word');
    },
    [content, stop],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePlay = useCallback(
    async (idx, text) => {
      if (playingIdxRef.current === idx) {
        if (isPaused) resume();
        else pause();
        return;
      }
      stop();
      playingIdxRef.current = idx;
      readerSearchRef.current[idx] = 0;
      setPlayingIdx(idx);
      const spokenText = cleanForSpeech(text);
      await speak(spokenText, {
        onBoundary: (event) => highlightSpokenWord(sectionRefs.current.get(idx), spokenText, event.charIndex, readerSearchRef, idx),
      });
      if (playingIdxRef.current === idx) {
        playingIdxRef.current = null;
        setPlayingIdx(null);
        window.CSS?.highlights?.delete('markdown-reader-word');
      }
    },
    [speak, stop, pause, resume, isPaused],
  );

  return (
    <div className="space-y-6 sm:space-y-8 pb-24">
      {/* Dynamic style for the H1 in the intro page so we can use the accentColor */}
      <style>{`
        ::highlight(markdown-reader-word) {
          background: rgba(34, 211, 238, .38);
          color: inherit;
          border-radius: 3px;
        }
        ${!basicWebpage ? `
        .curled-shadow-wrapper {
          position: relative;
          z-index: 1;
        }
        .curled-shadow-wrapper::before, .curled-shadow-wrapper::after {
          content: "";
          position: absolute;
          z-index: -1;
          bottom: 15px;
          left: 10px;
          width: 50%;
          height: 20%;
          max-width: 300px;
          box-shadow: 0 15px 15px rgba(0,0,0,0.12);
          transform: rotate(-3deg);
          background: transparent;
        }
        .curled-shadow-wrapper::after {
          right: 10px;
          left: auto;
          transform: rotate(3deg);
        }
        .dark .curled-shadow-wrapper::before, .dark .curled-shadow-wrapper::after {
          box-shadow: 0 15px 15px rgba(0,0,0,0.4);
        }
        .md-body h1 {
          position: relative;
          z-index: 1;
          font-weight: 900;
          background: linear-gradient(90deg, ${accentColor}, ${accentColor}aa);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          font-size: 2.25rem;
          margin-top: -1rem;
          margin-bottom: 1.5rem;
          margin-left: -1rem;
          margin-right: -1rem;
          padding: 1.5rem 1rem;
        }
        @media (min-width: 640px) {
          .md-body h1 {
            font-size: 2.75rem;
            margin-top: -1.5rem;
            margin-left: -1.5rem;
            margin-right: -1.5rem;
            padding: 2rem 1.5rem;
          }
        }
        @media (min-width: 1024px) {
          .md-body h1 {
            font-size: 3rem;
            margin-top: -2.5rem;
            margin-left: -2.5rem;
            margin-right: -2.5rem;
            padding: 2.5rem 2.5rem;
          }
        }
        .md-body h1::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(90deg, ${accentColor}1A 0%, ${accentColor}05 60%, transparent 100%);
          border: none;
          box-shadow: 0 10px 40px -10px ${accentColor}60;
          border-radius: 8px 8px 0 0;
        }
        @media (min-width: 640px) {
          .md-body h1::before {
            border-radius: 12px 12px 0 0;
          }
        }

        .md-body h2, .md-body h3, .md-body h4 {
          position: relative;
          padding: 0.6rem 1rem;
          margin-top: 2rem;
          margin-bottom: 1rem;
          font-weight: 800;
          background: linear-gradient(90deg, ${accentColor}, ${accentColor}aa);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          z-index: 1;
        }
        .md-body h2::before, .md-body h3::before, .md-body h4::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(90deg, ${accentColor}15 0%, transparent 80%);
          border: 1px solid ${accentColor}33;
          border-left: 4px solid ${accentColor};
          box-shadow: 0 4px 15px -3px ${accentColor}30;
          border-radius: 6px;
        }
        .md-body h1 code, .md-body h2 code, .md-body h3 code, .md-body h4 code {
          -webkit-text-fill-color: initial;
        }
        ` : ''}
        
        .intro-page-content h1 {
          font-size: 2.5rem;
          line-height: 1.1;
          font-weight: 900;
          letter-spacing: -0.025em;
          margin-bottom: 1.5rem;
        }
        @media (min-width: 640px) {
          .intro-page-content h1 {
            font-size: 3.5rem;
          }
        }
        @media (min-width: 1024px) {
          .intro-page-content h1 {
            font-size: 4rem;
          }
        }
      `}</style>

      {pages.map(({ title, titleLine, sections }, pageIdx) => {
        const isIntro = pageIdx === 0;
        const isCollapsed = collapsedPages[pageIdx];
        // Embedded content keeps no width constraint of its own — it already
        // lives inside the parent card's content area, and re-centering it
        // to a narrower max-width here would shrink it again inside that
        // already-narrower box.
        const widthClass = embedded
          ? "w-full"
          : width === "narrow"
            ? "max-w-3xl mx-auto"
            : width === "normal"
              ? "max-w-5xl mx-auto"
              : "max-w-[1400px] mx-auto";
        // Embedded content skips the page card's own border/shadow/background/
        // padding entirely — the parent box (ConceptEmbed's card) already
        // provides all of that, so this is bare content, not a second card.
        const wrapperClasses = embedded
          ? "w-full"
          : basicWebpage
            ? `w-full ${widthClass} mt-6`
            : `relative w-full ${widthClass} curled-shadow-wrapper mt-4`;

        const pageClasses = embedded || basicWebpage
          ? "w-full"
          : `relative bg-white dark:bg-[#0c1520] rounded-lg sm:rounded-xl p-4 sm:p-6 lg:p-10 border ${ui?.border || "border-slate-200 dark:border-slate-800"} w-full h-full`;

        // We use a pseudo-random fold size and corner based on pageIdx
        const hasFold = !embedded && !basicWebpage && (pageIdx * 17) % 5 === 0; // ~20% chance
        const foldSize = hasFold ? 30 + ((pageIdx * 7) % 3) * 10 : 0; // 30, 40, or 50
        const isFoldRight = pageIdx % 2 === 0;
        
        const clipPathStyle = embedded || !hasFold ? {} : {
           clipPath: isFoldRight 
             ? `polygon(0 0, calc(100% - ${foldSize}px) 0, 100% ${foldSize}px, 100% 100%, 0 100%)`
             : `polygon(${foldSize}px 0, 100% 0, 100% 100%, 0 100%, 0 ${foldSize}px)`
        };

        const getFontFamily = (f) => {
          switch (f) {
            case "sans":
              return "system-ui, sans-serif";
            case "serif":
              return "ui-serif, Georgia, serif";
            case "mono":
              return "ui-monospace, monospace";
            case "arial":
              return "Arial, sans-serif";
            case "helvetica":
              return "Helvetica, Arial, sans-serif";
            case "georgia":
              return "Georgia, serif";
            case "times":
              return '"Times New Roman", Times, serif';
            case "verdana":
              return "Verdana, Geneva, sans-serif";
            case "trebuchet":
              return '"Trebuchet MS", sans-serif';
            case "courier":
              return '"Courier New", Courier, monospace';
            case "consolas":
              return 'Consolas, "JetBrains Mono", "Cascadia Code", monospace';
            default:
              return "system-ui, sans-serif";
          }
        };

        const getFontSize = (fs) => {
          switch (fs) {
            case "sm":
              return "0.875rem";
            case "base":
              return "1rem";
            case "lg":
              return "1.125rem";
            case "xl":
              return "1.25rem";
            default:
              return "1rem";
          }
        };

        return (
          <div key={pageIdx} className={wrapperClasses}>
            {!embedded && hasFold && (
              <div 
                className={`absolute top-0 pointer-events-none z-10 filter ${isFoldRight ? 'drop-shadow-[-2px_2px_3px_rgba(0,0,0,0.15)] dark:drop-shadow-[-2px_2px_3px_rgba(0,0,0,0.4)]' : 'drop-shadow-[2px_2px_3px_rgba(0,0,0,0.15)] dark:drop-shadow-[2px_2px_3px_rgba(0,0,0,0.4)]'}`}
                style={isFoldRight ? { right: 0 } : { left: 0 }}
              >
                <div 
                  className="bg-slate-100 dark:bg-slate-800"
                  style={{
                     width: foldSize,
                     height: foldSize,
                     clipPath: isFoldRight ? 'polygon(0 0, 0 100%, 100% 100%)' : 'polygon(100% 0, 0 100%, 100% 100%)',
                     borderBottomLeftRadius: isFoldRight ? '6px' : '0',
                     borderBottomRightRadius: !isFoldRight ? '6px' : '0'
                  }}
                />
              </div>
            )}
            <div className={pageClasses} style={clipPathStyle}>
              {title && (
                <div 
                  className="group flex items-center justify-between cursor-pointer"
                  onClick={() => togglePage(pageIdx)}
                >
                  <div className="md-body flex-1">
                    <ChunkLineOffsetCtx.Provider value={titleLine}>
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeRaw, rehypeKatex]}
                        components={basicWebpage ? BASIC_MD_COMPONENTS : MD_COMPONENTS}
                      >
                        {title}
                      </ReactMarkdown>
                    </ChunkLineOffsetCtx.Provider>
                  </div>
                  <button className="ml-4 flex-shrink-0 p-2 rounded-md text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:bg-slate-100 dark:group-hover:bg-slate-800 transition-all">
                    {isCollapsed ? <ChevronRight className="w-6 h-6" /> : <ChevronDown className="w-6 h-6" />}
                  </button>
                </div>
              )}
              {!isCollapsed && (
              <div
                className={`md-body ${isIntro ? "intro-page-content" : ""}`}
              style={{
                fontFamily: getFontFamily(font),
                lineHeight:
                  lineHeight === "compact"
                    ? "1.4"
                    : lineHeight === "relaxed"
                      ? "1.8"
                      : "1.6",
                fontSize: getFontSize(fontSize),
                textAlign: textAlign === "justify" ? "justify" : "left",
              }}
            >
              {sections.map((section, secIdx) => {
                const globalIdx = `${pageIdx}-${secIdx}`;
                if (section.type === "code") {
                  return (
                    <ReactMarkdown
                      key={globalIdx}
                      remarkPlugins={[remarkGfm, remarkMath]}
                      rehypePlugins={[rehypeRaw, rehypeKatex]}
                      components={basicWebpage ? BASIC_MD_COMPONENTS : MD_COMPONENTS}
                    >
                      {section.content}
                    </ReactMarkdown>
                  );
                }
                const isPlaying = playingIdx === globalIdx;
                return (
                  <div ref={node => { if (node) sectionRefs.current.set(globalIdx, node); else sectionRefs.current.delete(globalIdx); }} key={globalIdx} className={`relative group ${secIdx === 0 ? "" : "mt-4"}`}>
                    {!basicWebpage && (
                      <button
                        onClick={() => handlePlay(globalIdx, section.content)}
                        title={isPlaying ? (isPaused ? "Resume reading" : "Pause reading") : "Read aloud"}
                        className={`absolute -top-3 -right-3 z-10 flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border transition-all shadow-sm ${
                          isPlaying
                            ? "opacity-100 text-cyan-600 border-cyan-300 bg-cyan-50 dark:text-cyan-300 dark:border-cyan-700/60 dark:bg-cyan-900/20"
                            : `opacity-0 group-hover:opacity-100 text-slate-500 bg-white border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-700`
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            {isPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3 fill-current" />}
                            &nbsp;{isPaused ? "Resume" : "Pause"}
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-2.5 h-2.5" />
                            &nbsp;Read
                          </>
                        )}
                      </button>
                    )}
                    <ChunkLineOffsetCtx.Provider value={section.startLine}>
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeRaw, rehypeKatex]}
                        components={basicWebpage ? BASIC_MD_COMPONENTS : MD_COMPONENTS}
                      >
                        {normalizeDisplayMath(
                          convertTexDelimiters(section.content),
                        )}
                      </ReactMarkdown>
                    </ChunkLineOffsetCtx.Provider>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </div>
        );
      })}
    </div>
  );
});
