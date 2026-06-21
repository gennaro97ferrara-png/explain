import React, { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { api } from "../api";
import { Avatar, Button, Card, EmptyState, Field, ScreenHeader } from "../components";
import { colors, spacing, typography } from "../theme";

export function QuestionsScreen({ video, onBack }) {
  const [questions, setQuestions] = useState([]);
  const [question, setQuestion] = useState("Puoi fare un esempio?");

  async function refresh() {
    const data = await api.questions(video.id);
    setQuestions(data.questions);
  }

  useEffect(() => {
    refresh().catch(() => setQuestions([]));
  }, [video.id]);

  async function ask() {
    await api.ask(video.id, question);
    setQuestion("");
    refresh();
  }

  return (
    <View style={styles.wrap}>
      <ScreenHeader title="Domande" action={<Button label="Indietro" icon="chevron-back" tone="ghost" size="sm" onPress={onBack} />} />

      <View style={styles.videoCard}>
        <Text style={styles.videoLabel}>SPIEGAZIONE</Text>
        <Text style={styles.videoTitle}>{video.title}</Text>
      </View>

      <View style={styles.composer}>
        <Field value={question} onChangeText={setQuestion} placeholder="Scrivi una domanda pertinente (con ?)" />
        <Button label="Invia domanda" icon="send" onPress={ask} disabled={!question.includes("?")} />
      </View>

      <FlatList
        data={questions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title="Nessuna domanda" text="Fai la prima domanda costruttiva su questa spiegazione." />}
        renderItem={({ item }) => (
          <Card style={styles.row}>
            <Avatar name={item.username} size={38} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.question}>{item.question}</Text>
              <Text style={styles.meta}>@{item.username}</Text>
            </View>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  videoCard: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.accentSoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(246,196,69,0.25)",
  },
  videoLabel: { color: colors.accent, ...typography.overline },
  videoTitle: { color: colors.text, ...typography.title, fontSize: 16, lineHeight: 22, marginTop: 4 },
  composer: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  list: { padding: spacing.xl, paddingBottom: 120, gap: spacing.md },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  question: { color: colors.text, ...typography.body, fontSize: 15, lineHeight: 21 },
  meta: { color: colors.textMuted, ...typography.caption },
});
