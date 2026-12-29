import { parseHTML } from "linkedom";
import { Readability } from "@mozilla/readability";

export function parseArticle(html: string) {
  const { document } = parseHTML(html);
  const title = document.querySelector("title")?.textContent?.trim() ?? "";
  const description = document.querySelector('meta[name="description"]')?.getAttribute("content")?.trim()
    || document.querySelector('meta[property="og:description"]')?.getAttribute("content")?.trim() || "";
  document.querySelectorAll("script, style, noscript").forEach(node => node.remove());
  const fallbackText = document.body?.textContent?.replace(/\s+/g, " ").trim() ?? "";
  // Readability mutates the parsed document.
  const article = new Readability(document as unknown as Document).parse();
  return {
    title: article?.title?.trim() || title,
    description: description || article?.excerpt?.trim() || "",
    text: article?.textContent?.trim() || fallbackText,
  };
}
