import { LegalShell } from "@/components/LegalShell";
import { brandConfig } from "@/config/brand";

export const metadata = { title: "Contact Support" };

export default function ContactPage() {
  return (
    <LegalShell eyebrow="SUPPORT" title="Contact Us">
      <p>
        Need help accessing your book, updating your email, or resolving a UPI
        / card payment query? Our support team responds within 12 business hours.
      </p>
      <div className="glass-card rounded-2xl p-6 border border-gold/25 space-y-2 not-prose">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">
          Direct Support Desk
        </p>
        <p className="text-base font-semibold">{brandConfig.supportEmail}</p>
        <p className="text-xs text-zinc-400">
          Include your Order ID (e.g. SOV-2026-xxxxx) or checkout email for
          fastest assistance.
        </p>
      </div>
    </LegalShell>
  );
}
