import { defaultChannels, type Drop } from "./model";
import { readDrops, writeDrop } from "./storage";

export interface DropRepository {
  listDrops(): Promise<Drop[]>;
  createDrop(drop: Drop): Promise<void>;
  updateDrop(drop: Drop): Promise<void>;
  deleteDrop(id: string): Promise<void>;
  listChannels(): Promise<string[]>;
  createChannel(slug: string): Promise<void>;
  updateChannel(slug: string, nextSlug: string): Promise<void>;
  deleteChannel(slug: string): Promise<void>;
}

const channelKey = "dropstream-channels";
function readChannels(): string[] {
  const raw = localStorage.getItem(channelKey);
  if (!raw) return [...defaultChannels];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every(item => typeof item === "string")) return [...new Set([...defaultChannels, ...parsed])];
  } catch { /* Restore defaults for invalid preferences. */ }
  return [...defaultChannels];
}
function writeChannels(channels: string[]) {
  localStorage.setItem(channelKey, JSON.stringify(channels));
}
function validateSlug(slug: string) {
  if (!/^[a-z0-9][a-z0-9-]{0,31}$/.test(slug)) throw new Error("Invalid channel name.");
}

export const localRepository: DropRepository = {
  listDrops: readDrops,
  createDrop: writeDrop,
  updateDrop: writeDrop,
  deleteDrop: writeDrop,
  async listChannels() { return readChannels(); },
  async createChannel(slug) {
    validateSlug(slug);
    writeChannels([...new Set([...readChannels(), slug])]);
  },
  async updateChannel(slug, nextSlug) {
    validateSlug(nextSlug);
    if (defaultChannels.includes(slug)) throw new Error("Default channels cannot be renamed.");
    const channels = readChannels();
    if (!channels.includes(slug) || channels.includes(nextSlug)) throw new Error("Channel cannot be renamed.");
    for (const drop of await readDrops()) if (drop.channel === slug) await writeDrop({ ...drop, channel: nextSlug });
    writeChannels(channels.map(channel => channel === slug ? nextSlug : channel));
  },
  async deleteChannel(slug) {
    if (defaultChannels.includes(slug)) throw new Error("Default channels cannot be deleted.");
    for (const drop of await readDrops()) if (drop.channel === slug) await writeDrop({ ...drop, channel: "inbox" });
    writeChannels(readChannels().filter(channel => channel !== slug));
  },
};

// Replace this binding with another DropRepository implementation when hosted storage is ready.
export const repository: DropRepository = localRepository;
