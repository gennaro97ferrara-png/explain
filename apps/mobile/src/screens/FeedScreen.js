import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Dimensions, FlatList, Image, Modal, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { api, mediaUrl } from "../api";
import { Avatar, Badge, EmptyState } from "../components";
import { colors, gradients, radius, shadow, spacing, typography } from "../theme";

const { height: WINDOW_H } = Dimensions.get("window");
// Render: quante clip montano la VideoView (attiva ± 1) per transizioni pulite.
const RENDER_RADIUS = 1;
// Buffer: restiamo leggeri. Solo il prossimo video va in pre-buffer, cosi non
// saturiamo banda e CPU (piu player in parallelo = scroll lento + load lento).
const BUFFER_AHEAD = 1;
const BUFFER_BEHIND = 1;
// Ricontrollo del feed per l'aggiornamento near-realtime.
const POLL_MS = 25000;

export function FeedScreen() {
  const insets = useSafeAreaInsets();
  const [videos, setVideos] = useState([]);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(0);
  // Altezza reale del viewport della lista: lo snap deve combaciare al pixel,
  // altrimenti ogni swipe innesca una correzione e lo scroll sembra "lento".
  const [itemH, setItemH] = useState(WINDOW_H);
  const [refreshing, setRefreshing] = useState(false);
  const [pending, setPending] = useState(null); // nuovo feed in attesa di applicazione
  const listRef = useRef(null);
  const activeRef = useRef(0); // indice attivo letto dai timer senza ricreare callback

  const loadFeed = useCallback(async () => {
    try {
      const data = await api.feed();
      return data.videos || [];
    } catch {
      return null;
    }
  }, []);

  // Caricamento iniziale.
  useEffect(() => {
    loadFeed().then((v) => v && setVideos(v));
  }, [loadFeed]);

  // Near-realtime: se sei in cima applico subito i nuovi video, altrimenti li
  // accumulo e mostro la pill "Nuovi video" per non strappare lo scroll a meta.
  useEffect(() => {
    const id = setInterval(async () => {
      const v = await loadFeed();
      if (!v || !v.length) return;
      setVideos((cur) => {
        const unchanged = cur.length === v.length && cur[0]?.id === v[0]?.id;
        if (unchanged) return cur;
        if (activeRef.current <= 0) {
          setPending(null);
          return v;
        }
        setPending(v);
        return cur;
      });
    }, POLL_MS);
    return () => clearInterval(id);
  }, [loadFeed]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    const v = await loadFeed();
    if (v) {
      setVideos(v);
      setPending(null);
    }
    setRefreshing(false);
  }, [loadFeed]);

  const applyPending = useCallback(() => {
    setVideos((cur) => pending || cur);
    setPending(null);
    setActive(0);
    activeRef.current = 0;
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [pending]);

  const onToggleMute = useCallback(() => setMuted((value) => !value), []);
  const onHold = useCallback((next) => setPaused(next), []);

  const onLayout = useCallback((e) => {
    const h = e.nativeEvent.layout.height;
    if (h) setItemH((prev) => (Math.abs(prev - h) > 1 ? h : prev));
  }, []);

  // Viewability: il video diventa "attivo" (e parte) solo quando occupa lo schermo.
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 80 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    const first = viewableItems[0];
    if (first?.index != null) {
      activeRef.current = first.index;
      setActive(first.index);
    }
  }).current;

  const getItemLayout = useCallback((_, index) => ({ length: itemH, offset: itemH * index, index }), [itemH]);

  const renderItem = useCallback(
    ({ item, index }) => {
      const dist = index - active; // > 0 = sotto l'attivo (in arrivo)
      return (
        <FeedItem
          video={item}
          height={itemH}
          isActive={active === index}
          shouldRender={Math.abs(dist) <= RENDER_RADIUS}
          shouldBuffer={dist >= -BUFFER_BEHIND && dist <= BUFFER_AHEAD}
          muted={muted}
          paused={paused}
          onToggleMute={onToggleMute}
          onHold={onHold}
        />
      );
    },
    [active, itemH, muted, paused, onToggleMute, onHold]
  );

  if (!videos.length) {
    return (
      <EmptyState
        icon="play-circle-outline"
        title="Il feed sta nascendo"
        text="Qui vedrai solo spiegazioni approvate, ordinate per qualita e utilita. Niente clickbait."
      />
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={listRef}
        data={videos}
        keyExtractor={(item) => String(item.id)}
        onLayout={onLayout}
        // Snap esatto su itemH + un solo video per swipe (feel TikTok).
        snapToInterval={itemH}
        snapToAlignment="start"
        disableIntervalMomentum
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        getItemLayout={getItemLayout}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.bgElevated}
          />
        }
        renderItem={renderItem}
      />
      {pending ? (
        <Pressable style={[styles.newPill, { top: insets.top + 10 }]} onPress={applyPending}>
          <LinearGradient colors={gradients.accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.newPillFill}>
            <Ionicons name="arrow-up" size={15} color={colors.onAccent} />
            <Text style={styles.newPillText}>Nuovi video</Text>
          </LinearGradient>
        </Pressable>
      ) : null}
    </View>
  );
}

