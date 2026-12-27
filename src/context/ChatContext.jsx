import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { ChatContext } from "./chatContext.js";
import { useLocation } from "react-router-dom";
import { LESSON_MAP } from "../courses/index.js";
import { getGpuScore } from "../utils/gpuScore.js";
import { ANNOUNCE_EVERY_MS, heardFrom, lovelaceHost, mentions, openLessons, shortKey, stillHere } from "./chatPresence.ts";

// Everything in the chat goes through relay servers (nostrChat.js): messages, who is here, and
// questions for Lovelace. Browsers never connect to each other, so nobody sees another person's
// IP address. Nothing here comes from the signed-in account: the name is random or typed in.
//
// ChatProvider wraps the whole app, so the relay library is loaded when the browser is idle
// instead of being in the bundle every page waits for.
function scheduleIdle(fn) {
  if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fn, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(fn, 200);
  return () => clearTimeout(id);
}

let nostrChatModulePromise = null;
function loadNostrChat() {
  if (!nostrChatModulePromise) nostrChatModulePromise = import("./nostrChat.js");
  return nostrChatModulePromise;
}

const ROOM = "global";
const MAX_MESSAGES = 200;
const HISTORY_HOURS = 24;

const ADJ = [
  "Curious", "Infinite", "Prime", "Acute", "Tangent",
  "Integral", "Limit", "Vector", "Complex", "Rational",
];
const NAMES = [
  "Euler", "Newton", "Gauss", "Cantor", "Riemann",
  "Leibniz", "Fermat", "Hilbert", "Cauchy", "Fourier",
];

// The random name is kept, so that people can still @mention you after a reload.
function loadUsername() {
  const saved = localStorage.getItem("oc-chat-username");
  if (saved) return saved;
  const name = ADJ[Math.floor(Math.random() * ADJ.length)] +
               NAMES[Math.floor(Math.random() * NAMES.length)];
  localStorage.setItem("oc-chat-username", name);
  return name;
}

const BAD_PATTERNS = [/f+u+c+k+/gi, /s+h+i+t+/gi, /a+s+s+h+o+l+e/gi, /b+i+t+c+h/gi];
function filterText(text) {
  let t = text;
  BAD_PATTERNS.forEach(p => { t = t.replace(p, "***"); });
  return t;
}

// Finds nothing today: LESSON_MAP is keyed by the lesson's slug alone, not "chapter/slug". Repairing it
// would start telling everyone in the chat which lesson you have open, so SECURITY.md must change with it.
function lessonInfoFromPath(pathname) {
  const m = pathname.match(/^\/chapter\/([^/]+)(?:\/([^/]+))?/);
  if (!m || !m[2]) return null;
  const lesson = LESSON_MAP[`${m[1]}/${m[2]}`];
  if (!lesson) return null;
  return { id: lesson.id, title: lesson.title || lesson.id };
}

function mergeMessages(existing, incoming) {
  const seen = new Set(existing.map(m => m.id));
  const merged = [...existing];
  for (const msg of incoming) {
    if (!seen.has(msg.id)) { merged.push(msg); seen.add(msg.id); }
  }
  return merged.sort((a, b) => a.timestamp - b.timestamp).slice(-MAX_MESSAGES);
}

