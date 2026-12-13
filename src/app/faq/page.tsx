import { LegalShell } from "@/components/LegalShell";
import { dictionary } from "@/lib/i18n";

export const metadata = { title: "Frequently Asked Questions" };

export default function FaqPage() {
  return (
    <LegalShell eyebrow="HELP CENTER" title="Frequently Asked Questions">
      <div className="space-y-4 not-prose">
        {dictionary.en.faq.items.map((item) => (
          <div
            key={item.q}
            className="glass-card rounded-2xl p-5 border border-gold/20 space-y-2"
          >
            <h2 className="font-display text-xl font-bold">{item.q}</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-300 leading-relaxed">
              {item.a}
            </p>
          </div>
        ))}
      </div>
    </LegalShell>
  );
}
