import React from "react";
import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";

export function PrimaryButton(props: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={({ pressed }) => [
        styles.button,
        props.disabled ? styles.disabled : null,
        pressed && !props.disabled ? styles.pressed : null,
        props.style,
      ]}
    >
      <Text style={styles.label}>{props.label}</Text>
    </Pressable>
  );
}

export function SecondaryButton(props: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={({ pressed }) => [
        styles.secondary,
        props.disabled ? styles.disabled : null,
        pressed && !props.disabled ? styles.pressed : null,
        props.style,
      ]}
    >
      <Text style={styles.secondaryLabel}>{props.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 44,
    borderRadius: 22,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  label: { color: "white", fontSize: 16, fontWeight: "600" },
  secondary: {
    height: 44,
    borderRadius: 22,
    backgroundColor: "white",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#CCCCCC",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  secondaryLabel: { color: "#111111", fontSize: 16, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
});

