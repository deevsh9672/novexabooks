import { LegalShell } from "@/components/LegalShell";
import { brandConfig } from "@/config/brand";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <LegalShell eyebrow="LEGAL" title="Privacy Policy">
      <p>
        {brandConfig.name} collects only the information required to process
        your order and deliver your licensed digital edition: your name, email
        address, and phone number.
      </p>
      <p>
        Payments are processed securely by Cashfree Payments. We never store raw
        card, UPI PIN, or bank credentials on our servers.
      </p>
      <p>
        Reader sessions store minimal anonymized device metadata solely to
        enforce per-order device limits and prevent unauthorized sharing. To
        request deletion of your account data, email {brandConfig.supportEmail}.
      </p>
    </LegalShell>
  );
}
