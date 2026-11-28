import { useCallback, useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, TextInput, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { startConversation } from "@/lib/api";
import type { Persona } from "@repo/types";

export default function Discover() {
  const router = useRouter();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("personas")
      .select("id, name, tagline, bio, vibe_tags, category, avatar_url, intro_message, model_override")
      .eq("is_active", true)
      .order("name");
    if (!error && data) {
      setPersonas(
        data.map((r) => ({
          id: r.id, name: r.name, tagline: r.tagline, bio: r.bio,
          vibeTags: r.vibe_tags ?? [], category: r.category, avatarUrl: r.avatar_url,
          introMessage: r.intro_message, modelOverride: r.model_override ?? null,
        })) as Persona[],
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const shown = personas.filter((p) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [p.name, p.tagline, ...p.vibeTags].some((s) => s.toLowerCase().includes(needle));
  });

  async function open(persona: Persona) {
    try {
      const convo = await startConversation(persona.id);
      router.push({ pathname: "/chat/[id]", params: { id: convo.id, name: persona.name, personaId: persona.id } });
    } catch {
      router.push({ pathname: "/chat/[id]", params: { id: "error", name: persona.name } });
    }
  }

  return (
    <View className="flex-1 bg-bg px-4 pt-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-xl font-bold text-text">Discover</Text>
        <Pressable onPress={() => supabase.auth.signOut()} className="rounded-md px-2 py-1">
          <Text className="text-sm text-muted">Sign out</Text>
        </Pressable>
      </View>

      <TextInput
        value={q} onChangeText={setQ} placeholder="Search by name or vibe…" placeholderTextColor="#8a8580"
        className="mt-3 min-h-11 rounded-pill bg-surface px-4 text-base text-text"
      />

      {loading ? (
        <ActivityIndicator className="mt-16" color="#6d28d9" />
      ) : (
        <FlatList
          className="mt-4"
          data={shown}
          keyExtractor={(p) => p.id}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
          ListEmptyComponent={<Text className="mt-16 text-center text-sm text-muted">No one matches that.</Text>}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => open(item)}
              className="mb-3 rounded-lg border border-border bg-surface p-4 active:opacity-80"
            >
              <Text className="text-base font-semibold text-text">
                {item.name} <Text className="text-xs text-muted">AI</Text>
              </Text>
              <Text className="mt-0.5 text-sm text-muted">{item.tagline}</Text>
              <Text className="mt-2 text-sm text-muted" numberOfLines={2}>{item.bio}</Text>
              <View className="mt-2 flex-row gap-1.5">
                {item.vibeTags.slice(0, 3).map((t) => (
                  <Text key={t} className="rounded-pill bg-surface-2 px-2 py-0.5 text-xs text-muted">{t}</Text>
                ))}
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
