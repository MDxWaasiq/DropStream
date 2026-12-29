export function parseComposer(input: string, now = new Date()) {
  const tags = [...new Set([...input.matchAll(/(?:^|\s)#([a-z0-9-]+)/gi)].map(m => m[1].toLowerCase()))].slice(0, 10);
  const url = input.match(/https?:\/\/[^\s]+/i)?.[0];
  const reminder = input.match(/(?:^|\s)@(today|tomorrow|\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?)?(?=\s|$)/i);
  let remindAt: string | undefined;
  if (reminder) {
    const day = reminder[1].toLowerCase();
    const date = new Date(now);
    if (day === "tomorrow") date.setDate(date.getDate() + 1);
    else if (day !== "today") {
      const [year, month, dateOfMonth] = day.split("-").map(Number);
      date.setFullYear(year, month - 1, dateOfMonth);
    }
    let hour = reminder[2] ? Number(reminder[2]) : 9;
    const minute = Number(reminder[3] ?? 0);
    if (reminder[4]?.toLowerCase() === "pm" && hour < 12) hour += 12;
    if (reminder[4]?.toLowerCase() === "am" && hour === 12) hour = 0;
    date.setHours(hour, minute, 0, 0);
    if (hour < 24 && minute < 60 && !Number.isNaN(date.getTime())) remindAt = date.toISOString();
  }
  const content = input.replace(/(?:^|\s)#[a-z0-9-]+/gi, " ")
    .replace(/(?:^|\s)@(today|tomorrow|\d{4}-\d{2}-\d{2})(?:\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?)?(?=\s|$)/gi, " ").trim();
  return { content, tags, url, remindAt };
}
