import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { api, setAuthToken } from "./src/api";
import { colors, gradients, radius, shadow, typography } from "./src/theme";
import { AuthScreen } from "./src/screens/AuthScreen";
import { FeedScreen } from "./src/screens/FeedScreen";
import { UploadScreen } from "./src/screens/UploadScreen";
import { QuestionsScreen } from "./src/screens/QuestionsScreen";
import { RequestsScreen } from "./src/screens/RequestsScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { SavedScreen } from "./src/screens/SavedScreen";

// L'upload e il tab centrale: viene reso come pulsante in rilievo (FAB).
const tabs = [
  { key: "feed", label: "Feed", icon: "play", iconOutline: "play-outline" },
  { key: "requests", label: "Richieste", icon: "help-buoy", iconOutline: "help-buoy-outline" },
  { key: "upload", label: "Carica", icon: "add", center: true },
  { key: "saved", label: "Salvati", icon: "bookmark", iconOutline: "bookmark-outline" },
  { key: "profile", label: "Profilo", icon: "person", iconOutline: "person-outline" },
];

function Shell() {
  const insets = useSafeAreaInsets();
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("feed");
  const [selectedVideo, setSelectedVideo] = useState(null);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  const screen = useMemo(() => {
    if (!token) return <AuthScreen onAuth={(nextToken, nextUser) => { setToken(nextToken); setUser(nextUser); }} />;
    if (selectedVideo) return <QuestionsScreen video={selectedVideo} onBack={() => setSelectedVideo(null)} />;
    if (tab === "upload") return <UploadScreen onUploaded={() => setTab("feed")} />;
    if (tab === "requests") return <RequestsScreen />;
    if (tab === "saved") return <SavedScreen onOpenQuestions={setSelectedVideo} />;
    if (tab === "profile") return <ProfileScreen user={user} onLogout={() => { setToken(null); setUser(null); setTab("feed"); }} />;
    return <FeedScreen />;
  }, [tab, token, user, selectedVideo]);

  const isFeed = Boolean(token) && !selectedVideo && tab === "feed";

  return (
    <View style={styles.shell}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {isFeed ? (
        screen
      ) : (
        <View style={[styles.content, { paddingTop: token ? insets.top : 0 }]}>{screen}</View>
      )}

      {token ? (
        <View style={[styles.nav, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <View style={styles.navInner}>
            {tabs.map((item) => {
              const focused = tab === item.key && !selectedVideo;
              if (item.center) {
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => { setSelectedVideo(null); setTab(item.key); }}
                    style={({ pressed }) => [styles.fabWrap, pressed && { transform: [{ scale: 0.94 }] }]}
                  >
                    <LinearGradient
                      colors={gradients.accent}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.fab, shadow.accent]}
                    >
                      <Ionicons name={item.icon} size={28} color={colors.onAccent} />
                    </LinearGradient>
                  </Pressable>
                );
              }
              return (
                <Pressable
                  key={item.key}
                  style={styles.navItem}
                  onPress={() => { setSelectedVideo(null); setTab(item.key); }}
                >
                  <Ionicons
                    name={focused ? item.icon : item.iconOutline}
                    size={23}
                    color={focused ? colors.accent : colors.textMuted}
                  />
                  <Text style={[styles.navLabel, focused && styles.navLabelActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1 },
  nav: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.glass,
    borderTopWidth: 1,
    borderColor: colors.hairline,
  },
  navInner: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 6,
  },
  navItem: { alignItems: "center", justifyContent: "center", gap: 3, width: 64 },
  navLabel: { color: colors.textMuted, ...typography.caption, fontSize: 11 },
  navLabelActive: { color: colors.accent, fontWeight: "800" },
  fabWrap: { width: 64, alignItems: "center", justifyContent: "center" },
  fab: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -22,
    borderWidth: 3,
    borderColor: colors.bg,
  },
});
