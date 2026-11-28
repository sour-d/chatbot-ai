import Link from "next/link";

export const metadata = { title: "Privacy — Chat" };

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-8 text-sm leading-relaxed">
      <Link href="/discover" className="text-muted underline-offset-2 hover:underline">← Back</Link>
      <h1 className="mt-4 text-xl font-bold">Privacy policy</h1>
      <p className="mt-1 text-xs text-muted">Last updated 28 November 2026 · Template — operator details must be filled before launch.</p>

      <h2 className="mt-6 font-semibold">1. Who we are</h2>
      <p className="mt-1 text-muted">
        [OPERATOR NAME / ENTITY], [ADDRESS], contact: [EMAIL]. We operate this app ("Chat"). We are the data controller
        for the personal data described here. This app is for adults only (18+).
      </p>

      <h2 className="mt-6 font-semibold">2. What we collect</h2>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
        <li><strong>Account:</strong> email address, date of birth (age verification), timezone, auth provider identifiers.</li>
        <li><strong>Conversation data:</strong> the messages you send and the persona replies, plus extracted memories.</li>
        <li><strong>Media:</strong> voice notes and generated images you create.</li>
        <li><strong>Billing:</strong> plan and subscription status. Card data is handled by Stripe; we never see it.</li>
        <li><strong>Safety:</strong> moderation events (category, action, timestamp) and usage counters.</li>
        <li><strong>Technical:</strong> IP-based rate-limit logs and error logs (no message content in logs).</li>
      </ul>

      <h2 className="mt-6 font-semibold">3. AI disclosure</h2>
      <p className="mt-1 text-muted">
        Every persona is an AI system. They are labelled as AI in the app, and personas never claim to be human. Your
        messages are sent to an AI model provider to generate replies.
      </p>

      <h2 className="mt-6 font-semibold">4. Processors we use</h2>
      <p className="mt-1 text-muted">
        Supabase (database, authentication, storage), Stripe (payments), OpenCode / Anthropic (AI inference),
        Vercel (hosting), [EMAIL PROVIDER] (transactional email). Data may be processed outside your country under
        their standard contractual safeguards.
      </p>

      <h2 className="mt-6 font-semibold">5. Why we process it</h2>
      <p className="mt-1 text-muted">
        To provide the service you asked for (contract), to keep the service safe (legitimate interest: abuse and
        self-harm prevention, age assurance), and to meet legal obligations (tax, safety reporting).
      </p>

      <h2 className="mt-6 font-semibold">6. Retention</h2>
      <p className="mt-1 text-muted">
        Account and conversation data are kept while your account exists. Deletion removes them within 30 days,
        except records we must keep by law (billing records). Moderation events are retained for safety audits.
      </p>

      <h2 className="mt-6 font-semibold">7. Your rights</h2>
      <p className="mt-1 text-muted">
        Export your data (Settings → Export my data) or delete your account (Settings → Delete account). You can also
        object, rectify, or restrict processing, and complain to your local authority. India: grievances to
        [GRIEVANCE OFFICER], acknowledged within 24 hours. EU/UK: contact [EMAIL]; you may complain to your DPA.
      </p>

      <h2 className="mt-6 font-semibold">8. Children</h2>
      <p className="mt-1 text-muted">
        The service is strictly 18+. We block accounts that disclose being under 18 and delete data on request.
      </p>

      <h2 className="mt-6 font-semibold">9. Safety</h2>
      <p className="mt-1 text-muted">
        We screen messages for illegal content and provide crisis resources when self-harm is mentioned. If you are in
        danger, contact local emergency services.
      </p>

      <p className="mt-8 text-xs text-muted">
        This document is a template; have counsel review it for your entity and markets before launch.
      </p>
    </main>
  );
}
