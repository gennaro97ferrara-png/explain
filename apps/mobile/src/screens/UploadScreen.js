import React, { useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as VideoThumbnails from "expo-video-thumbnails";
import { api } from "../api";
import { Button, Chip, Field, ScreenHeader } from "../components";
import { colors, radius, spacing, typography } from "../theme";

const categories = ["Scienza", "Storia", "Economia", "Tecnologia", "Societa", "Cultura", "Politica", "Psicologia", "Salute", "Ambiente", "Diritto", "Media", "Vita quotidiana", "Altro"];

export function UploadScreen({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [thumb, setThumb] = useState(null);
  const [title, setTitle] = useState("Spiego ");
  const [category, setCategory] = useState("Scienza");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rights, setRights] = useState(false);
  const [loading, setLoading] = useState(false);

  async function pick() {
    // Galleria/rullino nativo: iOS PHPicker, Android Photo Picker. Niente app File.
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permesso necessario", "Consenti l'accesso ai video per caricare una spiegazione.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsMultipleSelection: false,
      quality: 1,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    setFile({
      uri: asset.uri,
      name: asset.fileName || `explain-${Date.now()}.mp4`,
      mimeType: asset.mimeType || "video/mp4",
      duration: asset.duration ? Math.round(asset.duration / 1000) : 0,
    });
    // Genera il poster (primo secondo) per il feed. Se fallisce, si carica senza.
    try {
      const t = await VideoThumbnails.getThumbnailAsync(asset.uri, { time: 1000, quality: 0.7 });
      setThumb(t.uri);
    } catch {
      setThumb(null);
    }
  }

  async function submit() {
    try {
      setLoading(true);
      const form = new FormData();
      form.append("video", { uri: file.uri, name: file.name || "explain.mp4", type: file.mimeType || "video/mp4" });
      if (thumb) form.append("thumbnail", { uri: thumb, name: "thumb.jpg", type: "image/jpeg" });
      form.append("duration", String(file.duration || 0));
      form.append("title", title);
      form.append("description_internal", description);
      form.append("category", category);
      form.append("source_text", source);
      form.append("source_url", sourceUrl);
      form.append("original_rights", rights ? "true" : "false");
      await api.upload(form);
      Alert.alert("Caricato", "Il video e passato nella pipeline di moderazione Explain.");
      onUploaded();
    } catch (err) {
      Alert.alert("Upload non riuscito", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ScreenHeader title="Carica" subtitle="Pubblica una spiegazione verticale" />

      <Pressable style={[styles.dropzone, file && styles.dropzoneFilled]} onPress={pick}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={styles.thumbPreview} />
        ) : (
          <View style={styles.dropIcon}>
            <Ionicons name={file ? "videocam" : "cloud-upload-outline"} size={26} color={colors.accent} />
          </View>
        )}
        <Text style={styles.dropTitle} numberOfLines={1}>{file ? file.name : "Seleziona video verticale"}</Text>
        <Text style={styles.dropHint}>
          {file ? (file.duration ? `${file.duration}s - tocca per cambiare` : "Tocca per cambiare file") : "MP4 / MOV - formato 9:16"}
        </Text>
      </Pressable>

      <Field label="Titolo" value={title} onChangeText={setTitle} placeholder="Spiego..." />
      <Field label="Descrizione interna" value={description} onChangeText={setDescription} placeholder="Note per la moderazione" multiline />

      <Text style={styles.label}>Categoria</Text>
      <View style={styles.chips}>
        {categories.map((item) => (
          <Chip key={item} label={item} active={item === category} onPress={() => setCategory(item)} />
        ))}
      </View>

      <Field label="Fonte o contesto (obbligatorio)" value={source} onChangeText={setSource} placeholder="Da dove arriva cio che spieghi" multiline />
      <Field label="URL fonte (opzionale)" value={sourceUrl} onChangeText={setSourceUrl} placeholder="https://..." autoCapitalize="none" keyboardType="url" />

      <Pressable style={styles.check} onPress={() => setRights((value) => !value)}>
        <View style={[styles.box, rights && styles.boxActive]}>
          {rights ? <Ionicons name="checkmark" size={15} color={colors.onAccent} /> : null}
        </View>
        <Text style={styles.checkText}>Questo video spiega qualcosa ed e originale o ho i diritti per pubblicarlo.</Text>
      </Pressable>

      <Button
        label="Invia alla moderazione"
        icon="shield-checkmark"
        loading={loading}
        disabled={!file || !rights || !title || !source}
        onPress={submit}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 120, paddingHorizontal: spacing.xl, gap: spacing.sm },
  dropzone: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: "dashed",
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.xl,
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.md,
  },
  dropzoneFilled: { borderColor: colors.accent, borderStyle: "solid", backgroundColor: colors.accentSoft },
  dropIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceStrong,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  thumbPreview: {
    width: 90,
    height: 120,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceStrong,
    marginBottom: spacing.sm,
  },
  dropTitle: { color: colors.text, ...typography.title, maxWidth: "90%" },
  dropHint: { color: colors.textMuted, ...typography.caption },
  label: { color: colors.textSecondary, ...typography.label, marginTop: spacing.sm, marginBottom: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md },
  check: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start", marginVertical: spacing.md },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.textMuted, alignItems: "center", justifyContent: "center" },
  boxActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkText: { color: colors.textSecondary, flex: 1, lineHeight: 20, ...typography.body },
});
