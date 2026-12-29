export function GET(request: Request) {
  const incoming = new URL(request.url);
  const destination = new URL("/", incoming.origin);
  for (const name of ["title", "text", "url"]) {
    const value = incoming.searchParams.get(name);
    if (value) destination.searchParams.set("shared_" + name, value);
  }
  // The browser stores the shared drop in its existing local inbox.
  return Response.redirect(destination, 303);
}
