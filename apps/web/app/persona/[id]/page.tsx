import { notFound, redirect } from "next/navigation";
import { getPersona, getMe, getOrCreateConversation } from "@/lib/data";
import { supabaseServer } from "@/lib/supabase-server";
import { Avatar, Chip } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PersonaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const persona = await getPersona(id);
  if (!persona) notFound();

  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/auth/sign-in");
  const me = await getMe(auth.user.id);
  if (!me.adult) redirect("/auth/age");

  async function startChat() {
    "use server";
    const supabase = await supabaseServer();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) redirect("/auth/sign-in");
    const convo = await getOrCreateConversation(auth.user.id, id);
    redirect(`/chat/${convo.id}`);
  }

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-6">
      <a href="/discover" className="rounded p-1 text-sm text-muted outline-none focus-visible:ring-2 focus-visible:ring-accent">← Discover</a>

      <header className="mt-6 flex items-center gap-4">
        <Avatar name={persona.name} url={persona.avatarUrl} size={72} />
        <div>
          <h1 className="text-lg font-semibold">{persona.name}</h1>
          <p className="text-sm text-muted">{persona.tagline}</p>
          <p className="mt-1 text-xs text-muted">AI persona · 18+ · she isn&apos;t a real person</p>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {persona.vibeTags.map((t) => <Chip key={t} label={t} />)}
      </div>

      <p className="mt-4 text-base">{persona.bio}</p>

      <blockquote className="mt-6 rounded-lg bg-surface p-4 text-sm shadow-card">
        <p className="text-muted">She starts with:</p>
        <p className="mt-2">{persona.introMessage}</p>
      </blockquote>

      <form action={startChat} className="sticky bottom-4 mt-8">
        <button
          type="submit"
          className="min-h-12 w-full rounded-md bg-accent font-semibold text-on-accent outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent"
        >
          Start chatting with {persona.name}
        </button>
      </form>
    </main>
  );
}
