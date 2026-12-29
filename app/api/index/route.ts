import { z } from "zod";
import { resolveKey } from "@/lib/ai/provider";
import { prepareDropForIndex } from "@/lib/ingest/pipeline";

const inputSchema = z.object({
  title: z.string().max(500), content: z.string().max(150000),
  type: z.enum(["note", "link", "image", "file"]), tags: z.array(z.string().max(80)).max(10),
  private: z.boolean(),
});
const maxBytes = 15 * 1024 * 1024;

export async function POST(request: Request) {
  let form: FormData;
  let input: unknown;
  try {
    form = await request.formData();
    input = JSON.parse(String(form.get("drop"))) as unknown;
  } catch { return Response.json({ error: "Invalid input." }, { status: 400 }); }
  const parsed = inputSchema.safeParse(input);
  const file = form.get("file");
  if (!parsed.success || (file !== null && !(file instanceof File))) {
    return Response.json({ error: "Invalid input." }, { status: 400 });
  }
  if (file instanceof File && file.size > maxBytes) return Response.json({ error: "File exceeds 15 MB." }, { status: 413 });
  const { key } = resolveKey(request.headers, "gemini");
  const result = await prepareDropForIndex(parsed.data, {
    geminiKey: key, fileBytes: file instanceof File ? await file.arrayBuffer() : undefined,
    mimeType: file instanceof File ? file.type : undefined, maxChunks: 8,
  });
  return Response.json(result);
}
