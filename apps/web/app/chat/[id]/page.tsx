import { notFound, redirect } from "next/navigation";
import { ChatView } from "@/components/ChatView";
import { getPersona, getMe, listMessages } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";
import type { Message } from "@repo/types";

export const dynamic = "force-dynamic";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");
  const userId = auth.user.id;
  const me = await getMe(userId);
  if (!me.adult) redirect("/auth/age");

  const { data: convo } = await supabase
    .from("conversations").select("id, persona_id, personas(name, intro_message)")
    .eq("id", id).eq("user_id", userId).single();
  if (!convo) notFound();

  const { data: blocked } = await supabase
    .from("blocks").select("persona_id").eq("user_id", userId).eq("persona_id", convo.persona_id).maybeSingle();
  if (blocked) redirect("/chats");
  const personaRow = convo.personas as unknown as { name: string; intro_message: string };
  const personaName = personaRow.name;

  let messages: Message[] = await listMessages(id, userId);
  if (messages.length === 0) {
    // the conversation opens with her intro — shown as a bubble, persisted on first reply
    messages = [{
      id: `intro-${id}`, conversationId: id, role: "assistant", type: "text",
      text: personaRow.intro_message, createdAt: new Date().toISOString(),
    }];
  }

  return (
    <ChatView
      conversationId={id}
      personaName={personaName}
      personaId={convo.persona_id}
      initialMessages={messages}
      initialRemaining={me.usage.remaining ?? 0}
      premium={me.entitlement.tier === "premium"}
    />
  );
}
