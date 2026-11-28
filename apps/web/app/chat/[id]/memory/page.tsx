import { notFound, redirect } from "next/navigation";
import { MemoryEditor } from "@/components/MemoryEditor";
import { listMemoryRows } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function MemoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");

  const { data: convo } = await supabase
    .from("conversations").select("id, persona_id, personas(name)")
    .eq("id", id).eq("user_id", auth.user.id).single();
  if (!convo) notFound();
  const personaName = (convo.personas as unknown as { name: string } | null)?.name ?? "She";
  const memories = await listMemoryRows(auth.user.id, convo.persona_id);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-6">
      <a href={`/chat/${id}`} className="rounded p-1 text-sm text-muted outline-none focus-visible:ring-2 focus-visible:ring-accent">← Back to chat</a>
      <h1 className="mt-4 text-lg font-semibold">What {personaName} remembers</h1>
      <p className="mt-1 text-sm text-muted">
        Everything here is woven into how she talks to you. Edit, pin or delete anything — pinned facts survive longer.
      </p>
      <div className="mt-6">
        <MemoryEditor personaId={convo.persona_id} personaName={personaName} initial={memories} />
      </div>
    </main>
  );
}
