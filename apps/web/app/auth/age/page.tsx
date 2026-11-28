import { AlertCircle } from "lucide-react";
import { confirmAge } from "./actions";

export default async function AgeGate({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <h1 className="text-lg font-semibold">Before you come in</h1>
      <p className="mt-2 text-sm text-muted">
        This is a space for adults. Tell us your date of birth and we&apos;ll keep it that way.
      </p>
      {denied ? (
        <p role="alert" className="mt-4 flex items-center gap-2 rounded-md bg-surface-2 p-3 text-sm text-danger">
          <AlertCircle size={16} aria-hidden /> You need to be 18 or older to use this app.
        </p>
      ) : null}
      <form action={confirmAge} className="mt-6 space-y-4">
        <div>
          <label htmlFor="birthdate" className="block text-sm font-medium">Date of birth</label>
          <input
            id="birthdate" name="birthdate" type="date" required
            className="mt-1.5 min-h-11 w-full rounded-md bg-surface px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
        </div>
        <button type="submit" className="min-h-11 w-full rounded-md bg-accent font-semibold text-on-accent hover:opacity-90">
          Continue
        </button>
        <p className="text-xs text-muted">We store your birth date to keep the community adults-only. See the privacy policy.</p>
      </form>
    </main>
  );
}
