import { LegalShell } from "@/components/LegalShell";
import { brandConfig } from "@/config/brand";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <LegalShell eyebrow="OUR MISSION" title={`About ${brandConfig.name}`}>
      <p>
        {brandConfig.name} ({brandConfig.domain}) is an independent Indian
        digital publishing house dedicated to practical, high-leverage playbooks
        on skill stacking, digital products, and capital allocation.
      </p>
      <p>
        Founded by {brandConfig.author.name}, every edition is delivered inside
        our ultra-fast, distraction-free browser reader paired with private
        video briefings—eliminating bloat and focusing purely on measurable
        INR outcomes.
      </p>
    </LegalShell>
  );
}
