import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Linking, Platform, StyleSheet, Text, View } from "react-native";

import { submitFeedback } from "../api/feedback";
import { config } from "../config";
import { useAuth } from "../auth/AuthContext";
import { BottomSheet } from "../ui/BottomSheet";
import { PrimaryButton, SecondaryButton } from "../ui/PrimaryButton";
import { TextField } from "../ui/TextField";

type Step = "intro" | "feedback" | "store" | "none";

export function OnboardingFlow() {
  const { state } = useAuth();
  const session = state.status === "authenticated" ? state.session : null;

  const [step, setStep] = useState<Step>("none");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const shownKey = useMemo(() => {
    if (!session?.user?.id) return null;
    return `onboarding.shown.v1.${session.user.id}`;
  }, [session?.user?.id]);

  const startedForUser = useRef<string | null>(null);

  useEffect(() => {
    if (!session?.user?.id || !shownKey) {
      setStep("none");
      return;
    }

    if (startedForUser.current === session.user.id) return;
    startedForUser.current = session.user.id;

    let cancelled = false;
    (async () => {
      const shown = await AsyncStorage.getItem(shownKey);
      if (cancelled) return;
      if (shown) return;
      await AsyncStorage.setItem(shownKey, "1");
      if (cancelled) return;
      setStep("intro");
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, shownKey]);

  const dismissAll = () => {
    if (submitting) return;
    setStep("none");
    setSubmitError(null);
  };

  if (!session) return null;

  const storeUrl = Platform.OS === "ios" ? config.appStoreUrl : config.playStoreUrl;

  return (
    <>
      <BottomSheet
        visible={step === "intro"}
        onDismiss={dismissAll}
        dismissable
        header={<RizonLogo />}
        title="Enjoying Rizon so far?"
        subtitle="Your feedback helps us build a better money experience."
        footer={
          <View style={styles.row}>
            <SecondaryButton
              label="Not yet"
              onPress={() => {
                setStep("feedback");
              }}
              style={styles.flex}
            />
            <PrimaryButton
              label="Yes, loving it"
              onPress={() => {
                setStep("store");
              }}
              style={styles.flex}
            />
          </View>
        }
      >
        <View />
      </BottomSheet>

      <BottomSheet
        visible={step === "feedback"}
        onDismiss={dismissAll}
        dismissable={!submitting}
        title="Help us improve Rizon"
        subtitle="Tell us what didn’t feel right, we read every message."
        footer={
          <View style={styles.footer}>
            {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}
            <PrimaryButton
              label={submitting ? "Sending…" : "Send feedback"}
              disabled={submitting || feedback.trim().length === 0}
              onPress={async () => {
                if (submitting) return;
                setSubmitError(null);
                setSubmitting(true);
                try {
                  await submitFeedback({ token: session.token, message: feedback.trim() });
                  setSubmitting(false);
                  setStep("store");
                } catch (e: any) {
                  const code = typeof e?.code === "string" ? e.code : "unknown_error";
                  setSubmitError(code);
                  setSubmitting(false);
                }
              }}
            />
          </View>
        }
      >
        <TextField
          value={feedback}
          onChangeText={setFeedback}
          placeholder="Type your feedback here…"
          multiline
          style={styles.textArea}
          editable={!submitting}
        />
      </BottomSheet>

      <BottomSheet
        visible={step === "store"}
        onDismiss={dismissAll}
        dismissable={!submitting}
        header={<StoreLogo />}
        title="Got a minute to help us grow?"
        subtitle="It takes less than a minute and helps us a lot."
        footer={
          <View style={styles.footer}>
            <PrimaryButton
              label="Leave a review"
              onPress={() => {
                void Linking.openURL(storeUrl);
                setStep("none");
              }}
            />
            <SecondaryButton
              label="Not now"
              onPress={() => {
                setStep("none");
              }}
              style={{ marginTop: 10 }}
            />
          </View>
        }
      >
        <View />
      </BottomSheet>
    </>
  );
}

function RizonLogo() {
  return (
    <View style={styles.rizonLogo}>
      <Text style={styles.rizonLogoText}>RIZON</Text>
    </View>
  );
}

function StoreLogo() {
  return (
    <View style={styles.storeLogo}>
      <Text style={styles.storeLogoStar}>✦</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  flex: { flex: 1 },
  rizonLogo: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: "#F3FF00",
    alignItems: "center",
    justifyContent: "center",
  },
  rizonLogoText: {
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 0.8,
    color: "#0B0B0B",
  },
  storeLogo: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: "#114CBE",
    alignItems: "center",
    justifyContent: "center",
  },
  storeLogoStar: {
    fontSize: 40,
    lineHeight: 40,
    color: "#E9EEF9",
  },
  textArea: {
    height: 120,
    textAlignVertical: "top",
    paddingTop: 10,
  },
  footer: { gap: 10 },
  errorText: { color: "#B00020" },
});
