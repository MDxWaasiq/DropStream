import { extractText } from "unpdf";

export async function extractPdf(bytes: Uint8Array | ArrayBuffer) {
  const { text, totalPages } = await extractText(bytes, { mergePages: true });
  const clean = text.trim();
  return { text: clean, totalPages, imageOnlyOrEmpty: clean.length < 40 };
}
