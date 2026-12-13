import { LegalShell } from "@/components/LegalShell";
import { brandConfig } from "@/config/brand";

export const metadata = { title: "Refund Policy" };

export default function RefundPolicyPage() {
  return (
    <LegalShell eyebrow="BILLING & REFUNDS" title="Refund Policy">
      <p>
        Because our digital editions and bonus video vaults are delivered
        immediately upon payment verification, all sales are generally final.
      </p>
      <p>
        However, if you experience duplicate billing or a verified technical
        failure that prevents reading your edition, contact{" "}
        {brandConfig.supportEmail} within 7 days of purchase with your Order ID.
        Approved refunds are processed back to your original UPI/card method
        within 5–7 business days, and digital access for that order is revoked.
      </p>
    </LegalShell>
  );
}
