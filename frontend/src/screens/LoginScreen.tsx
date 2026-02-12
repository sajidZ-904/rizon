import * as ExpoLinking from "expo-linking";
import React, { useMemo, useState } from "react";
import { Linking, Platform, SafeAreaView, StyleSheet, Text, View } from "react-native";

import { useAuth } from "../auth/AuthContext";
import { PrimaryButton, SecondaryButton } from "../ui/PrimaryButton";
import { TextField } from "../ui/TextField";

export function LoginScreen() {
  const { requestLoginLink, consumeLoginLink } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devLoginLink, setDevLoginLink] = useState<string | null>(null);

  const emailClean = useMemo(() => email.trim(), [email]);

  const onSend = async () => {
    if (submitting) return;
    setError(null);
    setDevLoginLink(null);
    setSubmitting(true);
    try {
      const res = await requestLoginLink(emailClean);
      setDevLoginLink(res.devLoginLink ?? null);
      if (res.emailSent === false) {
        setError(res.emailError ? `email_send_error (${res.emailError})` : "email_send_error");
      }
    } catch (e: any) {
      const code = typeof e?.code === "string" ? e.code : "unknown_error";
      const message = typeof e?.message === "string" ? e.message : null;
      setError(message ? `${code} (${message})` : code);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Email Login</Text>
        <Text style={styles.subtitle}>Enter your email and we’ll send a login link.</Text>

        <View style={styles.form}>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="you@example.com"
            returnKeyType="done"
          />

          {error ? <Text style={styles.error}>Error: {error}</Text> : null}

          <PrimaryButton
            label={submitting ? "Sending…" : "Send login link"}
            onPress={onSend}
            disabled={submitting || !emailClean}
            style={styles.button}
          />

          {devLoginLink ? (
            <View style={styles.devBox}>
              <Text style={styles.devTitle}>Dev link</Text>
              <Text style={styles.devLink} numberOfLines={2}>
                {devLoginLink}
              </Text>
              <SecondaryButton
                label="Open login link"
                onPress={async () => {
                  const parsed = ExpoLinking.parse(devLoginLink);
                  const token =
                    typeof parsed.queryParams?.token === "string" ? parsed.queryParams.token : null;
                  if (Platform.OS === "web" && token) {
                    await consumeLoginLink(token);
                    return;
                  }
                  await Linking.openURL(devLoginLink);
                }}
              />
            </View>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "white" },
  container: { flex: 1, paddingHorizontal: 18, paddingTop: 24 },
  title: { fontSize: 28, fontWeight: "800", color: "#111111" },
  subtitle: { marginTop: 8, color: "#6A6A6A" },
  form: { marginTop: 24, gap: 14 },
  button: { marginTop: 6 },
  error: { color: "#B00020" },
  devBox: {
    marginTop: 18,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#F5F5F5",
    gap: 10,
  },
  devTitle: { fontWeight: "700", color: "#111111" },
  devLink: { color: "#333333" },
});
