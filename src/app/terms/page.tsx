import type { Metadata } from "next";
import { LegalPage } from "~/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service | BeeWishes",
  description:
    "The rules for using BeeWishes, including gifts, access codes, acceptable use, content ownership and limitations.",
  alternates: { canonical: "/terms" },
};

const UPDATED = "2026-12-22";

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      lede="These terms explain how you can use BeeWishes and what you can expect from us."
      summary="BeeWishes is a free, no-account way to share a Christmas tree and gifts with friends. Be kind, keep your access code safe, and remember that the service is provided as-is."
      updated={UPDATED}
      updatedLabel="Last updated December 22, 2026"
    >
      <section className="guide-section">
        <h2>Using BeeWishes</h2>
        <p>
          BeeWishes is a free browser app made by BlackCAT that lets you create a shareable tree, leave gifts with messages, and open those gifts on December 25. By using the site, you agree to these terms. If you do not agree, please do not use the service.
        </p>
        <p>
          You need to be old enough to agree to these terms in your country, or have permission from a parent or guardian. You do not need an account to use BeeWishes.
        </p>
      </section>

      <section className="guide-section">
        <h2>Your content</h2>
        <p>
          You keep ownership of the names, messages, letters, thank-you notes and other content you add to BeeWishes. You give us permission to store, process and display that content only as needed to run the service, including showing gifts to the tree owner and delivering thank-you notes to gift senders.
        </p>
        <p>
          You are responsible for what you write and share. Do not submit content that is unlawful, abusive, threatening, harassing, hateful, spammy, malicious or infringes someone else&apos;s rights. We may use automated moderation and may remove content or restrict access if content breaks these terms or harms the service.
        </p>
      </section>

      <section className="guide-section">
        <h2>Gifts, privacy and access codes</h2>
        <ul className="guide-list">
          <li>Guests can see the wrapped gifts and the total gift count, but not the messages inside them.</li>
          <li>The tree owner can read a gift only after the tree unlocks on December 25 in the tree maker&apos;s time zone.</li>
          <li>Each tree has a public 6-character tree code and a secret 8-character access code. Keep your access code private. For security, we do not store the raw access code and cannot recover it if you lose it.</li>
          <li>Gifts can be signed or anonymous. Deleting a gift is only possible within 24 hours of leaving it, from the same browser, and requires the private gift token saved in that browser.</li>
        </ul>
      </section>

      <section className="guide-section">
        <h2>Acceptable use</h2>
        <p>You agree not to:</p>
        <ul className="guide-list">
          <li>Break the law or help someone else break it using BeeWishes.</li>
          <li>Harass, threaten, impersonate or mislead other people.</li>
          <li>Upload malware, spam, automated bulk gifts or scripts that abuse the API.</li>
          <li>Probe, bypass, overload, scrape or interfere with the service, its security features or other users&apos; trees.</li>
          <li>Use another person&apos;s access code or private gift token without their permission.</li>
        </ul>
        <p>We may rate limit, block or remove content or access to protect the service and its users.</p>
      </section>

      <section className="guide-section">
        <h2>Music and third-party links</h2>
        <p>
          Background music is streamed from a third-party hosting provider. The service also links to Ko-fi and GitHub for optional support and source information. Those services are not controlled by us and have their own terms and privacy policies.
        </p>
      </section>

      <section className="guide-section">
        <h2>Availability and changes</h2>
        <p>
          BeeWishes is a small, free project. We work to keep it available and reliable, but it is provided &quot;as is&quot; without guarantees of uptime, storage, or that every feature will always be available. We may change, pause or stop parts of the service, and we may update these terms from time to time. The date at the top of this page shows the latest revision.
        </p>
      </section>

      <section className="guide-section">
        <h2>Limitation of liability</h2>
        <p>
          To the maximum extent permitted by applicable law, BeeWishes and BlackCAT are not liable for indirect, incidental, special or consequential damages, or for lost data, gifts, messages or access codes. Nothing in these terms excludes liability that cannot be excluded by law.
        </p>
      </section>

      <section className="guide-section">
        <h2>Ending use</h2>
        <p>
          You can stop using BeeWishes at any time. We may restrict or end access if these terms are broken or if needed to protect the service or other users. The sections about content, liability and privacy continue to apply after you stop using the service.
        </p>
      </section>

      <section className="guide-section">
        <h2>Contact</h2>
        <p>
          Questions about these terms or the service? Email <a href="mailto:contact@beewishes.app">contact@beewishes.app</a>.
        </p>
      </section>
    </LegalPage>
  );
}
