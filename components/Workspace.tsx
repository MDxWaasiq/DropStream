"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown, ArrowRight, Bell, Check, ChevronDown,
  File, FileText, Hash, Image as ImageIcon, Inbox, Link2,
  Lock, Menu, MessageSquare, MoreHorizontal, Paperclip, Pin, Plus, Search,
  Send, Settings, Sparkles, Trash2, X, Sun, Moon, Clock, Layers, Copy, RefreshCw,
} from "lucide-react";
import { defaultChannels, label, type Drop } from "@/lib/model";
import { parseComposer } from "@/lib/parse";
import { searchDrops } from "@/lib/search";
import { AiSettings } from "@/components/AiSettings";
import { askInbox } from "@/lib/ai/ask-client";
import { indexDrop } from "@/lib/ai/index-client";
import { keyHeaders, readAiPreferences } from "@/lib/ai/preferences";
import { repository } from "@/lib/repository";
import { clearPrivateIndex } from "@/lib/index-state";
import { DropEditModal } from "@/components/DropEditModal";
import { WorkspaceMaintenance } from "@/components/WorkspaceMaintenance";

type View = "inbox" | "reminders" | "settings";
const dateLabel = (date: string) => {
  const day = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};
const typeIcon = (type: Drop["type"]) => type === "link" ? <Link2 size={15} /> : type === "image" ? <ImageIcon size={15} /> : type === "file" ? <File size={15} /> : <FileText size={15} />;

