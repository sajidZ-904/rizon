import React from "react";
import { SafeAreaView, StyleSheet, Text, View } from "react-native";

import { useAuth } from "../auth/AuthContext";
import { SecondaryButton } from "../ui/PrimaryButton";

export function HomeScreen() {
  const { state, logout } = useAuth();
  const userEmail = state.status === "authenticated" ? state.session.user.email : "";

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.subtitle}>{userEmail}</Text>
        <SecondaryButton label="Log out" onPress={() => void logout()} style={styles.button} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "white" },
  container: { flex: 1, paddingHorizontal: 18, paddingTop: 24 },
  title: { fontSize: 28, fontWeight: "800", color: "#111111" },
  subtitle: { marginTop: 8, color: "#6A6A6A" },
  button: { marginTop: 24 },
});

