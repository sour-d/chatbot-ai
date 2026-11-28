import { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { addMemory, deleteMemory, listMemories, patchMemory, type MemoryRow } from "@/lib/api";

export default function Memory() {
  const { personaId, name } = useLocalSearchParams<{ personaId: string; name?: string }>();
  const router = useRouter();
  const [rows, setRows] = useState<MemoryRow[]>([]);
  const [draft, setDraft] = useState("");

  const load = useCallback(async () => {
    if (!personaId) return;
    try { setRows(await listMemories(personaId)); } catch { Alert.alert("Couldn't load memories"); }
  }, [personaId]);

  useEffect(() => { void load(); }, [load]);

  async function add() {
    const content = draft.trim();
    if (!content) return;
    setDraft("");
    try {
      const row = await addMemory(personaId!, content);
      setRows((r) => [row, ...r]);
    } catch { Alert.alert("Could not save"); }
  }

  async function togglePin(row: MemoryRow) {
    try {
      const updated = await patchMemory(row.id, { pinned: !row.pinned });
      setRows((r) => r.map((x) => (x.id === row.id ? updated : x)));
    } catch { Alert.alert("Could not update"); }
  }

  function remove(row: MemoryRow) {
    Alert.alert("Forget this?", row.content, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive", onPress: async () => {
          try { await deleteMemory(row.id); setRows((r) => r.filter((x) => x.id !== row.id)); }
          catch { Alert.alert("Could not delete"); }
        },
      },
    ]);
  }

  return (
    <View className="flex-1 bg-bg px-4 pt-4">
      <View className="flex-row items-center">
        <Pressable onPress={() => router.back()} className="px-2 py-1">
          <Text className="text-lg text-muted">←</Text>
        </Pressable>
        <Text className="ml-1 text-lg font-semibold text-text">What {name ?? "she"} remembers</Text>
      </View>
      <Text className="mt-1 text-sm text-muted">Pinned facts survive longest. Everything here shapes how she talks to you.</Text>

      <View className="mt-4 flex-row items-center gap-2">
        <TextInput
          value={draft} onChangeText={setDraft} placeholder="My sister's name is Anya"
          placeholderTextColor="#8a8580"
          className="min-h-11 flex-1 rounded-md bg-surface px-3 text-base text-text"
        />
        <Pressable onPress={add} disabled={!draft.trim()}
          className="min-h-11 items-center justify-center rounded-md bg-accent px-4 disabled:opacity-40">
          <Text className="font-semibold text-on-accent">Add</Text>
        </Pressable>
      </View>

      <ScrollView className="mt-4" contentContainerStyle={{ gap: 8 }}>
        {rows.length === 0 ? (
          <Text className="mt-10 text-center text-sm text-muted">Nothing yet.</Text>
        ) : rows.map((row) => (
          <View key={row.id} className="flex-row items-start gap-2 rounded-md bg-surface px-3 py-2.5">
            <Text className="flex-1 text-sm text-text">{row.content}</Text>
            <Pressable onPress={() => togglePin(row)} className="px-1.5 py-1">
              <Text className="text-base">{row.pinned ? "📌" : "📍"}</Text>
            </Pressable>
            <Pressable onPress={() => remove(row)} className="px-1.5 py-1">
              <Text className="text-sm text-danger">✕</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
