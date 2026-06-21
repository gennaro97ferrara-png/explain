import React, { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../api";
import { Avatar, Badge, Button, Card, ScreenHeader, SectionLabel } from "../components";
import { colors, radius, spacing, typography } from "../theme";

function StatTile({ icon, label, value }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={18} color={colors.accent} />
      <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function ProfileScreen({ user, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [videos, setVideos] = useState([]);
  const [premium, setPremium] = useState(null);
  const [wallet, setWallet] = useState(null);

  useEffect(() => {
    api.profile(user.username).then((data) => setProfile(data.profile)).catch(() => {});
    api.profileVideos(user.username).then((data) => setVideos(data.videos)).catch(() => {});
    api.premium().then(setPremium).catch(() => {});
    api.wallet().then(setWallet).catch(() => {});
  }, [user.username]);

  const money = (v) => `${Number(v || 0).toFixed(2)} EUR`;
  const categories = profile?.categories || [];

  return (
    <View style={styles.wrap}>
      <ScreenHeader
        title="Profilo"
        action={<Button label="Esci" icon="log-out-outline" tone="ghost" size="sm" onPress={onLogout} />}
      />

      <FlatList
        data={videos}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: spacing.lg, marginBottom: spacing.lg }}>
            <Card style={{ alignItems: "center", gap: spacing.sm }}>
              <Avatar name={profile?.display_name || user.display_name} size={72} />
              <Text style={styles.name}>{profile?.display_name || user.display_name}</Text>
              <Text style={styles.username}>@{user.username}</Text>
              <Text style={styles.bio}>{profile?.bio || "Profilo Explain essenziale."}</Text>
              <Badge label={`Piano: ${premium?.subscription?.plan || "free"}`} tone="info" icon="star" />
            </Card>

            <View style={styles.statRow}>
              <StatTile icon="wallet-outline" label="Wallet" value={money(wallet?.wallet?.balance_amount)} />
              <StatTile icon="cash-outline" label="Disponibile" value={money(wallet?.creator_balance?.available_amount)} />
              <StatTile icon="trending-up" label="Lifetime" value={money(wallet?.creator_balance?.lifetime_earned_amount)} />
            </View>

            {categories.length ? (
              <View>
                <SectionLabel>Categorie</SectionLabel>
                <View style={styles.chipRow}>
                  {categories.map((c) => (
                    <Badge key={c} label={c} tone="accent" />
                  ))}
                </View>
              </View>
            ) : null}

            <SectionLabel>Le tue spiegazioni</SectionLabel>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>Non hai ancora pubblicato spiegazioni.</Text>}
        renderItem={({ item }) => (
          <Card style={styles.videoCard}>
            <View style={styles.videoThumb}>
              <Ionicons name="play" size={18} color={colors.accent} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.videoTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.meta}>{item.category}</Text>
            </View>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.xl, paddingBottom: 120 },
  name: { color: colors.text, ...typography.h2, marginTop: spacing.xs },
  username: { color: colors.accent, ...typography.title, fontSize: 14 },
  bio: { color: colors.textSecondary, ...typography.body, textAlign: "center", lineHeight: 21, marginTop: 4 },

  statRow: { flexDirection: "row", gap: spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  statValue: { color: colors.text, ...typography.title, fontSize: 15 },
  statLabel: { color: colors.textMuted, ...typography.caption, fontSize: 11 },

  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },

  videoCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.md },
  videoThumb: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  videoTitle: { color: colors.text, ...typography.title, fontSize: 15, lineHeight: 20 },
  meta: { color: colors.textMuted, ...typography.caption },
  empty: { color: colors.textMuted, ...typography.body, textAlign: "center", paddingVertical: spacing.lg },
});
