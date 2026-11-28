import { useState } from "react";
import { View, Text, TextInput, Pressable, Alert, Linking } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { API_URL } from "@/lib/supabase";

export default function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn() {
    if (!email.trim() || !password) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) Alert.alert("Sign in failed", error.message);
    else router.replace("/discover");
  }

  return (
    <View className="flex-1 justify-center bg-bg px-6">
      <Text className="text-2xl font-bold text-text">Welcome in</Text>
      <Text className="mt-2 text-sm text-muted">Text real people. Adults only (18+), AI personas.</Text>

      <Text className="mt-8 text-sm font-medium text-text">Email</Text>
      <TextInput
        value={email} onChangeText={setEmail}
        autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        placeholder="you@example.com" placeholderTextColor="#8a8580"
        className="mt-1.5 min-h-12 rounded-md bg-surface px-4 text-base text-text"
      />

      <Text className="mt-4 text-sm font-medium text-text">Password</Text>
      <TextInput
        value={password} onChangeText={setPassword} secureTextEntry
        placeholder="••••••••" placeholderTextColor="#8a8580"
        className="mt-1.5 min-h-12 rounded-md bg-surface px-4 text-base text-text"
      />

      <Pressable
        onPress={signIn} disabled={busy}
        className="mt-6 min-h-12 items-center justify-center rounded-md bg-accent active:opacity-80 disabled:opacity-40"
      >
        <Text className="font-semibold text-on-accent">{busy ? "Signing in…" : "Sign in"}</Text>
      </Pressable>

      <Pressable onPress={() => Linking.openURL(`${API_URL}/legal/terms`)} className="mt-6">
        <Text className="text-center text-xs text-muted underline">
          By continuing you accept the Terms · AI personas, 18+ only
        </Text>
      </Pressable>
    </View>
  );
}
