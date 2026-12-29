import { resolveKey } from "@/lib/ai/provider";

export function GET(request: Request) {
  const provider = new URL(request.url).searchParams.get("provider") === "groq" ? "groq" : "gemini";
  return Response.json({ source: resolveKey(request.headers, provider).source });
}
