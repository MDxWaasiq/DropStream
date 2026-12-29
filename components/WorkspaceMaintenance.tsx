"use client";

import { useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import type { Drop } from "@/lib/model";
import { estimateDropBytes, prepareBackup } from "@/lib/backup-files";
import { formatBackup } from "@/lib/export";

const quota = 1024 ** 3;
const sizeLabel = (bytes: number) => bytes < 1024 * 1024 ? (bytes / 1024).toFixed(1) + " KB" : (bytes / (1024 * 1024)).toFixed(1) + " MB";

export function WorkspaceMaintenance({ drops, channels, onReindex }: {
  drops: Drop[]; channels: string[]; onReindex: (drop: Drop) => Promise<boolean>;
}) {
  const [progress, setProgress] = useState<{ done: number; total: number; failed: number }>();
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState("");
  const bytes = estimateDropBytes(drops);
  const pending = drops.filter(d => !d.private && (!d.embedding_status || d.embedding_status === "pending" || d.embedding_status === "failed"));
  const reindex = async () => {
    setRunning(true);
    let done = 0, failed = 0;
    setProgress({ done, total: pending.length, failed });
    // One drop per request keeps each server invocation small.
    for (const drop of pending) {
      try { if (!await onReindex(drop)) failed++; } catch { failed++; }
      done++; setProgress({ done, total: pending.length, failed });
    }
    setRunning(false);
  };
  const download = async (format: "json" | "markdown") => {
    try {
      const records = await prepareBackup(drops);
      const blob = new Blob([formatBackup(records, channels, format)], { type: format === "json" ? "application/json" : "text/markdown" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = "dropstream-backup." + (format === "json" ? "json" : "md"); link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Backup downloaded.");
    } catch { setMessage("Could not prepare the backup."); }
  };
  return <>
    <section className="group"><h2>Storage usage</h2>
      <p className="muted">{sizeLabel(bytes)} of 1 GB default quota</p>
      <progress className="storage-meter" max={quota} value={Math.min(bytes, quota)} aria-label="Estimated storage usage" />
      <p className="muted">Estimated drop data and attachments in this browser.</p>
    </section>
    <section className="group"><h2>Index maintenance</h2>
      <p className="muted">{pending.length} pending or failed drops</p>
      <button className="tool-button" disabled={running || !pending.length} onClick={() => void reindex()}><RefreshCw size={16} /> Re-index pending/failed drops</button>
      {progress && <><progress className="storage-meter" max={progress.total || 1} value={progress.done} aria-label="Re-index progress" />
        <p className="muted" role="status">{progress.done} / {progress.total} processed · {progress.failed} failed</p></>}
    </section>
    <section className="group"><h2>Download full backup</h2>
      <p className="muted">Includes drops, channels and attachment contents. Provider keys are excluded.</p>
      <div className="settings-actions"><button className="tool-button" onClick={() => void download("json")}><Download size={16} /> JSON</button>
        <button className="tool-button" onClick={() => void download("markdown")}><Download size={16} /> Markdown</button></div>
      {message && <p className="muted" role="status">{message}</p>}
    </section>
  </>;
}
