import { NextResponse, type NextRequest } from "next/server";
import { getRequestAuth } from "@/lib/auth-request";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

/** POST multipart "file" — stores in the private chat-media bucket, returns a 7-day signed URL. */
export async function POST(req: NextRequest) {
  const { client, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "file required" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image must be under 5 MB." }, { status: 413 });
  if (!ALLOWED.has(file.type)) return NextResponse.json({ error: "Use a JPEG, PNG or WebP image." }, { status: 415 });

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

  const { error } = await client.storage.from("chat-media").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    console.error("[upload] failed:", error.message);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }

  const { data: signed, error: signErr } = await client.storage
    .from("chat-media").createSignedUrl(path, 60 * 60 * 24 * 7);
  if (signErr || !signed) return NextResponse.json({ error: "Could not sign URL" }, { status: 500 });

  return NextResponse.json({ url: signed.signedUrl, path });
}
