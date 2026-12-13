import { LegalShell } from "@/components/LegalShell";
import { brandConfig } from "@/config/brand";

export const metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <LegalShell eyebrow="LEGAL" title="Terms of Use">
      <p>
        Each purchase grants a personal, non-transferable, single-user license
        to read the digital edition and view bonus videos inside the{" "}
        {brandConfig.name} secure browser portal across up to 3 active devices.
      </p>
      <p>
        Redistribution, scraping, screen-recording, commercial resale, or
        sharing of magic access links is strictly prohibited. All editions carry
        forensic order watermarks. Violation results in immediate access
        revocation.
      </p>
    </LegalShell>
  );
}
