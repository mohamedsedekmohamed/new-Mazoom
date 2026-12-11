import type { PaginatedResponse } from "@/types";

export const KNOWN_COLLECTION_KEYS = [
  "Item",
  "Items",
  "items",
  "user_events",
  "event_users",
  "memories",
  "admins",
  "assistants",
  "packages",
  "currenies",
  "success",
  "negotation",
  "pending_payment",
  "history_payments",
  "history_payment",
  "payments",
  "events",
  "custom_events",
  "data",
] as const;

interface RawLaravelPage<TItem> {
  data: TItem[];
  meta?: PaginatedResponse<TItem>["meta"];
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
  from?: number | null;
  to?: number | null;
}

function isRawLaravelPage<TItem>(value: unknown): value is RawLaravelPage<TItem> {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    Array.isArray((value as RawLaravelPage<TItem>).data)
  );
}

/**
 * Extracts arrays or Laravel paginated wrappers from Mazoom API payloads
 * regardless of top-level key (`Items`, `Item`, `user_events`, `memories`, etc.).
 */
export function extractPaginated<TItem>(
  rawBody: unknown,
  preferredKey?: string
): PaginatedResponse<TItem> {
  if (Array.isArray(rawBody)) {
    return {
      data: rawBody as TItem[],
      isServerPaginated: false,
    };
  }

  if (!rawBody || typeof rawBody !== "object") {
    return { data: [], isServerPaginated: false };
  }

  const record = rawBody as Record<string, unknown>;
  const keysToTry = preferredKey
    ? [preferredKey, ...KNOWN_COLLECTION_KEYS]
    : [...KNOWN_COLLECTION_KEYS];

  for (const key of keysToTry) {
    const candidate = record[key];
    if (Array.isArray(candidate)) {
      return {
        data: candidate as TItem[],
        isServerPaginated: false,
        meta: {
          current_page: 1,
          last_page: 1,
          per_page: candidate.length || 15,
          total: candidate.length,
        },
      };
    }

    if (isRawLaravelPage<TItem>(candidate)) {
      return {
        data: candidate.data,
        isServerPaginated: true,
        meta: candidate.meta ?? {
          current_page: candidate.current_page ?? 1,
          last_page: candidate.last_page ?? 1,
          per_page: candidate.per_page ?? 15,
          total: candidate.total ?? candidate.data.length,
          from: candidate.from ?? null,
          to: candidate.to ?? null,
        },
      };
    }
  }

  return { data: [], isServerPaginated: false };
}

/**
 * Extracts a single entity from Mazoom detail responses (`Item`, `Setting`, `item`, `event`, `data`, etc.).
 */
export function extractEntity<TEntity extends object>(
  rawBody: unknown,
  preferredKeys: readonly string[] = []
): TEntity {
  if (!rawBody || typeof rawBody !== "object") {
    return {} as TEntity;
  }

  const record = rawBody as Record<string, unknown>;
  const keys = [
    ...preferredKeys,
    "Item",
    "Setting",
    "setting",
    "item",
    "event",
    "custom_event",
    "curreny",
    "data",
  ];

  for (const key of keys) {
    const candidate = record[key];
    if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
      return candidate as TEntity;
    }
  }

  return rawBody as TEntity;
}

/**
 * Resolves `user` fields across endpoints where the backend returns either a plain string or `{ name }`.
 */
export function getUserDisplayName(
  user: string | { name?: string | null } | null | undefined,
  fallback = "-"
): string {
  if (!user) return fallback;
  if (typeof user === "string") return user.trim() || fallback;
  return user.name?.trim() || fallback;
}
