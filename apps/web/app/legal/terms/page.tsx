import Link from "next/link";

export const metadata = { title: "Terms — Kithra" };

export default function Terms() {
  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-8 text-sm leading-relaxed">
      <Link href="/discover" className="text-muted underline-offset-2 hover:underline">← Back</Link>
      <h1 className="mt-4 text-xl font-bold">Terms of service</h1>
      <p className="mt-1 text-xs text-muted">Last updated 28 November 2026 · Template — operator details must be filled before launch.</p>

      <h2 className="mt-6 font-semibold">1. Who we are</h2>
      <p className="mt-1 text-muted">[OPERATOR NAME / ENTITY], [ADDRESS], contact [EMAIL].</p>

      <h2 className="mt-6 font-semibold">2. Eligibility</h2>
      <p className="mt-1 text-muted">
        You must be 18 or older. By using the service you confirm you are an adult. Accounts that disclose being
        under 18 are blocked.
      </p>

      <h2 className="mt-6 font-semibold">3. What the service is</h2>
      <p className="mt-1 text-muted">
        You chat with AI personas. Every persona is an AI — not a real person — and is labelled as such. Personas have
        no real feelings, no real identity, and cannot give professional advice. Conversations may be screened for
        safety.
      </p>

      <h2 className="mt-6 font-semibold">4. Acceptable use</h2>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
        <li>No sexual content involving minors, no non-consensual sexual content, no illegal activity.</li>
        <li>No harassment, no attempts to extract personal data about real people, no impersonation of real people.</li>
        <li>No scraping, reverse engineering, or using the service to build a competing dataset.</li>
        <li>No content that violates applicable law in your jurisdiction.</li>
      </ul>

      <h2 className="mt-6 font-semibold">5. Subscriptions</h2>
      <p className="mt-1 text-muted">
        Paid plans renew automatically until cancelled. Prices are shown at checkout in your currency; taxes may apply.
        Cancel any time in Settings → Manage subscription; access continues to the end of the paid period. Where
        required by law you have a statutory withdrawal right — contact [EMAIL].
      </p>

      <h2 className="mt-6 font-semibold">6. Safety and moderation</h2>
      <p className="mt-1 text-muted">
        We may filter or refuse messages, suspend or terminate accounts that break these terms, and report illegal
        content to authorities. Crisis resources are provided when self-harm is mentioned; the service is not a
        crisis service and is not a substitute for professional help.
      </p>

      <h2 className="mt-6 font-semibold">7. Your content</h2>
      <p className="mt-1 text-muted">
        You keep ownership of what you write. You grant us a licence to process it to operate the service. We may use
        aggregated, de-identified data to improve safety and quality.
      </p>

      <h2 className="mt-6 font-semibold">8. Availability and liability</h2>
      <p className="mt-1 text-muted">
        The service is provided "as is". To the maximum extent permitted by law we exclude liability for indirect or
        consequential loss; nothing limits liability that cannot be limited by law. AI outputs can be wrong — do not
        rely on them for decisions.
      </p>

      <h2 className="mt-6 font-semibold">9. Changes and governing law</h2>
      <p className="mt-1 text-muted">
        We may update these terms; material changes will be notified in-app. Governing law: [JURISDICTION]; disputes:
        [COURT/ARBITRATION]. Grievance officer (India IT Rules): [NAME / EMAIL], response within 24 hours, resolution
        within 15 days.
      </p>

      <p className="mt-8 text-xs text-muted">
        This document is a template; have counsel review it for your entity and markets before launch.
      </p>
    </main>
  );
}