export function ChatProvider({ children }) {
  const location = useLocation();

  const [username, setUsernameState] = useState(loadUsername);
  const [blockedUsers, setBlockedUsers] = useState(() => {
    try { return JSON.parse(localStorage.getItem("oc-blocked-peers") || "[]"); }
    catch { return []; }
  });
  const blockedPeers = useMemo(
    () => new Set(blockedUsers.map(u => u.peerId)),
    [blockedUsers],
  );

  const [globalMessages, setGlobalMessages] = useState([]);
  // Everyone else in the chat, by public key (see chatPresence.ts).
  const [people, setPeople] = useState(() => new Map());
  const [myKey, setMyKey] = useState("");
  const [myGpuScore, setMyGpuScore] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [globalHistoryLoaded, setGlobalHistoryLoaded] = useState(false);
  const [roomKey, setRoomKey] = useState(0);
  // Flips true once the dynamically-imported nostrChat module has resolved
  // and the keypair/pool are set up — gates the relay-subscription effect.
  const [nostrLoaded, setNostrLoaded] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const usernameRef = useRef(username);
  usernameRef.current = username;
  const blockedPeersRef = useRef(blockedPeers);
  blockedPeersRef.current = blockedPeers;
  const nostrPool = useRef(null);
  const keypair = useRef(null);

  const [pendingLovelaceQueries, setPendingLovelaceQueries] = useState([]);

  const currentLesson = useMemo(() => lessonInfoFromPath(location.pathname), [location.pathname]);
  const peers = useMemo(() => [...people.values()], [people]);
  const activeLessons = useMemo(() => openLessons(people, currentLesson), [people, currentLesson]);
  const hostKey = lovelaceHost(people, myKey, myGpuScore ?? 0);
  const isLovelaceHost = hostKey === myKey;

  // What I tell the others about myself. In a ref, so the timers below always send the current one.
  const aboutMeRef = useRef({});
  aboutMeRef.current = {
    username,
    lessonId: currentLesson?.id ?? null,
    title: currentLesson?.title ?? null,
    score: myGpuScore ?? 0,
  };

  const markAllRead = useCallback(() => setUnreadCount(0), []);

  const setUsername = useCallback(name => {
    const clean = name.trim().slice(0, 20);
    if (!clean) return;
    localStorage.setItem("oc-chat-username", clean);
    setUsernameState(clean);
  }, []);

  const blockPeer = useCallback((peerId, uname) => {
    setBlockedUsers(prev => {
      if (prev.some(u => u.peerId === peerId)) return prev;
      const next = [...prev, { peerId, username: uname || peerId.slice(0, 8) }];
      localStorage.setItem("oc-blocked-peers", JSON.stringify(next));
      return next;
    });
  }, []);

  const unblockPeer = useCallback(peerId => {
    setBlockedUsers(prev => {
      const next = prev.filter(u => u.peerId !== peerId);
      localStorage.setItem("oc-blocked-peers", JSON.stringify(next));
      return next;
    });
  }, []);

  // Init Nostr keypair + pool once — nostrChat.js is dynamic-imported (see
  // loadNostrChat above), scheduled for idle time so the fetch+parse doesn't
  // compete with the user's first interactions right after page load.
  useEffect(() => {
    let cancelled = false;
    const cancelIdle = scheduleIdle(() => {
      loadNostrChat().then(mod => {
        if (cancelled) return;
        keypair.current = mod.getOrCreateKeypair();
        nostrPool.current = mod.createPool();
        setMyKey(keypair.current.pk);
        setNostrLoaded(true);
      });
    });
    return () => {
      cancelled = true;
      cancelIdle();
      try { nostrPool.current?.destroy?.(); } catch {}
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getGpuScore().then(score => { if (!cancelled) setMyGpuScore(score); });
    return () => { cancelled = true; };
  }, []);

  // Track chat-panel open/closed state, via the same window event Taskbar.jsx
  // dispatches and AppShell.jsx already listens to for the panel's own
  // visibility.
  useEffect(() => {
    const handler = () => setChatOpen(o => !o);
    window.addEventListener("oc-toggle-chat", handler);
    return () => window.removeEventListener("oc-toggle-chat", handler);
  }, []);

  // Messages: the last day's, then new ones as they arrive.
  // Re-runs when roomKey increments (manual reconnect).
  useEffect(() => {
    if (!nostrLoaded || !nostrPool.current) return;

    let cancelled = false;
    const nostrLiveSub = { current: null };
    const liveFrom = Math.floor(Date.now() / 1000);

    loadNostrChat().then(({ subscribeHistory, subscribeLive }) => {
      if (cancelled) return;
      subscribeHistory(
        nostrPool.current, ROOM, HISTORY_HOURS,
        msg => {
          const isOwn = msg.pubkey === keypair.current.pk && !msg.isLovelace;
          setGlobalMessages(prev => mergeMessages(prev, [{ ...msg, isOwn, text: filterText(msg.text) }]));
        },
        () => {
          if (cancelled) return;
          setGlobalHistoryLoaded(true);
          // Keep listening for new Nostr events after history is loaded
          nostrLiveSub.current = subscribeLive(
            nostrPool.current, ROOM, liveFrom,
            msg => {
              // Already shown when I sent it (Lovelace's answers too, when I am the host).
              if (msg.pubkey === keypair.current.pk) return;
              setGlobalMessages(prev => mergeMessages(prev, [{ ...msg, text: filterText(msg.text) }]));
              setUnreadCount(n => n + 1);
              // My own browser looks for my name, so a mention works whoever sent it.
              if (!msg.isLovelace && !blockedPeersRef.current.has(msg.peerId) && mentions(msg.text, usernameRef.current)) {
                window.dispatchEvent(new CustomEvent('oc-mention', {
                  detail: { from: msg.username, text: msg.text },
                }));
              }
            },
          );
        },
      );
    });

    return () => {
      cancelled = true;
      try { nostrLiveSub.current?.close(); } catch {}
    };
  }, [roomKey, nostrLoaded]);

  const announce = useCallback(async (type) => {
    const { publishSignal } = await loadNostrChat();
    if (!nostrPool.current || !keypair.current) return false;
    return publishSignal(nostrPool.current, keypair.current.sk, ROOM, { type, ...aboutMeRef.current });
  }, []);

  // Who is here. Everyone says "hello" when they arrive, the others answer "here", and everyone
  // repeats "here" now and then; whoever goes quiet is dropped from the list.
  const readyToAnnounce = nostrLoaded && myGpuScore !== null;
  useEffect(() => {
    if (!readyToAnnounce) return;
    let cancelled = false;
    let sub = null;
    let answer = null;
    setPeople(new Map());

    const say = type => announce(type).then(sent => { if (!cancelled) setConnected(sent); });

    loadNostrChat().then(({ subscribeSignals }) => {
      if (cancelled) return;
      sub = subscribeSignals(nostrPool.current, ROOM, (pubkey, said) => {
        const me = keypair.current.pk;
        if (cancelled || pubkey === me) return;
        if (said.type === "bye") {
          setPeople(prev => { const next = new Map(prev); next.delete(pubkey); return next; });
        } else if (said.type === "hello" || said.type === "here") {
          setPeople(prev => heardFrom(prev, pubkey, said, Date.now()));
          // Answer at a random moment, and once for several newcomers.
          if (said.type === "hello" && !answer) {
            answer = setTimeout(() => { answer = null; say("here"); }, 200 + Math.random() * 1300);
          }
        } else if (said.type === "query" && said.to === me && typeof said.text === "string") {
          setPendingLovelaceQueries(q =>
            q.some(p => p.queryId === said.queryId)
              ? q
              : [...q, {
                  queryId: said.queryId,
                  text: said.text.slice(0, 500),
                  recentMessages: Array.isArray(said.recentMessages) ? said.recentMessages.slice(-6) : [],
                  lessonContext: said.lessonContext ?? null,
                }],
          );
        }
      });
      say("hello");
    });

    const repeat = setInterval(() => {
      say("here");
      setPeople(prev => stillHere(prev, Date.now()));
    }, ANNOUNCE_EVERY_MS);
    const leave = () => { announce("bye"); };
    window.addEventListener("pagehide", leave);

    return () => {
      cancelled = true;
      clearInterval(repeat);
      clearTimeout(answer);
      window.removeEventListener("pagehide", leave);
      try { sub?.close(); } catch {}
    };
  }, [roomKey, readyToAnnounce, announce]);

  // Tell the others at once when my name or lesson changes.
  const announcedRef = useRef(null);
  useEffect(() => {
    const now = JSON.stringify([username, currentLesson?.id ?? null]);
    if (!readyToAnnounce || announcedRef.current === now) return;
    const first = announcedRef.current === null;
    announcedRef.current = now;
    if (!first) announce("here"); // the first one is the "hello" above
  }, [username, currentLesson, readyToAnnounce, announce]);

  const sendMessage = useCallback((text, isLovelace = false) => {
    const filtered = filterText(text.trim().slice(0, 500));
    if (!filtered) return;
    const ts = Date.now();
    const uname = isLovelace ? "Lovelace" : usernameRef.current;
    const peerId = isLovelace ? "lovelace-ai" : "local";
    const payload = { text: filtered, username: uname, ts, isLovelace };
    const msg = {
      id: `${peerId}-${ts}`,
      peerId, username: uname, text: filtered,
      timestamp: ts, isOwn: !isLovelace, isLovelace,
    };

    setGlobalMessages(prev => mergeMessages(prev, [msg]));

    if (keypair.current && nostrPool.current) {
      const publishPeerId = isLovelace ? "lovelace-ai" : shortKey(keypair.current.pk);
      loadNostrChat().then(({ publishMessage }) =>
        publishMessage(nostrPool.current, keypair.current.sk, ROOM, {
          ...payload,
          peerId: publishPeerId,
        }),
      ).catch(() => {});
    }
  }, []);

  const sendLovelaceResponse = useCallback(
    text => sendMessage(text, true),
    [sendMessage],
  );

  const sendLovelaceQuery = useCallback((queryId, text, recentMessages, lessonContext) => {
    const { sk } = keypair.current ?? {};
    if (!sk || !nostrPool.current) return;
    loadNostrChat().then(({ publishSignal }) => publishSignal(nostrPool.current, sk, ROOM, {
      type: "query",
      to: hostKey,
      queryId,
      text,
      recentMessages: recentMessages.slice(-6).map(m => ({
        username: m.username,
        text: m.text,
        isLovelace: m.isLovelace,
      })),
      lessonContext: lessonContext || null,
    }));
  }, [hostKey]);

  const resolveLovelaceQuery = useCallback(queryId => {
    setPendingLovelaceQueries(q => q.filter(p => p.queryId !== queryId));
  }, []);

  const reconnect = useCallback(() => {
    setConnected(false);
    setRoomKey(k => k + 1);
  }, []);

  const value = useMemo(() => ({
    username,
    setUsername,
    blockedPeers,
    blockedUsers,
    blockPeer,
    unblockPeer,
    globalMessages,
    peers,
    currentLessonId: currentLesson?.id ?? null,
    currentLessonTitle: currentLesson?.title ?? null,
    activeLessons,
    connected,
    chatOpen,
    sendMessage,
    sendLovelaceResponse,
    unreadCount,
    markAllRead,
    globalHistoryLoaded,
    isLovelaceHost,
    pendingLovelaceQueries,
    sendLovelaceQuery,
    resolveLovelaceQuery,
    reconnect,
  }), [
    username, setUsername, blockedPeers, blockedUsers, blockPeer, unblockPeer,
    globalMessages, peers, currentLesson, activeLessons,
    connected, chatOpen, sendMessage, sendLovelaceResponse, unreadCount, markAllRead,
    globalHistoryLoaded, isLovelaceHost, pendingLovelaceQueries, sendLovelaceQuery,
    resolveLovelaceQuery, reconnect,
  ]);

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}
