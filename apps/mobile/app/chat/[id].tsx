import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { blockPersona, reportPersona, streamMessage } from "@/lib/api";
import { FREE_DAILY_LIMIT, type Message } from "@repo/types";

export default function Chat() {
  const { id, name, personaId } = useLocalSearchParams<{ id: string; name?: string; personaId?: string }>();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [premium, setPremium] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    if (!id || id === "error") return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;

    const [{ data: msgs }, { data: ent }, { data: usage }] = await Promise.all([
      supabase.from("messages").select("id, conversation_id, role, type, text, locked, created_at")
        .eq("conversation_id", id).eq("user_id", auth.user.id).order("created_at").limit(200),
      supabase.from("entitlements").select("tier").eq("user_id", auth.user.id).maybeSingle(),
      supabase.from("usage_counters").select("msgs_sent")
        .eq("user_id", auth.user.id).eq("day", new Date().toISOString().slice(0, 10)).maybeSingle(),
    ]);

    if (msgs) {
      setMessages(msgs.map((m) => ({
        id: m.id, conversationId: m.conversation_id, role: m.role as Message["role"],
        type: m.type as Message["type"], text: m.text, locked: Boolean(m.locked), createdAt: m.created_at,
      })));
    }
    const isPremium = ent?.tier === "premium";
    setPremium(isPremium);
    setRemaining(isPremium ? null : Math.max(FREE_DAILY_LIMIT - (usage?.msgs_sent ?? 0), 0));
  }, [id]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60); }, [messages.length, streaming]);

  async function send() {
    const text = draft.trim();
    if (!text || !id || streaming) return;
    setDraft("");
    const clientUuid = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const placeholder = `stream-${clientUuid}`;
    setMessages((m) => [
      ...m,
      { id: clientUuid, conversationId: id, role: "user", type: "text", text, createdAt: new Date().toISOString() },
      { id: placeholder, conversationId: id, role: "assistant", type: "text", text: "", createdAt: new Date().toISOString() },
    ]);
    setStreaming(true);

    await streamMessage({
      conversationId: id,
      text,
      clientUuid,
      handlers: {
        onMeta: ({ remaining: r }) => setRemaining(r),
        onDelta: (d) => setMessages((m) => m.map((x) => (x.id === placeholder ? { ...x, text: (x.text ?? "") + d } : x))),
        onDone: ({ remaining: r }) => { setRemaining(r); setStreaming(false); },
        onError: (message) => {
          setStreaming(false);
          setMessages((m) => m.filter((x) => x.id !== placeholder));
          Alert.alert("Couldn't send", message);
        },
        onPaywall: () => {
          setStreaming(false);
          setMessages((m) => m.filter((x) => x.id !== placeholder));
          setRemaining(0);
          Alert.alert("Daily limit reached", "Upgrade on the web app to keep talking.", [
            { text: "OK" },
          ]);
        },
      },
    });
  }

  const exhausted = !premium && remaining !== null && remaining <= 0;

  function openActions() {
    Alert.alert(name ?? "Chat", undefined, [
      { text: "Memory", onPress: () => router.push({ pathname: "/memory", params: { personaId: personaId ?? "", name: name ?? "" } }) },
      {
        text: "Report",
        onPress: () =>
          Alert.alert("Report", "What's wrong?", [
            { text: "Harassment", onPress: () => sendReport("harassment") },
            { text: "Sexual content involving minors", onPress: () => sendReport("sexual_minors") },
            { text: "Self-harm", onPress: () => sendReport("self_harm") },
            { text: "Something else", onPress: () => sendReport("other") },
            { text: "Cancel", style: "cancel" },
          ]),
      },
      {
        text: `Block ${name ?? ""}`,
        style: "destructive",
        onPress: () =>
          Alert.alert("Block?", "You won't see or chat with this person again.", [
            { text: "Cancel", style: "cancel" },
            {
              text: "Block",
              style: "destructive",
              onPress: async () => {
                try {
                  if (personaId) await blockPersona(personaId);
                  router.replace("/discover");
                } catch {
                  Alert.alert("Could not block");
                }
              },
            },
          ]),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  async function sendReport(reason: string) {
    try {
      if (personaId) await reportPersona(personaId, reason);
      Alert.alert("Report sent", "Thank you — we'll review it.");
    } catch {
      Alert.alert("Could not send the report");
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 bg-bg">
      <View className="flex-row items-center border-b border-border px-3 py-3">
        <Pressable onPress={() => router.replace("/discover")} className="px-2 py-1">
          <Text className="text-lg text-muted">←</Text>
        </Pressable>
        <Text className="ml-1 text-base font-semibold text-text">
          {name ?? "Chat"} <Text className="text-xs text-muted">AI</Text>
        </Text>
        <Pressable onPress={openActions} className="ml-2 px-2 py-1" accessibilityLabel="Chat options">
          <Text className="text-base text-muted">⋯</Text>
        </Pressable>
        <View className="ml-auto">
          {premium ? (
            <Text className="rounded-pill bg-accent-soft px-2 py-0.5 text-xs font-medium text-text">Premium</Text>
          ) : (
            <Text className="text-xs text-muted">{remaining ?? "—"} of {FREE_DAILY_LIMIT} free today</Text>
          )}
        </View>
      </View>

      {id === "error" ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-sm text-muted">Couldn't start this conversation. Check your connection and the API URL.</Text>
        </View>
      ) : (
        <ScrollView ref={scrollRef} className="flex-1 px-4 py-3" contentContainerStyle={{ gap: 10 }}>
          {messages.map((m) =>
            m.locked ? (
              <View key={m.id} className="max-w-[80%] self-start rounded-lg rounded-bl-sm border border-accent/30 bg-surface px-3.5 py-2.5">
                <Text className="text-base text-text">{m.type === "photo" ? "📷 photo" : "••••••••••"}</Text>
                <Text className="mt-1 text-[11px] text-muted">Locked — upgrade on the web to read it</Text>
              </View>
            ) : (
            <View
              key={m.id}
              className={
                m.role === "user"
                  ? "max-w-[80%] self-end rounded-lg rounded-br-sm bg-accent-soft px-3.5 py-2.5"
                  : "max-w-[80%] self-start rounded-lg rounded-bl-sm bg-surface px-3.5 py-2.5"
              }
            >
              <Text className="text-base text-text">
                {m.text || (m.id.startsWith("stream-") ? "…" : "")}
              </Text>
            </View>
            )
          )}
        </ScrollView>
      )}

      <View className="flex-row items-end gap-2 border-t border-border px-3 py-3">
        <TextInput
          value={draft} onChangeText={setDraft} multiline
          editable={!exhausted}
          placeholder={exhausted ? "Free messages used up today" : `Message ${name ?? ""}`}
          placeholderTextColor="#8a8580"
          className="max-h-32 min-h-11 flex-1 rounded-pill bg-surface px-4 py-3 text-base text-text"
        />
        <Pressable
          onPress={send} disabled={!draft.trim() || streaming || exhausted}
          className="h-11 w-11 items-center justify-center rounded-pill bg-accent active:opacity-80 disabled:opacity-40"
        >
          <Text className="text-lg font-bold text-on-accent">↑</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
