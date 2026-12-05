import { API_BASE_URL, API_ENDPOINTS, getApiUrl } from "../config/api";

export class ApiError extends Error {
  status: number;
  code?: string;
  accountStatus?: string;
  username?: string;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    if (data && typeof data === "object") {
      const obj = data as Record<string, unknown>;
      if (typeof obj.error_code === "string") this.code = obj.error_code;
      if (typeof obj.account_status === "string") {
        this.accountStatus = obj.account_status;
      }
      if (typeof obj.username === "string") this.username = obj.username;
    }
  }
}

interface RequestOptions extends RequestInit {
  token?: string | null;
  bypassCache?: boolean;
  maxAge?: number;
  staleAge?: number;
  silentStatusCodes?: number[];
}

interface CacheEntry<T = unknown> {
  data: T;
  timestamp: number;
}

// In-memory SWR (Stale-While-Revalidate) cache
const apiCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const subscribers = new Set<(key: string, data: unknown) => void>();

// Default SWR timings (milliseconds)
const DEFAULT_MAX_AGE = 15_000; // 15 seconds: completely fresh
const DEFAULT_STALE_AGE = 120_000; // 2 minutes: stale-while-revalidate window

/**
 * Clear in-memory API cache. If prefix is provided, only matching keys are cleared.
 */
export function clearApiCache(prefix?: string): void {
  if (!prefix) {
    apiCache.clear();
    return;
  }
  for (const key of apiCache.keys()) {
    if (key.includes(prefix)) {
      apiCache.delete(key);
    }
  }
}

/**
 * Subscribe to background revalidation updates.
 */
export function subscribeApiCache(
  callback: (key: string, data: unknown) => void,
): () => void {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

let isRedirectingToLogin = false;

/**
 * Handle HTTP 401 Unauthorized globally:
 * Clears expired credentials and redirects user to /login with session-expired flag.
 */
function handleUnauthorizedSession(requestUrl: string): void {
  if (isRedirectingToLogin) return;
  if (typeof window === "undefined") return;

  // Do not redirect if the request is an authentication attempt
  if (
    requestUrl.includes("/api/auth/login") ||
    requestUrl.includes("/api/auth/register") ||
    requestUrl.includes("/api/auth/reset-password")
  ) {
    return;
  }

  const currentPath = window.location.pathname;
  if (
    currentPath.startsWith("/login") ||
    currentPath.startsWith("/register") ||
    currentPath.startsWith("/onboard") ||
    currentPath.startsWith("/reset-password")
  ) {
    return;
  }

  isRedirectingToLogin = true;

  // Clear auth storage
  localStorage.removeItem("token");
  localStorage.removeItem("auth_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user_as");
  localStorage.removeItem("user");

  clearApiCache();

  // Redirect to login page with return URL parameter
  const returnUrl = encodeURIComponent(currentPath + window.location.search);
  window.location.href = `/login?expired=1&redirect=${returnUrl}`;
}

function parseErrorMessage(data: unknown): string {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (obj.detail && typeof obj.detail === "string") return obj.detail;
    if (obj.message && typeof obj.message === "string") return obj.message;
    if (obj.error) return parseErrorMessage(obj.error);

    // Parse serializer field errors object: { field: ["error message"] }
    const parts: string[] = [];
    for (const [key, val] of Object.entries(obj)) {
      const prefix = key === "non_field_errors" ? "" : `${key}: `;
      if (Array.isArray(val)) {
        parts.push(`${prefix}${val.join(", ")}`);
      } else if (typeof val === "string") {
        parts.push(`${prefix}${val}`);
      } else if (val && typeof val === "object") {
        parts.push(`${prefix}${parseErrorMessage(val)}`);
      }
    }
    if (parts.length > 0) return parts.join(" | ");
  }
  return "";
}

/**
 * Asynchronously revalidates stale cache in the background.
 */
function revalidateInBackground(
  cacheKey: string,
  url: string,
  options: RequestOptions,
  headers: Record<string, string>,
) {
  if (inFlightRequests.has(cacheKey)) return;

  const promise = (async () => {
    try {
      const response = await fetch(url, { ...options, headers });
      if (response.status === 401) {
        handleUnauthorizedSession(url);
        return;
      }
      if (!response.ok) return;
      const data =
        response.status === 204 ? {} : await response.json().catch(() => null);
      if (data !== null) {
        apiCache.set(cacheKey, { data, timestamp: Date.now() });
        for (const sub of subscribers) {
          sub(cacheKey, data);
        }
      }
    } catch {
      // Background revalidation silently fails; preserves stale data
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, promise);
}

/**
 * Universal API Client with automatic JSON parsing, Token Authorization,
 * and Stale-While-Revalidate (SWR) in-memory caching for GET requests.
 */
export async function apiClient<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const url = endpoint.startsWith("http") ? endpoint : getApiUrl(endpoint);
  const method = (options.method || "GET").toUpperCase();
  const isGet = method === "GET";
  const cacheKey = `${method}:${url}`;

  const maxAge = options.maxAge ?? DEFAULT_MAX_AGE;
  const staleAge = options.staleAge ?? DEFAULT_STALE_AGE;

  const storedToken =
    options.token !== undefined
      ? options.token
      : localStorage.getItem("token") || localStorage.getItem("auth_token");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (storedToken) {
    headers["Authorization"] = `Token ${storedToken}`;
  }

  // 1. SWR Cache check for GET requests
  if (isGet && !options.bypassCache) {
    const cached = apiCache.get(cacheKey);
    if (cached) {
      const age = Date.now() - cached.timestamp;
      if (age < maxAge) {
        // Completely fresh response
        return cached.data as T;
      }
      if (age < staleAge) {
        // Stale-While-Revalidate: Return stale data instantly, revalidate in background
        revalidateInBackground(cacheKey, url, options, headers);
        return cached.data as T;
      }
      // Expired: delete and fall through to fresh fetch
      apiCache.delete(cacheKey);
    }

    // Deduplicate simultaneous in-flight GET requests
    if (inFlightRequests.has(cacheKey)) {
      return (await inFlightRequests.get(cacheKey)) as T;
    }
  }

  // 2. Network execution with deduplication tracking
  const executeFetch = async (): Promise<T> => {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Mutations invalidate relevant GET cache immediately
    if (!isGet) {
      clearApiCache();
    }

    if (response.status === 204) {
      return {} as T;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (options.silentStatusCodes?.includes(response.status)) {
        return null as T;
      }
      if (response.status === 401) {
        handleUnauthorizedSession(url);
      }
      const parsed = parseErrorMessage(data);
      const errorMsg =
        parsed || `HTTP Error ${response.status}: ${response.statusText}`;
      throw new ApiError(errorMsg, response.status, data);
    }

    // Cache successful GET requests
    if (isGet && !options.bypassCache && data !== null) {
      apiCache.set(cacheKey, { data, timestamp: Date.now() });
    }

    return data as T;
  };

  if (isGet && !options.bypassCache) {
    const reqPromise = executeFetch().finally(() => {
      inFlightRequests.delete(cacheKey);
    });
    inFlightRequests.set(cacheKey, reqPromise);
    return (await reqPromise) as T;
  }

  return await executeFetch();
}

export { API_BASE_URL, API_ENDPOINTS, getApiUrl };
