import React from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";

export function TextField(
  props: TextInputProps & { label?: string; errorText?: string; containerTestID?: string },
) {
  return (
    <View style={styles.container} testID={props.containerTestID}>
      {props.label ? <Text style={styles.label}>{props.label}</Text> : null}
      <TextInput
        {...props}
        style={[styles.input, props.style]}
        placeholderTextColor="#8A8A8A"
      />
      {props.errorText ? <Text style={styles.error}>{props.errorText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%" },
  label: { fontSize: 14, color: "#111111", marginBottom: 8, fontWeight: "600" },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#D0D0D0",
    paddingHorizontal: 12,
    color: "#111111",
    backgroundColor: "white",
  },
  error: { marginTop: 8, color: "#B00020" },
});

