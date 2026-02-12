import "react-native-gesture-handler";

import { StatusBar } from "expo-status-bar";
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AppNavigator } from "./src/AppNavigator";
import { AuthProvider } from "./src/auth/AuthContext";
import { OnboardingFlow } from "./src/onboarding/OnboardingFlow";

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <AppNavigator>
          <OnboardingFlow />
        </AppNavigator>
        <StatusBar style="auto" />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
