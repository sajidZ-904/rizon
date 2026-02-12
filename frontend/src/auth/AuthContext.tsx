import * as ExpoLinking from "expo-linking";
import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Linking } from "react-native";

import { apiFetch } from "../api/http";
import { deleteSecureItem, getSecureJSON, setSecureJSON } from "../storage/secureJson";
import type { AuthSession, AuthUser } from "./types";

type AuthState =
  | { status: "loading"; session: null }
  | { status: "anonymous"; session: null }
  | { status: "authenticated"; session: AuthSession };

type AuthContextValue = {
  state: AuthState;
  requestLoginLink: (
    email: string,
  ) => Promise<{ devLoginLink?: string; emailSent?: boolean; emailError?: string }>;
  consumeLoginLink: (token: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const SESSION_KEY = "auth.session.v1";

export function AuthProvider(props: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading", session: null });
  const consumeInFlight = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await getSecureJSON<AuthSession>(SESSION_KEY);
      if (cancelled) return;
      if (session?.token && session?.user?.id) {
        setState({ status: "authenticated", session });
      } else {
        setState({ status: "anonymous", session: null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const requestLoginLink = useCallback(async (email: string) => {
    const controller = new AbortController();
    const timeoutMs = 12000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await apiFetch<{
        ok: boolean;
        devLoginLink?: string;
        emailSent?: boolean;
        emailError?: string;
      }>("/v1/auth/request-link", {
        method: "POST",
        body: { email, redirectUrl: ExpoLinking.createURL("auth") },
        signal: controller.signal,
      });
      return { devLoginLink: res.devLoginLink, emailSent: res.emailSent, emailError: res.emailError };
    } finally {
      clearTimeout(timeout);
    }
  }, []);

  const consumeLoginLink = useCallback(async (token: string) => {
    if (consumeInFlight.current) return consumeInFlight.current;
    const p = (async () => {
      const res = await apiFetch<{ token: string; user: AuthUser }>(
        `/v1/auth/consume-link?token=${encodeURIComponent(token)}`,
        { method: "GET" },
      );
      const session: AuthSession = { token: res.token, user: res.user };
      await setSecureJSON(SESSION_KEY, session);
      setState({ status: "authenticated", session });
    })().finally(() => {
      consumeInFlight.current = null;
    });
    consumeInFlight.current = p;
    return p;
  }, []);

  const logout = useCallback(async () => {
    await deleteSecureItem(SESSION_KEY);
    setState({ status: "anonymous", session: null });
  }, []);

  useDeepLinkAuth({ onToken: consumeLoginLink, enabled: state.status !== "loading" });

  const value = useMemo<AuthContextValue>(
    () => ({ state, requestLoginLink, consumeLoginLink, logout }),
    [state, requestLoginLink, consumeLoginLink, logout],
  );

  return <AuthContext.Provider value={value}>{props.children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("AuthProvider missing");
  return ctx;
}

function useDeepLinkAuth(opts: { enabled: boolean; onToken: (token: string) => Promise<void> }) {
  const onTokenRef = useRef(opts.onToken);
  onTokenRef.current = opts.onToken;

  const handleUrl = useCallback(async (url: string | null) => {
    if (!url) return;
    const parsed = ExpoLinking.parse(url);
    const token = typeof parsed.queryParams?.token === "string" ? parsed.queryParams.token : null;
    if (!token) return;
    try {
      await onTokenRef.current(token);
    } catch {
    }
  }, []);

  useEffect(() => {
    if (!opts.enabled) return;
    let mounted = true;
    (async () => {
      const url = await Linking.getInitialURL();
      if (!mounted) return;
      await handleUrl(url);
    })();
    const sub = Linking.addEventListener("url", (e) => {
      void handleUrl(e.url);
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, [opts.enabled, handleUrl]);
}