const FeedItem = React.memo(function FeedItem({ video, height, isActive, shouldRender, shouldBuffer, muted, paused, onToggleMute, onHold }) {
  const insets = useSafeAreaInsets();
  const [supportOpen, setSupportOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  // expo-video: un player per clip. Parte da sorgente nulla e viene caricato/
  // scaricato in base alla finestra di buffer, cosi il feed resta leggero.
  const player = useVideoPlayer(null, (p) => {
    p.loop = true;
    p.muted = true;
    p.timeUpdateEventInterval = 0;
    try {
      // Partenza piu rapida: bufferizza poco prima di iniziare la riproduzione.
      p.bufferOptions = {
        preferredForwardBufferDuration: 4,
        waitsToMinimizeStalling: false,
        minBufferForPlayback: 1,
      };
    } catch {}
  });

  // Pre-buffer disaccoppiato dal rendering: la sorgente si carica gia per i
  // prossimi video (shouldBuffer) anche se la VideoView non e ancora montata,
  // cosi quando diventano attivi partono praticamente subito.
  useEffect(() => {
    player.replaceAsync(shouldBuffer ? mediaUrl(video.file_url) : null).catch(() => {});
  }, [player, shouldBuffer, video.file_url]);

  // Play solo sulla clip attiva e non in pausa.
  useEffect(() => {
    if (isActive && !paused) player.play();
    else player.pause();
  }, [player, isActive, paused]);

  // Sincronizza il mute globale del feed.
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  // Stato di buffering per lo spinner.
  useEffect(() => {
    const sub = player.addListener("statusChange", ({ status }) => {
      setLoading(status === "loading" || status === "idle");
    });
    return () => sub.remove();
  }, [player]);

  const bottomInset = Math.max(insets.bottom, 10) + 76; // libera la tab bar flottante

  async function save() {
    try {
      await api.save(video.id);
      setSaved(true);
    } catch (err) {
      Alert.alert("Ops", err.message);
    }
  }

  return (
    <View style={[styles.item, { height }]}>
      <Pressable style={styles.videoArea} onPress={onToggleMute} onLongPress={() => onHold(true)} onPressOut={() => onHold(false)}>
        <View style={styles.fallback}>
          <Text style={styles.fallbackText}>{video.category}</Text>
        </View>
        {shouldRender ? (
          <VideoView
            player={player}
            style={[StyleSheet.absoluteFill, styles.noTouch]}
            contentFit="cover"
            nativeControls={false}
            allowsFullscreen={false}
          />
        ) : null}
        {video.thumbnail_url && loading ? (
          <Image
            source={{ uri: mediaUrl(video.thumbnail_url) }}
            style={[StyleSheet.absoluteFill, styles.noTouch]}
            resizeMode="cover"
          />
        ) : null}
        <LinearGradient colors={gradients.feedTopScrim} style={styles.topScrim} />
        <LinearGradient colors={gradients.feedScrim} style={styles.bottomScrim} />
        {isActive && loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : null}
        {paused ? (
          <View style={styles.center}>
            <View style={styles.playPill}>
              <Ionicons name="play" size={38} color="#FFFFFF" />
            </View>
          </View>
        ) : null}
        <Pressable style={styles.muteBadge} onPress={onToggleMute}>
          <Ionicons name={muted ? "volume-mute" : "volume-high"} size={15} color={colors.text} />
        </Pressable>
      </Pressable>

      <View style={[styles.copy, { bottom: bottomInset }]}>
        <Badge label={video.category} tone="accent" icon="pricetag" />
        <Text style={styles.title} numberOfLines={2}>{video.title}</Text>
        <View style={styles.authorRow}>
          <Avatar name={video.username} size={28} />
          <Text style={styles.author}>@{video.username}</Text>
        </View>
      </View>

      <View style={[styles.actions, { bottom: bottomInset }]}>
        <Action icon={saved ? "bookmark" : "bookmark-outline"} label="Salva" active={saved} onPress={save} />
        <Action icon="heart" label="Supporta" accent onPress={() => setSupportOpen(true)} />
      </View>

      <SupportModal video={video} visible={supportOpen} onClose={() => setSupportOpen(false)} />
    </View>
  );
});

function SupportModal({ video, visible, onClose }) {
  const insets = useSafeAreaInsets();
  const [custom, setCustom] = useState("");
  const suggested = [0.01, 0.05, 0.1, 0.5, 1, 2];
  const money = (value) => `${Number(value).toFixed(Number(value) < 0.01 ? 4 : 2)} EUR`;

  async function send(amount) {
    try {
      const result = await api.support(video.id, amount);
      Alert.alert("Supporto inviato", `Creator: ${money(result.support.creator_net_amount)} - Explain: ${money(result.support.platform_fee_amount)}.`);
      onClose();
    } catch (err) {
      Alert.alert("Supporto non riuscito", err.message);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={[styles.modal, { paddingBottom: Math.max(insets.bottom, 16) + 4 }]} onPress={() => {}}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <LinearGradient colors={gradients.accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalIcon}>
              <Ionicons name="heart" size={20} color={colors.onAccent} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Supporta</Text>
              <Text style={styles.modalCopy}>Volontario. Non sblocca contenuti, non cambia ranking ne visibilita.</Text>
            </View>
          </View>
          <View style={styles.amounts}>
            {suggested.map((amount) => (
              <Pressable key={amount} style={styles.amountButton} onPress={() => send(amount)}>
                <Text style={styles.amountText}>{amount.toFixed(2).replace(".", ",")} EUR</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={custom}
            onChangeText={setCustom}
            keyboardType="decimal-pad"
            placeholder="Importo personalizzato"
            placeholderTextColor={colors.textMuted}
            style={styles.customAmount}
          />
          <Pressable style={styles.sendSupport} onPress={() => send(custom)}>
            <LinearGradient colors={gradients.accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendSupportFill}>
              <Text style={styles.sendSupportText}>Invia supporto</Text>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Action({ icon, label, onPress, active, accent }) {
  const color = active || accent ? colors.accent : "#FFFFFF";
  return (
    <Pressable style={({ pressed }) => [styles.action, pressed && { transform: [{ scale: 0.9 }] }]} onPress={onPress} hitSlop={8}>
      <Ionicons name={icon} color={color} size={31} style={styles.actionIcon} />
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { backgroundColor: colors.bgElevated },
  videoArea: { flex: 1, backgroundColor: colors.bgElevated },
  fallback: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  fallbackText: { color: "rgba(255,255,255,0.06)", fontSize: 56, fontWeight: "900", letterSpacing: 1 },
  noTouch: { pointerEvents: "none" },
  topScrim: { position: "absolute", top: 0, left: 0, right: 0, height: 120, pointerEvents: "none" },
  bottomScrim: { position: "absolute", bottom: 0, left: 0, right: 0, height: 280, pointerEvents: "none" },
  center: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", pointerEvents: "none" },
  playPill: {
    width: 78,
    height: 78,
    borderRadius: radius.pill,
    backgroundColor: "rgba(0,0,0,0.32)",
    alignItems: "center",
    justifyContent: "center",
  },
  muteBadge: {
    position: "absolute",
    top: 54,
    right: spacing.lg,
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },

  newPill: { position: "absolute", alignSelf: "center", borderRadius: radius.pill, overflow: "hidden", ...shadow.accent },
  newPillFill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  newPillText: { color: colors.onAccent, fontWeight: "800", fontSize: 13 },

  copy: { position: "absolute", left: spacing.lg, right: 76, gap: spacing.sm },
  title: { color: "#FFFFFF", fontSize: 19, fontWeight: "800", lineHeight: 24, marginTop: 2 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 2 },
  author: { color: colors.text, ...typography.caption, fontSize: 14, fontWeight: "700" },

  actions: { position: "absolute", right: spacing.md, alignItems: "center", gap: spacing.xl },
  action: { alignItems: "center", gap: 6 },
  actionIcon: {
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },

  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.scrim },
  modal: {
    backgroundColor: colors.bgElevated,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  modalHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.sm },
  modalHeader: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  modalIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  modalTitle: { color: colors.text, ...typography.h2 },
  modalCopy: { color: colors.textMuted, ...typography.caption, lineHeight: 17, marginTop: 2 },
  amounts: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  amountButton: {
    backgroundColor: colors.surfaceStrong,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  amountText: { color: colors.accent, fontWeight: "800", fontSize: 15 },
  customAmount: {
    minHeight: 52,
    color: colors.text,
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
  },
  sendSupport: { borderRadius: radius.md, overflow: "hidden", ...shadow.accent },
  sendSupportFill: { minHeight: 52, alignItems: "center", justifyContent: "center" },
  sendSupportText: { color: colors.onAccent, fontWeight: "800", fontSize: 16 },
});
