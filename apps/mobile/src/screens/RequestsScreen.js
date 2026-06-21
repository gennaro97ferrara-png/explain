import React, { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { Badge, Button, Card, EmptyState, Field, ScreenHeader } from "../components";
import { colors, radius, spacing, typography } from "../theme";

const statusTone = { open: "info", answered: "success", closed: "neutral" };

export function RequestsScreen() {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("Spiegatemi ");
  const [category, setCategory] = useState("Economia");

  async function refresh() {
    const data = await api.requests();
    setItems(data.requests);
  }

  useEffect(() => {
    refresh().catch(() => setItems([]));
  }, []);

  async function create() {
    await api.createRequest({ title, category, description: "" });
    setTitle("Spiegatemi ");
    refresh();
  }

  return (
    <View style={styles.wrap}>
      <ScreenHeader title="Richieste" subtitle="Chiedi alla community di spiegare" />

      <View style={styles.composer}>
        <Field value={title} onChangeText={setTitle} placeholder="Spiegatemi..." />
        <Field value={category} onChangeText={setCategory} placeholder="Categoria" />
        <Button
          label="Crea richiesta"
          icon="add-circle"
          disabled={!title.toLowerCase().startsWith("spiegatemi")}
          onPress={create}
        />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="help-buoy-outline" title="Nessuna richiesta" text="Sii il primo a chiedere una spiegazione su un tema che ti incuriosisce." />}
        renderItem={({ item }) => (
          <Card style={{ gap: spacing.md }}>
            <Text style={styles.title}>{item.title}</Text>
            <View style={styles.metaRow}>
              <Badge label={item.category} tone="accent" />
              <Badge label={item.status} tone={statusTone[item.status] || "neutral"} />
            </View>
            <Pressable style={styles.vote} onPress={async () => { await api.voteRequest(item.id); refresh(); }}>
              <Ionicons name="arrow-up-circle" size={18} color={colors.accent} />
              <Text style={styles.voteText}>{item.vote_count} voti</Text>
            </Pressable>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  composer: { paddingHorizontal: spacing.xl, gap: spacing.sm },
  list: { padding: spacing.xl, paddingBottom: 120, gap: spacing.md },
  title: { color: colors.text, ...typography.h2, fontSize: 18, lineHeight: 24 },
  metaRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  vote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignSelf: "flex-start",
  },
  voteText: { color: colors.accent, fontWeight: "800", fontSize: 14 },
});
