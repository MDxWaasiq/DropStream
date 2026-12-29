"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { Drop } from "@/lib/model";
import { label } from "@/lib/model";
import { clearPrivateIndex } from "@/lib/index-state";

function localDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function DropEditModal({ drop, channels, onClose, onSave }: {
  drop: Drop; channels: string[]; onClose: () => void; onSave: (drop: Drop) => void;
}) {
  const [draft, setDraft] = useState(drop);
  const [tags, setTags] = useState(drop.tags.join(", "));
  const [reminder, setReminder] = useState(localDateTime(drop.remindAt));
  const submit = () => {
    const changed = draft.title !== drop.title || draft.content !== drop.content || (drop.private && !draft.private);
    const next: Drop = {
      ...draft, tags: [...new Set(tags.split(/[,\s]+/).map(t => t.replace(/^#/, "").toLowerCase()).filter(Boolean))].slice(0, 10),
      remindAt: reminder ? new Date(reminder).toISOString() : undefined,
      ...(changed ? { embedding_status: "pending" as const, index_chunks: [], embedding_error: undefined, summary: undefined } : {}),
    };
    onSave(clearPrivateIndex(next));
  };
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="edit-modal" role="dialog" aria-modal="true" aria-label="Edit drop" onMouseDown={e => e.stopPropagation()}>
    <div className="modal-heading"><h2>Edit drop</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
    <label>Title<input value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
    <label>Content<textarea value={draft.content} onChange={e => setDraft({ ...draft, content: e.target.value })} /></label>
    <label>Channel<select value={draft.channel} onChange={e => setDraft({ ...draft, channel: e.target.value })}>{channels.map(c => <option key={c} value={c}>{label(c)}</option>)}</select></label>
    <label>Tags<input value={tags} onChange={e => setTags(e.target.value)} placeholder="design, project" /></label>
    <label>Reminder<input type="datetime-local" value={reminder} onChange={e => setReminder(e.target.value)} /></label>
    <label className="check-label"><input type="checkbox" checked={draft.private} onChange={e => setDraft({ ...draft, private: e.target.checked })} /> Private drop</label>
    <button className="primary-button" onClick={submit}>Save changes</button>
  </div></div>;
}
