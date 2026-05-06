import { useCallback, useEffect, useRef, useState } from "react";
import { fetchWallMessages, LOAD_FAILED } from "../lib/messagesApi";
import type { WallMessage } from "../types/message";

const defaultFetch: typeof fetch = globalThis.fetch.bind(globalThis);

export type UseWallMessagesOptions = {
  /** Override for tests or non-browser environments. */
  fetchFn?: typeof fetch;
};

export type UseWallMessagesResult = {
  messages: WallMessage[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

export function useWallMessages(options: UseWallMessagesOptions = {}): UseWallMessagesResult {
  const fetchRef = useRef<typeof fetch>(options.fetchFn ?? defaultFetch);
  fetchRef.current = options.fetchFn ?? defaultFetch;

  const [messages, setMessages] = useState<WallMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const list = await fetchWallMessages(fetchRef.current);
      setMessages(list);
    } catch {
      setError(LOAD_FAILED);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { messages, loading, error, refresh };
}
