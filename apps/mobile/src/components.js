import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, gradients, radius, shadow, spacing, typography } from "./theme";

export function ScreenHeader({ title, subtitle, action }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export function Button({ label, onPress, tone = "primary", icon, disabled, loading, size = "md", style }) {
  const isPrimary = tone === "primary";
  const small = size === "sm";
  const content = (
    <View style={styles.btnRow}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.onAccent : colors.text} />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={small ? 16 : 18}
              color={isPrimary ? colors.onAccent : tone === "danger" ? colors.danger : colors.text}
            />
          ) : null}
          <Text
            style={[
              styles.btnText,
              small && { fontSize: 14 },
              tone === "ghost" && styles.ghostText,
              tone === "danger" && styles.dangerText,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btnBase,
        small && styles.btnSmall,
        isPrimary && shadow.accent,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {isPrimary ? (
        <LinearGradient colors={gradients.accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btnFill}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.btnFill, tone === "ghost" && styles.ghost, tone === "danger" && styles.dangerGhost]}>
          {content}
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, style, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.fieldWrap}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        onFocus={(e) => {
          setFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          props.onBlur?.(e);
        }}
        style={[styles.field, props.multiline && styles.multiline, focused && styles.fieldFocused, style]}
        {...props}
      />
    </View>
  );
}

export function Card({ children, onPress, style }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, shadow.card, pressed && styles.pressed, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, shadow.card, style]}>{children}</View>;
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = "neutral", icon }) {
  const map = {
    neutral: colors.textSecondary,
    accent: colors.accent,
    success: colors.success,
    danger: colors.danger,
    info: colors.info,
  };
  const color = map[tone] || colors.textSecondary;
  return (
    <View style={[styles.badge, { borderColor: color + "55", backgroundColor: color + "1A" }]}>
      {icon ? <Ionicons name={icon} size={12} color={color} /> : null}
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function Avatar({ name, size = 44 }) {
  const initials = (name || "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <LinearGradient
      colors={gradients.accent}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{initials}</Text>
    </LinearGradient>
  );
}

export function SectionLabel({ children }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function Divider({ style }) {
  return <View style={[styles.divider, style]} />;
}

export function EmptyState({ icon = "sparkles-outline", title, text }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={30} color={colors.accent} />
      </View>
      {title ? <Text style={styles.emptyTitle}>{title}</Text> : null}
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  title: { color: colors.text, ...typography.h1 },
  subtitle: { color: colors.textMuted, ...typography.caption, marginTop: 3 },

  btnBase: { borderRadius: radius.md, overflow: "hidden", minHeight: 52 },
  btnSmall: { minHeight: 40, borderRadius: radius.sm },
  btnFill: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  btnRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  btnText: { color: colors.onAccent, fontSize: 16, fontWeight: "800", letterSpacing: 0.2 },
  ghost: { backgroundColor: colors.surfaceStrong, borderWidth: 1, borderColor: colors.border },
  ghostText: { color: colors.text },
  dangerGhost: { backgroundColor: "rgba(251,111,111,0.12)", borderWidth: 1, borderColor: "rgba(251,111,111,0.4)" },
  dangerText: { color: colors.danger },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },

  fieldWrap: { marginBottom: spacing.md },
  fieldLabel: { color: colors.textSecondary, ...typography.label, marginBottom: spacing.xs, marginLeft: 2 },
  field: {
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
  },
  fieldFocused: { borderColor: colors.accent, backgroundColor: colors.surface },
  multiline: { minHeight: 104, paddingTop: spacing.md, textAlignVertical: "top" },

  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },

  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceMuted,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.textSecondary, ...typography.caption },
  chipTextActive: { color: colors.onAccent, fontWeight: "800" },

  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
  badgeText: { ...typography.caption, fontWeight: "800" },

  avatar: { alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.onAccent, fontWeight: "900" },

  sectionLabel: { color: colors.textMuted, ...typography.overline, marginBottom: spacing.sm },
  divider: { height: 1, backgroundColor: colors.hairline },

  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xxl, gap: spacing.md },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.xl,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { color: colors.text, ...typography.h2, textAlign: "center" },
  emptyText: { color: colors.textMuted, ...typography.body, textAlign: "center", lineHeight: 22, maxWidth: 300 },
});
