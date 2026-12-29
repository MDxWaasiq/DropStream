"use client";

import { useEffect, useState } from "react";
import { KeyRound, Trash2 } from "lucide-react";
import { clearAiKeys, readAiPreferences, saveAiPreferences, type AiPreferences } from "@/lib/ai/preferences";

export function AiSettings() {
  const [prefs, setPrefs] = useState<AiPreferences>({ provider: "gemini", scope: "session", gemini: "", groq: "" });
  const [message, setMessage] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setPrefs(readAiPreferences()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  return <section className="group">
    <h2><KeyRound size={18} style={{ display: "inline", marginRight: 6 }} /> AI providers</h2>
    <p className="muted">Use your own provider keys for inbox answers. Browser storage is accessible to this browser profile.</p>
    <div className="settings-fields">
      <label>Preferred provider<select value={prefs.provider} onChange={e => setPrefs({ ...prefs, provider: e.target.value as AiPreferences["provider"] })}>
        <option value="gemini">Gemini</option><option value="groq">Groq</option>
      </select></label>
      <label>Key storage<select value={prefs.scope} onChange={e => setPrefs({ ...prefs, scope: e.target.value as AiPreferences["scope"] })}>
        <option value="session">This session</option><option value="local">This browser</option>
      </select></label>
      <label>Gemini API key<input type="password" autoComplete="off" value={prefs.gemini} onChange={e => setPrefs({ ...prefs, gemini: e.target.value })} placeholder="Enter Gemini key" /></label>
      <label>Groq API key<input type="password" autoComplete="off" value={prefs.groq} onChange={e => setPrefs({ ...prefs, groq: e.target.value })} placeholder="Enter Groq key" /></label>
    </div>
    <div className="settings-actions">
      <button className="primary-button" onClick={() => { saveAiPreferences(prefs); setMessage("AI preferences saved."); }}>Save preferences</button>
      <button className="tool-button" onClick={() => { clearAiKeys(); setPrefs({ ...prefs, gemini: "", groq: "" }); setMessage("Keys cleared."); }}><Trash2 size={15} /> Clear keys</button>
    </div>
    {message && <p className="muted" role="status">{message}</p>}
    <p className="muted">Questions and matching non-private drops are sent to the selected provider when you ask with a key configured.</p>
  </section>;
}
