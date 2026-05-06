/** Format an ISO-ish timestamp for Finnish locale display. */

export function formatFiDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fi-FI", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
