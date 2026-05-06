import type { WallMessage } from "../types/message";

export const MESSAGES_PATH = "/api/messages";

const LOAD_FAILED =
  "Ei saatu viestejä haettua — tsekkaa POSTGRES_URL ja taulu, tai yritä uudestaan.";

function detailFromUnknown(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return JSON.stringify(detail);
  return "Postaus ei mennyt läpi.";
}

export type PostWallMessagePayload = {
  name: string;
  message: string;
  voice_mime?: string;
  voice_base64?: string;
};

export async function fetchWallMessages(
  fetchFn: typeof fetch = globalThis.fetch.bind(globalThis),
): Promise<WallMessage[]> {
  const res = await fetchFn(MESSAGES_PATH, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { messages?: WallMessage[] };
  return data.messages ?? [];
}

export async function postWallMessage(
  payload: PostWallMessagePayload,
  fetchFn: typeof fetch = globalThis.fetch.bind(globalThis),
): Promise<void> {
  const body: Record<string, string> = {
    name: payload.name,
    message: payload.message,
  };
  if (payload.voice_mime && payload.voice_base64) {
    body.voice_mime = payload.voice_mime;
    body.voice_base64 = payload.voice_base64;
  }
  const res = await fetchFn(MESSAGES_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const resBody = (await res.json().catch(() => ({}))) as { detail?: unknown };
  if (!res.ok) {
    throw new Error(detailFromUnknown(resBody.detail));
  }
}

export { LOAD_FAILED };
