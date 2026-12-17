import axios from "axios";
import { QueryClient } from "@tanstack/react-query";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (axios.isAxiosError(error)) {
            const status = error.response?.status;
            if (status !== undefined && status >= 400 && status < 500) {
              return false;
            }
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

/**
 * For lists whose rows change on their own (WhatsApp sent → delivered → read, accept/scan counts):
 * refresh every 30s while the tab is visible (React Query pauses it in the background) and when the tab regains focus.
 */
export const LIVE_STATUS_QUERY = { refetchInterval: 30_000, refetchOnWindowFocus: true } as const;
