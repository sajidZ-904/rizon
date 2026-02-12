import { config } from "../config";

export type ApiError = {
  status: number;
  code: string;
  message?: string;
};

async function readJsonSafe(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  opts: {
    method?: "GET" | "POST";
    token?: string | null;
    body?: any;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const url = config.apiBaseUrl.replace(/\/$/, "") + path;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch (e: any) {
    const message = typeof e?.message === "string" ? e.message : "fetch_failed";
    const isAbort =
      e?.name === "AbortError" || (typeof message === "string" && message.toLowerCase().includes("abort"));
    throw { status: 0, code: isAbort ? "timeout" : "network_error", message } satisfies ApiError;
  }

  const data = await readJsonSafe(res);
  if (!res.ok) {
    const code = data?.error ? String(data.error) : "unknown_error";
    throw { status: res.status, code } satisfies ApiError;
  }
  return data as T;
}
