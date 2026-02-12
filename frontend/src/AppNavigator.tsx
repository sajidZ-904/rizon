import * as ExpoLinking from "expo-linking";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAuth } from "./auth/AuthContext";
import { HomeScreen } from "./screens/HomeScreen";
import { LoginScreen } from "./screens/LoginScreen";

type RootStackParamList = {
  Login: undefined;
  Home: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator(props: { children?: React.ReactNode }) {
  const { state } = useAuth();

  return (
    <NavigationContainer
      linking={{
        prefixes: [ExpoLinking.createURL("/"), "rizon://"],
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {state.status === "authenticated" ? (
          <Stack.Screen name="Home" component={HomeScreen} />
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
      {props.children}
    </NavigationContainer>
  );
}

