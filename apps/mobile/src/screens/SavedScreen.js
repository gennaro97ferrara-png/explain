import React, { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { Avatar, Badge, Card, EmptyState, ScreenHeader } from "../components";
import { colors, spacing, typography } from "../theme";

export function SavedScreen({ onOpenQuestions }) {
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    api.saved().then((data) => setVideos(data.videos)).catch(() => setVideos([]));
  }, []);

  return (
    <View style={styles.wrap}>
      <ScreenHeader title="Salvati" subtitle="La tua libreria di spiegazioni" />
      {!videos.length ? (
        <EmptyState icon="bookmark-outline" title="Ancora nulla di salvato" text="Salva le spiegazioni che vuoi rivedere. Restano qui, senza metriche vanity." />
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Card onPress={() => onOpenQuestions(item)} style={styles.card}>
              <Avatar name={item.username} size={42} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.meta}>@{item.username}</Text>
                  <Badge label={item.category} tone="accent" />
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Card>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.xl, paddingBottom: 120, gap: spacing.md },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { color: colors.text, ...typography.title, lineHeight: 21 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  meta: { color: colors.textMuted, ...typography.caption },
});
