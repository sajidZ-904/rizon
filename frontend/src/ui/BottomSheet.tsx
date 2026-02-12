import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";

export function BottomSheet(props: {
  visible: boolean;
  header?: React.ReactNode;
  title?: string;
  subtitle?: string;
  dismissable?: boolean;
  onDismiss: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  sheetStyle?: ViewStyle;
}) {
  const dismissable = props.dismissable ?? true;
  const translateY = useRef(new Animated.Value(24)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!props.visible) return;
    opacity.setValue(0);
    translateY.setValue(24);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [props.visible, opacity, translateY]);

  return (
    <Modal transparent visible={props.visible} animationType="none" onRequestClose={props.onDismiss}>
      <Animated.View style={[styles.overlay, { opacity }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissable ? props.onDismiss : undefined}
        />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }, props.sheetStyle]}>
          <View style={styles.handle} />
          {props.header ? <View style={styles.header}>{props.header}</View> : null}
          {props.title ? <Text style={styles.title}>{props.title}</Text> : null}
          {props.subtitle ? <Text style={styles.subtitle}>{props.subtitle}</Text> : null}
          <View style={styles.body}>{props.children}</View>
          {props.footer ? <View style={styles.footer}>{props.footer}</View> : null}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "white",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 12,
    paddingBottom: 18,
    paddingHorizontal: 18,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#D0D0D0",
    alignSelf: "center",
    marginBottom: 14,
  },
  header: { alignItems: "center", marginBottom: 14 },
  title: { fontSize: 18, fontWeight: "700", color: "#111111", textAlign: "center" },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: "#6A6A6A",
    textAlign: "center",
  },
  body: { marginTop: 16 },
  footer: { marginTop: 16 },
});