export function Workspace({ view = "inbox" }: { view?: View }) {
  const router = useRouter();
  const [drops, setDrops] = useState<Drop[]>([]);
  const [channel, setChannel] = useState("inbox");
  const [channels, setChannels] = useState(defaultChannels);
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<File>();
  const [isPrivate, setPrivate] = useState(false);
  const [askOpen, setAskOpen] = useState(true);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [answerMode, setAnswerMode] = useState<"hybrid_rag" | "keyword_rag" | "keyword_only">("keyword_only");
  const [citations, setCitations] = useState<{ dropId: string; reason: string }[]>([]);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState<Drop>();
  const [notice, setNotice] = useState("");
  const [dark, setDark] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [keyMode, setKeyMode] = useState<"byok" | "server" | "none">("none");
  const dragDepth = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const askInput = useRef<HTMLInputElement>(null);
  const bus = useRef<BroadcastChannel | null>(null);
  const refresh = useCallback(async () => {
    try { setDrops(await repository.listDrops()); }
    catch { setNotice("Local storage could not be opened."); }
    finally { setLoaded(true); }
  }, []);

  useEffect(() => {
    if (view !== "inbox") return;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const title = params.get("shared_title") ?? "";
      const text = params.get("shared_text") ?? "";
      const url = params.get("shared_url") ?? "";
      if (!title && !text && !url) return;
      const content = [text, url].filter(Boolean).join("\n");
      const parsedShare = parseComposer(content);
      const drop: Drop = {
        id: crypto.randomUUID(), title: title || url || text.slice(0, 80),
        content, type: parsedShare.url ? "link" : "note", channel: "inbox",
        tags: parsedShare.tags, private: false, pinned: false, createdAt: new Date().toISOString(),
        remindAt: parsedShare.remindAt,
      };
      void repository.createDrop(drop).then(async () => {
        for (const name of ["shared_title", "shared_text", "shared_url"]) params.delete(name);
        const query = params.toString();
        window.history.replaceState(window.history.state, "", "/" + (query ? "?" + query : ""));
        await refresh(); bus.current?.postMessage("changed"); setNotice("Shared drop saved.");
      }).catch(() => setNotice("Could not save the shared drop."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [view, refresh]);
  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    if ("BroadcastChannel" in window) {
      const channelBus = new BroadcastChannel("dropstream-updates");
      bus.current = channelBus;
      channelBus.onmessage = () => void refresh();
      return () => { window.clearTimeout(timer); channelBus.close(); bus.current = null; };
    }
    return () => window.clearTimeout(timer);
  }, [refresh]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
    if (window.matchMedia("(max-width: 950px)").matches) setAskOpen(false);
    setDark(localStorage.getItem("dropstream-theme") === "dark");
    void repository.listChannels().then(setChannels).catch(() => {});
    const prefs = readAiPreferences();
    void fetch("/api/ai-mode?provider=" + prefs.provider, { headers: keyHeaders(prefs) })
      .then(response => response.json() as Promise<{ source?: string }>)
      .then(result => { if (result.source === "byok" || result.source === "server" || result.source === "none") setKeyMode(result.source); })
      .catch(() => setKeyMode(prefs[prefs.provider] ? "byok" : "none"));
    const selected = new URLSearchParams(window.location.search).get("channel");
    if (selected && /^[a-z0-9][a-z0-9-]{0,31}$/.test(selected)) setChannel(selected);
    const action = new URLSearchParams(window.location.search).get("action");
    if (action === "note") composer.current?.focus();
    if (action === "ask") { setAskOpen(true); window.setTimeout(() => askInput.current?.focus(), 0); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); setPalette(true);
      }
      if (event.key === "Escape") { setPalette(false); setEditing(undefined); setMenu(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const save = async (drop: Drop | string, create = false) => {
    try {
      if (typeof drop === "string") await repository.deleteDrop(drop);
      else if (create) await repository.createDrop(clearPrivateIndex(drop));
      else await repository.updateDrop(clearPrivateIndex(drop));
      await refresh();
      bus.current?.postMessage("changed");
      return true;
    } catch { setNotice("Could not save to local storage."); return false; }
  };
  const runIndex = async (drop: Drop): Promise<boolean> => {
    try {
      const current = (await repository.listDrops()).find(item => item.id === drop.id);
      if (!current || current.private) return true;
      const indexed = await indexDrop(current);
      const latest = (await repository.listDrops()).find(item => item.id === drop.id);
      if (!latest || latest.private || latest.title !== current.title || latest.content !== current.content) return false;
      const saved = await save({ ...latest, summary: indexed.summary,
        tags: JSON.stringify(latest.tags) === JSON.stringify(current.tags) ? indexed.tags : latest.tags, index_chunks: indexed.index_chunks,
        embedding_status: indexed.embedding_status, embedding_error: indexed.embedding_error });
      return saved && indexed.embedding_status !== "failed";
    } catch {
      const latest = (await repository.listDrops().catch(() => [] as Drop[])).find(item => item.id === drop.id);
      if (latest && !latest.private && latest.content === drop.content) {
        await save({ ...latest, embedding_status: "failed", embedding_error: "Indexing could not be completed." });
      }
      return false;
    }
  };
  const parsed = useMemo(() => parseComposer(draft), [draft]);
  const submit = async () => {
    if (!draft.trim() && !attachment) return;
    const type = attachment ? attachment.type.startsWith("image/") ? "image" : "file" : parsed.url ? "link" : "note";
    const title = attachment?.name ?? (parsed.url || parsed.content.split("\n")[0].slice(0, 80) || "Untitled note");
    const drop: Drop = {
      id: crypto.randomUUID(), title, content: parsed.content, type,
      channel, tags: parsed.tags, private: isPrivate, pinned: false,
      createdAt: new Date().toISOString(), remindAt: parsed.remindAt, attachment,
      embedding_status: isPrivate ? "skipped_private" : "pending",
    };
    if (await save(drop, true)) {
      setDraft(""); setAttachment(undefined); setPrivate(false);
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Drop saved on this device.");
      if (!drop.private) void runIndex(drop);
    }
  };
  const sorted = useMemo(() => [...drops].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt)), [drops]);
  const visible = sorted.filter(d => channel === "inbox" || d.channel === channel);
  const matches = useMemo(() => searchDrops(drops, query), [drops, query]);
  const answerMatches = useMemo(() => searchDrops(drops.filter(d => !d.private), asked).slice(0, 12), [drops, asked]);
  const reminderCount = drops.filter(d => d.remindAt && !d.done).length;
  const toggleTheme = () => {
    const next = !dark; setDark(next); localStorage.setItem("dropstream-theme", next ? "dark" : "light");
  };
  const addChannel = async () => {
    const name = window.prompt("Channel name")?.trim().toLowerCase().replace(/\s+/g, "-");
    if (!name) return;
    if (!/^[a-z0-9][a-z0-9-]{0,31}$/.test(name)) { setNotice("Use up to 32 letters, numbers or hyphens."); return; }
    try {
      await repository.createChannel(name);
      setChannels(await repository.listChannels()); setChannel(name); setMenu(false);
    } catch { setNotice("Could not create the channel."); }
  };
  const ask = async (text: string) => {
    if (!text.trim() || asking) return;
    setAsked(text.trim()); setQuestion(text); setAskOpen(true);
    setAnswer(null); setCitations([]); setAnswerMode("keyword_only"); setAskError("");
    const candidates = searchDrops(drops.filter(drop => !drop.private), text).slice(0, 12);
    if (!candidates.length) return;
    setAsking(true);
    try {
      const result = await askInbox(text.trim(), candidates);
      setAnswer(result.answer); setAnswerMode(result.mode); setCitations(result.citations);
    } catch { setAskError("AI is unavailable. Matching drops are shown below."); }
    finally { setAsking(false); }
  };
  const focusComposer = () => { setMenu(false); composer.current?.focus(); };
  const openAction = (action: "note" | "ask") => {
    setPalette(false); setMenu(false);
    if (view !== "inbox") { router.push("/?action=" + action); return; }
    if (action === "note") focusComposer();
    else { setAskOpen(true); window.setTimeout(() => askInput.current?.focus(), 0); }
  };
  const copyDrop = async (drop: Drop) => {
    try { await navigator.clipboard.writeText([drop.title, drop.content].filter(Boolean).join("\n")); setNotice("Drop copied."); }
    catch { setNotice("Could not copy this drop."); }
  };

  return <div className={`app-frame ${dark ? "dark-mode" : ""}`}>
    <aside className={`sidebar ${menu ? "sidebar-open" : ""}`}>
      <Link href="/" className="brand" onClick={() => setMenu(false)}>
        <span className="brand-mark"><Layers size={23} strokeWidth={2.4} /></span>
        <span>DropStream<small>Personal workspace</small></span>
      </Link>
      <div className="side-section">
        <div className="section-caption">WORKSPACE</div>
        <Link href="/" className={`nav-item ${view === "inbox" ? "active" : ""}`} onClick={() => { setChannel("inbox"); setMenu(false); }}>
          <Inbox size={19} /> <span>Inbox</span><span className="nav-count">{drops.length}</span>
        </Link>
        <Link href="/reminders" className={`nav-item ${view === "reminders" ? "active" : ""}`} onClick={() => setMenu(false)}>
          <Bell size={19} /> <span>Reminders</span>{reminderCount > 0 && <span className="nav-count">{reminderCount}</span>}
        </Link>
      </div>
      <div className="side-section channels">
        <div className="section-caption">CHANNELS <button className="icon-button tiny" onClick={addChannel} aria-label="Add channel"><Plus size={16} /></button></div>
        {channels.filter(c => c !== "inbox").map(c => <button key={c} className={`nav-item channel-item ${view === "inbox" && channel === c ? "active" : ""}`}
          onClick={() => {
            if (view !== "inbox") { router.push(`/?channel=${encodeURIComponent(c)}`); return; }
            setChannel(c); setMenu(false);
          }}>
          <span className={`channel-dot dot-${c}`} /><span>{label(c)}</span>
        </button>)}
      </div>
      <div className="sidebar-bottom">
        <div className="local-info"><span className="local-dot" /> Local workspace</div>
        <Link href="/settings" className={`nav-item ${view === "settings" ? "active" : ""}`} onClick={() => setMenu(false)}><Settings size={19} /> Settings</Link>
      </div>
    </aside>
    {menu && <button className="scrim" onClick={() => setMenu(false)} aria-label="Close navigation" />}
    <div className="main-column">
      <header className="topbar">
        <div className="breadcrumb"><button className="icon-button mobile-menu" onClick={() => setMenu(!menu)} aria-label="Open navigation"><Menu size={20} /></button>
          <span className="crumb-muted">Workspace</span><span className="crumb-divider">/</span><strong>{view === "inbox" ? "Inbox" : label(view)}</strong></div>
        <div className="top-actions">
          <KeyModeBadge source={keyMode} />
          <button className="search-trigger" onClick={() => { setQuery(""); setPalette(true); }}><Search size={17} /><span>Search</span><kbd>⌘ K</kbd></button>
          <button className="icon-button theme-button" onClick={toggleTheme} aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          {view === "inbox" && <button className={`ask-trigger ${askOpen ? "selected" : ""}`} onClick={() => setAskOpen(!askOpen)}><Sparkles size={16} /><span>Ask AI</span></button>}
        </div>
      </header>
      <div className="content-layout">
        <main className="main-content">
          {view === "inbox" && <>
            <div className="page-heading">
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR WORKSPACE</div>
              <h1>{channel === "inbox" ? "Inbox" : label(channel)}</h1>
              <p>Capture ideas, links, and files in one place.</p>
            </div>
            <section className="composer" aria-label="Create a drop"
              onDragEnter={event => { event.preventDefault(); if (event.dataTransfer.types.includes("Files")) { dragDepth.current++; setDragging(true); } }}
              onDragOver={event => event.preventDefault()}
              onDragLeave={event => { event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); }}
              onDrop={event => { event.preventDefault(); dragDepth.current = 0; setDragging(false); if (event.dataTransfer.files[0]) setAttachment(event.dataTransfer.files[0]); }}>
              {dragging && <div className="drop-overlay"><Paperclip size={22} /> Drop a file to attach</div>}
              <div className="composer-heading"><span className="composer-icon"><Plus size={17} /></span><strong>New drop</strong><span className="composer-hint">Quick capture</span></div>
              <textarea ref={composer} value={draft} onChange={e => setDraft(e.target.value)}
                placeholder="Write a note, paste a link, or drop a file here…"
                onPaste={e => { const file = e.clipboardData.files[0]; if (file) setAttachment(file); }}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }} />
              {attachment && <div className="attachment-chip"><Paperclip size={14} />{attachment.name}<button onClick={() => setAttachment(undefined)} aria-label="Remove attachment"><X size={14} /></button></div>}
              {(parsed.tags.length > 0 || parsed.remindAt) && <div className="tag-row">{parsed.tags.map(t => <span className="tag" key={t}>#{t}</span>)}{parsed.remindAt && <span className="tag"><Bell size={12} /> Reminder</span>}</div>}
              <div className="composer-footer">
                <div className="compose-tools">
                  <input type="file" ref={fileInput} hidden onChange={e => setAttachment(e.target.files?.[0])} />
                  <button className="tool-button" onClick={() => fileInput.current?.click()}><Paperclip size={17} /><span>Attach</span></button>
                  <span className="tool-divider" />
                  <label className="channel-select"><Hash size={15} /><select value={channel} onChange={e => setChannel(e.target.value)} aria-label="Drop channel">{channels.map(c => <option key={c} value={c}>{label(c)}</option>)}</select><ChevronDown size={13} /></label>
                  <button className={`icon-button ${isPrivate ? "private-on" : ""}`} onClick={() => setPrivate(!isPrivate)} title="Mark as private" aria-label="Mark as private" aria-pressed={isPrivate}><Lock size={16} /></button>
                </div>
                <button className="primary-button" onClick={() => void submit()} disabled={!draft.trim() && !attachment}><Send size={15} /> Save drop</button>
              </div>
            </section>
            <div className="feed-heading"><div><h2>Recent drops</h2><span className="feed-count">{visible.length}</span></div><span className="sort-label"><ArrowDown size={14} /> Latest first</span></div>
            {!loaded ? <div className="empty-feed">Loading your drops…</div> : visible.length === 0 ?
              <div className="empty-feed">
                <div className="empty-art" aria-hidden="true">
                  <span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span>
                  <div className="art-card art-back"><span><ImageIcon size={20} /></span><i /><i /></div>
                  <div className="art-card art-front"><span><FileText size={21} /></span><i /><i /><i /></div>
                  <div className="art-link"><Link2 size={16} /></div>
                </div>
                <h3>Your inbox is ready</h3>
                <p>Save your first drop above. Notes, links, images, and PDFs will appear here.</p>
                <button className="text-button" onClick={focusComposer}>Create a drop <ArrowRight size={15} /></button>
              </div> :
              <div className="feed-list">{visible.map((drop, index) => <div key={drop.id}>
                {(index === 0 || dateLabel(visible[index - 1].createdAt) !== dateLabel(drop.createdAt)) && <div className="date-divider">{dateLabel(drop.createdAt)}</div>}
                <DropCard drop={drop} onPin={() => void save({ ...drop, pinned: !drop.pinned })} onEdit={() => setEditing(drop)}
                  onCopy={() => void copyDrop(drop)} onRetry={() => void runIndex(drop)}
                  onDelete={() => { if (window.confirm("Delete this drop?")) void save(drop.id); }} />
              </div>)}</div>}
          </>}
          {view === "reminders" && <>
            <div className="page-heading"><div className="eyebrow"><span className="eyebrow-line" /> WORKSPACE</div><h1>Reminders</h1><p>Keep track of the things you want to revisit.</p></div>
            {["Overdue", "Today", "Upcoming", "Completed"].map(group => {
              const items = drops.filter(d => {
                if (!d.remindAt) return false;
                if (d.done) return group === "Completed";
                const day = new Date(d.remindAt); const today = new Date();
                if (day.toDateString() === today.toDateString()) return group === "Today";
                return day < today ? group === "Overdue" : group === "Upcoming";
              });
              return <section className="group" key={group}><h2>{group} <span className="feed-count">{items.length}</span></h2>
                {items.length ? items.map(d => <div className="reminder-row" key={d.id}><span><strong>{d.title}</strong><small>{new Date(d.remindAt!).toLocaleString()}</small></span>
                  <button className="tool-button" onClick={() => void save({ ...d, done: !d.done })}><Check size={15} /> {d.done ? "Reopen" : "Done"}</button>
                  {!d.done && <button className="tool-button" onClick={() => void save({ ...d, remindAt: new Date(new Date(d.remindAt!).getTime() + 86400000).toISOString() })}><Clock size={15} /> Snooze</button>}</div>) : <p className="muted">No reminders here.</p>}
              </section>;
            })}
          </>}
          {view === "settings" && <>
            <div className="page-heading"><div className="eyebrow"><span className="eyebrow-line" /> WORKSPACE</div><h1>Settings</h1><p>Manage your workspace preferences and data.</p></div>
            <section className="group"><h2>Appearance</h2><button className="tool-button" onClick={toggleTheme}>{dark ? <Sun size={16} /> : <Moon size={16} />} Switch to {dark ? "light" : "dark"} mode</button></section>
            <AiSettings />
            <WorkspaceMaintenance drops={drops} channels={channels} onReindex={runIndex} />
            <section className="group"><h2>Workspace status</h2><p className="muted">Local browser storage · Keyword retrieval</p></section>
          </>}
        </main>
        {view === "inbox" && askOpen && <aside className="ask-panel">
          <div className="ask-panel-header"><span className="ask-icon"><Sparkles size={19} /></span><div><strong>Ask your inbox</strong><small>Search saved context</small></div><button className="icon-button close-ask" onClick={() => setAskOpen(false)} aria-label="Close assistant"><X size={17} /></button></div>
          <div className="ask-body">
            {asked ? <>
              <div className="question-bubble">{asked}</div>
              <div className="ask-mode"><span className="mode-dot" />{answerMode === "hybrid_rag" ? "Hybrid RAG" : answerMode === "keyword_rag" ? "Keyword + AI" : "Keyword Only"}</div>
              {asking && <p>Looking through your drops…</p>}
              {askError && <p role="status">{askError}</p>}
              {answer && <p className="answer-text">{answer}</p>}
              <p className="ask-result-label">Source drops</p>
              {(citations.length ? answerMatches.filter(d => citations.some(c => c.dropId === d.id)) : answerMatches).length
                ? (citations.length ? answerMatches.filter(d => citations.some(c => c.dropId === d.id)) : answerMatches).map(d => <button className="result-card" key={d.id} onClick={() => setEditing(d)}><FileText size={16} /><span>{d.title}{citations.find(c => c.dropId === d.id)?.reason && <small className="citation-reason">{citations.find(c => c.dropId === d.id)?.reason}</small>}</span><ArrowRight size={14} /></button>)
                : <p className="muted">No matching non-private drops found.</p>}
              <button className="text-button" onClick={() => { setAsked(""); setQuestion(""); }}>Start over</button>
            </> : <>
              <div className="ask-illustration"><Sparkles size={25} /><span>✦</span></div>
              <h3>Find it with a question</h3>
              <p>Search your saved drops using your own words.</p>
              <div className="suggestion-label">TRY A QUESTION</div>
              {["What links did I save?", "Show my recent notes", "Find my project ideas"].map(s => <button className="suggestion" key={s} onClick={() => { setQuestion(s); askInput.current?.focus(); }}><MessageSquare size={15} /><span>{s}</span><ArrowRight size={14} /></button>)}
            </>}
          </div>
          <form className="ask-form" onSubmit={e => { e.preventDefault(); void ask(question); }}>
            <KeyModeBadge source={keyMode} />
            <div className="ask-mode"><span className="mode-dot" />{answerMode === "keyword_rag" ? "Keyword + AI" : answerMode === "hybrid_rag" ? "Hybrid RAG" : "Keyword Only"}</div>
            <div className="ask-input-wrap"><input ref={askInput} value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask a question…" aria-label="Ask a question" />
              <button className="ask-send" disabled={!question.trim() || asking} aria-label="Search question"><ArrowRight size={17} /></button></div>
            <small>Matching non-private drops may be sent to your AI provider.</small>
          </form>
        </aside>}
      </div>
    </div>
    {palette && <div className="modal-backdrop" onMouseDown={() => setPalette(false)}><div className="palette-modal" role="dialog" aria-modal="true" aria-label="Search drops" onMouseDown={e => e.stopPropagation()}>
      <div className="palette-input"><Search size={20} /><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your drops…" /><button className="icon-button" onClick={() => setPalette(false)}><X size={17} /></button></div>
      <div className="palette-results">{query.trim() ? matches.length ? matches.map(d => <button className="result-card" key={d.id} onClick={() => { setPalette(false); setEditing(d); }}><FileText size={16} /><span>{d.title}</span></button>) : <p className="muted">No matching drops.</p> : <>
        <button className="palette-action" onClick={() => openAction("note")}><Plus size={16} /> New note</button>
        <button className="palette-action" onClick={() => openAction("ask")}><Sparkles size={16} /> Ask AI</button>
        <Link href="/reminders" onClick={() => setPalette(false)}><Bell size={16} /> Go to reminders</Link>
        <Link href="/settings" onClick={() => setPalette(false)}><Settings size={16} /> Go to settings</Link>
        <button className="palette-action" onClick={() => { toggleTheme(); setPalette(false); }}>{dark ? <Sun size={16} /> : <Moon size={16} />} Toggle theme</button>
      </>}</div>
    </div></div>}
    {editing && <DropEditModal key={editing.id} drop={editing} channels={channels} onClose={() => setEditing(undefined)}
      onSave={drop => { void save(drop).then(saved => {
        if (!saved) return;
        setEditing(undefined);
        if (!drop.private && drop.embedding_status === "pending") void runIndex(drop);
      }); }} />}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>;
}

function KeyModeBadge({ source }: { source: "byok" | "server" | "none" }) {
  return <span className="key-mode"><span className="mode-dot" />{source === "byok" ? "BYOK Key" : source === "server" ? "Server Free Key" : "Keyword-Only Mode"}</span>;
}

function DropCard({ drop, onPin, onEdit, onDelete, onCopy, onRetry }: {
  drop: Drop; onPin: () => void; onEdit: () => void; onDelete: () => void; onCopy: () => void; onRetry: () => void;
}) {
  const [fileUrl, setFileUrl] = useState("");
  useEffect(() => {
    if (!drop.attachment) return;
    const url = URL.createObjectURL(drop.attachment);
    const timer = window.setTimeout(() => setFileUrl(url), 0);
    return () => { window.clearTimeout(timer); URL.revokeObjectURL(url); };
  }, [drop.attachment]);
  return <article className="drop-card">
    <div className="drop-card-top"><span className={`type-badge type-${drop.type}`}>{typeIcon(drop.type)} {label(drop.type)}</span>
      <span className="drop-time">{new Date(drop.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
      {drop.private && <Lock size={14} />}{drop.pinned && <Pin size={14} />}</div>
    <h3>{drop.title}</h3>{drop.content && drop.content !== drop.title && <p>{drop.content}</p>}
    {drop.summary && <p>{drop.summary}</p>}
    {fileUrl && drop.type === "image" && <div className="attachment-preview"><Image src={fileUrl} width={480} height={300} unoptimized alt={drop.attachment?.name ?? "Attachment"} /></div>}
    {fileUrl && <a className="text-button" href={fileUrl} download={drop.attachment?.name}><Paperclip size={15} /> {drop.attachment?.name}</a>}
    {drop.type === "link" && <a className="text-button" href={parseComposer(drop.content).url} target="_blank" rel="noreferrer"><Link2 size={15} /> Open link</a>}
    <div className="drop-card-footer"><div className="tag-row">
      <span className="tag">{drop.private ? "Private · Local Only" : drop.embedding_status === "indexed" ? "Indexed" : drop.embedding_status === "failed" ? "Failed" : "Pending"}</span>
      {drop.tags.map(t => <span className="tag" key={t}>#{t}</span>)}{drop.remindAt && <span className="tag"><Bell size={12} /> {new Date(drop.remindAt).toLocaleDateString()}</span>}</div>
      <div className="card-actions">
        {!drop.private && drop.embedding_status !== "indexed" && <button className="icon-button" onClick={onRetry} aria-label="Retry indexing" title="Retry indexing"><RefreshCw size={15} /></button>}
        <button className="icon-button" onClick={onCopy} aria-label="Copy drop" title="Copy"><Copy size={15} /></button>
        <button className="icon-button" onClick={onPin} aria-label={drop.pinned ? "Unpin" : "Pin"} title={drop.pinned ? "Unpin" : "Pin"}><Pin size={15} /></button>
        <button className="icon-button" onClick={onEdit} aria-label="Edit"><MoreHorizontal size={17} /></button>
        <button className="icon-button" onClick={onDelete} aria-label="Delete"><Trash2 size={15} /></button></div></div>
  </article>;
}
