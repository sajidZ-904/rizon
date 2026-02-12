import { apiFetch } from "./http";

export async function submitFeedback(opts: { token: string; message: string }) {
  return apiFetch<{ ok: boolean }>(`/v1/feedback`, {
    method: "POST",
    token: opts.token,
    body: { message: opts.message },
  });
}

