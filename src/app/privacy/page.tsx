import type { Metadata } from "next";
import { LegalPage } from "~/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy | BeeWishes",
  description:
    "How BeeWishes handles tree details, gifts, letters, browser storage and third-party services, and how to contact us about your data.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "2026-12-22";

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lede="BeeWishes is a free shared Christmas tree. This page explains what we store, why we store it, and the choices you have."
      summary="In short: we keep only what is needed to run your tree and deliver gifts. Messages and names are encrypted at rest, there are no ads or analytics trackers, and most settings stay in your own browser."
      updated={UPDATED}
      updatedLabel="Last updated December 22, 2026"
    >
      <section className="guide-section">
        <h2>Who we are</h2>
        <p>
          BeeWishes (beewishes.app) is a personal project made by BlackCAT. For privacy questions or requests, email{" "}
          <a href="mailto:contact@beewishes.app">contact@beewishes.app</a>.
        </p>
      </section>

      <section className="guide-section">
        <h2>What we collect</h2>
        <p>We collect only the information needed to create a tree, let friends leave gifts, and open those gifts on the right day.</p>
        <ul className="guide-list">
          <li>
            <strong>Tree details:</strong> the tree maker&apos;s name, the tree code, the tree look and chosen music, language, opening date, and created/updated timestamps. The secret access code is stored only as a one-way digest, never as plain text.
          </li>
          <li>
            <strong>Gifts and letters:</strong> the gift sender&apos;s name (if they sign it), the message or letter, the gift wrapping and box style, the gift token digest, opened status, timestamps, and any thank-you note from the tree owner. Names, messages and thank-you notes are encrypted at rest.
          </li>
          <li>
            <strong>Technical data:</strong> standard request information such as IP address, browser user agent and timestamps may be processed briefly for security, rate limiting and troubleshooting. We do not run advertising or analytics trackers.
          </li>
        </ul>
      </section>

      <section className="guide-section">
        <h2>What stays in your browser</h2>
        <p>
          Some information is saved in your browser&apos;s local storage so the app works smoothly on your device: trees you own and their access codes, trees you have opened, gifts you sent, opened letters, your chosen language, sound and volume settings, and a short-lived music library cache. We also set a language preference cookie named <code>beewishes-lang</code>. You can clear this browser data at any time in your browser settings.
        </p>
      </section>

      <section className="guide-section">
        <h2>How we use it</h2>
        <ul className="guide-list">
          <li>Create and display trees, store gifts, show gift counts, and unlock gifts on December 25 in the tree maker&apos;s time zone.</li>
          <li>Keep the service safe by preventing abuse, rate limiting, and checking human verification when it is enabled.</li>
          <li>Respond to support, privacy or security requests.</li>
          <li>Comply with applicable legal obligations.</li>
        </ul>
        <p>We do not sell your personal data, and we do not use gift messages or names for advertising.</p>
      </section>

      <section className="guide-section">
        <h2>Who we share it with</h2>
        <p>We use a small number of service providers to run BeeWishes:</p>
        <ul className="guide-list">
          <li>
            <strong>Hosting and database:</strong> the app and its PostgreSQL database run on a server operated by us.
          </li>
          <li>
            <strong>Cloudflare Turnstile:</strong> when human verification is enabled, Cloudflare processes challenge data to help block automated abuse.
          </li>
          <li>
            <strong>UploadThing:</strong> background music files are hosted on UploadThing&apos;s CDN, so your browser fetches audio from them when music plays.
          </li>
          <li>
            <strong>External links:</strong> Ko-fi and GitHub are linked from the site. If you open those links, their own privacy policies apply.
          </li>
        </ul>
        <p>We may also disclose information if required by law or to protect the rights, safety and security of our users or the service.</p>
      </section>

      <section className="guide-section">
        <h2>How long we keep it</h2>
        <p>
          Trees, gifts and letters stay in the database while the tree exists. We may remove content that violates our Terms of Service or is needed to keep the service safe. Browser-stored data stays on your device until you clear it. To ask us to delete a tree or its gifts, contact us at the address below.
        </p>
      </section>

      <section className="guide-section">
        <h2>Security</h2>
        <p>
          Names, gift messages, letters and thank-you notes are encrypted at rest. Traffic is served over HTTPS, and access to the server and database is restricted. No method of transmission or storage is completely secure, so please use a strong access code and do not share it publicly.
        </p>
      </section>

      <section className="guide-section">
        <h2>Your choices and rights</h2>
        <p>
          Depending on where you live, you may have the right to access, correct, delete or object to the processing of your personal data. You can also ask for a copy of the information stored for your tree. Email <a href="mailto:contact@beewishes.app">contact@beewishes.app</a> and we will respond within a reasonable time. We may need to verify that you are the tree owner before changing tree information.
        </p>
      </section>

      <section className="guide-section">
        <h2>Children</h2>
        <p>
          BeeWishes is not directed at young children. If you believe a child has left personal information on the service, contact us and we will help remove it.
        </p>
      </section>

      <section className="guide-section">
        <h2>Changes to this policy</h2>
        <p>
          We may update this policy as the service changes. The updated date at the top of this page shows when it was last revised.
        </p>
      </section>
    </LegalPage>
  );
}
