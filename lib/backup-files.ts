import { backupRecord, type BackupDrop } from "./export";
import type { Drop } from "./model";

function asDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("File read failed."));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function prepareBackup(drops: Drop[]): Promise<BackupDrop[]> {
  return Promise.all(drops.map(async drop => backupRecord(drop, drop.attachment ? await asDataUrl(drop.attachment) : undefined)));
}

export function estimateDropBytes(drops: Drop[]): number {
  const encoder = new TextEncoder();
  return drops.reduce((sum, drop) => sum + (drop.attachment?.size ?? 0)
    + encoder.encode(JSON.stringify(backupRecord(drop))).byteLength, 0);
}
