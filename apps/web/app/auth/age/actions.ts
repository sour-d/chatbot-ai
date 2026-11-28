"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";

/** S01 age gate — stores an httpOnly confirmation + (when signed in) writes profile.birthdate. */
export async function confirmAge(formData: FormData) {
  const birthdate = String(formData.get("birthdate") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) return;
  const b = new Date(birthdate + "T00:00:00Z");
  const age = (Date.now() - b.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (age < 18) redirect("/auth/age?denied=1");

  const store = await cookies();
  store.set("age_ok", "1", { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });

  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (data.user) {
    const db = await supabaseServer();
    await db.from("profiles").upsert({ id: data.user.id, birthdate }, { onConflict: "id" });
  }
  revalidatePath("/", "layout");
  redirect(data.user ? "/discover" : "/auth/sign-in");
}
