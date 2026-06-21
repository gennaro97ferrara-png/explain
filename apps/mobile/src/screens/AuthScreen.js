import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { Button, Field } from "../components";
import { colors, gradients, radius, shadow, spacing, typography } from "../theme";

export function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("arianna@example.com");
  const [password, setPassword] = useState("password123");
  const [username, setUsername] = useState("nuovo");
  const [displayName, setDisplayName] = useState("Nuovo Explainer");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    try {
      setError("");
      setLoading(true);
      const result =
        mode === "login"
          ? await api.login(email, password)
          : await api.register({ username, display_name: displayName, email, password });
      onAuth(result.token, result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["rgba(246,196,69,0.16)", "transparent"]}
        style={styles.glow}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <View style={styles.brandMark}>
            <LinearGradient colors={gradients.accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.logo, shadow.accent]}>
              <Ionicons name="bulb" size={34} color={colors.onAccent} />
            </LinearGradient>
          </View>
          <Text style={styles.brand}>Explain</Text>
          <Text style={styles.rule}>Se non spiega qualcosa, non appartiene a Explain.</Text>

          <View style={styles.segment}>
            {[
              ["login", "Accedi"],
              ["register", "Registrati"],
            ].map(([value, label]) => (
              <Pressable
                key={value}
                onPress={() => { setMode(value); setError(""); }}
                style={[styles.segmentItem, mode === value && styles.segmentItemActive]}
              >
                <Text style={[styles.segmentText, mode === value && styles.segmentTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.form}>
            {mode === "register" ? (
              <>
                <Field label="Username" value={username} onChangeText={setUsername} placeholder="es. arianna" autoCapitalize="none" />
                <Field label="Nome visualizzato" value={displayName} onChangeText={setDisplayName} placeholder="Come ti chiami" />
              </>
            ) : null}
            <Field label="Email" value={email} onChangeText={setEmail} placeholder="tu@email.com" autoCapitalize="none" keyboardType="email-address" />
            <Field label="Password" value={password} onChangeText={setPassword} placeholder="La tua password" secureTextEntry />
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={colors.danger} />
                <Text style={styles.error}>{error}</Text>
              </View>
            ) : null}
            <Button
              label={mode === "login" ? "Entra" : "Crea account"}
              icon={mode === "login" ? "arrow-forward" : "person-add"}
              loading={loading}
              onPress={submit}
            />
          </View>

          <Text style={styles.footnote}>
            Niente like, niente vanity metrics. Solo spiegazioni che valgono il tuo tempo.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  glow: { position: "absolute", top: 0, left: 0, right: 0, height: 360 },
  wrap: { flexGrow: 1, justifyContent: "center", padding: spacing.xxl, paddingBottom: spacing.xxxl },
  brandMark: { alignItems: "flex-start", marginBottom: spacing.lg },
  logo: { width: 72, height: 72, borderRadius: radius.xl, alignItems: "center", justifyContent: "center" },
  brand: { color: colors.text, fontSize: 44, fontWeight: "900", letterSpacing: -1 },
  rule: { color: colors.textSecondary, ...typography.body, fontSize: 16, marginTop: spacing.sm, marginBottom: spacing.xxl, lineHeight: 23 },

  segment: {
    flexDirection: "row",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xl,
  },
  segmentItem: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: radius.sm },
  segmentItemActive: { backgroundColor: colors.surfaceStrong },
  segmentText: { color: colors.textMuted, ...typography.title },
  segmentTextActive: { color: colors.text },

  form: { gap: 0 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: "rgba(251,111,111,0.1)",
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  error: { color: colors.danger, ...typography.caption, flex: 1 },
  footnote: { color: colors.textMuted, ...typography.caption, textAlign: "center", marginTop: spacing.xxl, lineHeight: 18 },
});
