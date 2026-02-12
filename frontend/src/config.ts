import * as ExpoLinking from "expo-linking";
import { Platform } from "react-native";

function resolveApiBaseUrl() {
  const explicit = process.env.EXPO_PUBLIC_API_BASE_URL;
  const base = explicit ?? "http://localhost:8080";
  if (Platform.OS === "web") return base;

  const isLocalhost =
    base.includes("://localhost") || base.includes("://127.0.0.1") || base.includes("://0.0.0.0");
  if (!isLocalhost) return base;

  try {
    const expoUrl = ExpoLinking.createURL("/");
    const u = new URL(expoUrl);
    if (!u.hostname) return base;
    return `http://${u.hostname}:8080`;
  } catch {
    return base;
  }
}

export const config = {
  apiBaseUrl: resolveApiBaseUrl(),
  appScheme: process.env.EXPO_PUBLIC_APP_SCHEME ?? "rizon",
  appStoreUrl: process.env.EXPO_PUBLIC_APP_STORE_URL ?? "https://apps.apple.com/app/id0000000000",
  playStoreUrl:
    process.env.EXPO_PUBLIC_PLAY_STORE_URL ??
    "https://play.google.com/store/apps/details?id=com.example.rizon",
};
