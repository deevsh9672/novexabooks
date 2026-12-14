/**
 * Pure-JS multi-page PDF generator producing a genuine 22-page e-book
 * plus server-side truncated 3-page free-preview subsets so unauthenticated
 * visitors can never access Pages 4-22 bytes.
 */

export interface PageSpec {
  chapter: string;
  title: string;
  paragraphs: string[];
}

export const SAMPLE_BOOK_PAGES: PageSpec[] = [
  {
    chapter: "NOVEXABOOKS • PREMIUM EDITION",
    title: "THE NOVEXABOOKS PLAYBOOK",
    paragraphs: [
      "Asymmetrical Income Systems, Partner Agency Leverage & Capital Compounding for Modern Builders in India.",
      "This 22-page Master Edition gives you the exact blueprint used by top Indian digital operators and certified agency partners.",
      "Free Preview: Pages 1 to 3 are open to inspect. Subscribe / unlock Premium for full 22-page access + private video vault.",
    ],
  },
  {
    chapter: "CHAPTER 01 • THE LEVERAGE MATRIX",
    title: "Why Linear Salary Effort Never Creates Wealth",
    paragraphs: [
      "1. Most smart professionals spend their twenties optimizing hourly compensation instead of owning distribution, recurring commission, or digital assets.",
      "2. In a market of 1.4 billion people, wealth flows to operators who combine trust, repeatable systems, and compounding cash flow.",
      "3. Your first ₹10 Lakh comes from disciplined execution. Your first ₹1 Crore comes from productized leverage and recurring income streams.",
    ],
  },
  {
    chapter: "CHAPTER 02 • HIGH-LEVERAGE MODELS",
    title: "The Three Pillars of Indian Cash Flow",
    paragraphs: [
      "1. Pillar I — High-Ticket Advisory & Insurance/Financial Partner Distribution (recurring trail + renewal commissions).",
      "2. Pillar II — Productized Digital Playbooks & Paid Member Vaults (95% gross margin, zero inventory).",
      "3. Pillar III — Systematic Capital Sweep (moving 50% of monthly surplus into compounding reserves).",
    ],
  },
  {
    chapter: "CHAPTER 03 • SKILL STACKING (PREMIUM)",
    title: "Choosing a ₹3L/Month Skill Stack in 90 Days",
    paragraphs: [
      "1. Avoid saturated commodity work. Pair two high-trust domains: e.g., Financial Protection Planning + Digital Lead Funnels.",
      "2. Clients do not buy hours; they buy clarity, protection, and measurable peace of mind.",
      "3. Action Exercise: Map 20 warm contacts in Tier-1 and Tier-2 Indian cities and audit their uncovered gaps.",
    ],
  },
  {
    chapter: "CHAPTER 04 • PARTNER AGENCY ENGINE (PREMIUM)",
    title: "Building Recurring Commission & Renewal Income",
    paragraphs: [
      "1. Unlike one-off freelance gigs, licensed insurance & financial agency partnerships pay upfront plus multi-year renewal trails.",
      "2. Onboarding takes under 48 hours with verified KYC (Name, Aadhaar, Mobile) and structured product training.",
      "3. Top solo partners cross ₹1.5L/month within 6 months by serving 15–20 families with high-trust advisory.",
    ],
  },
  {
    chapter: "CHAPTER 05 • PRODUCTIZING KNOWLEDGE (PREMIUM)",
    title: "Turning Client Conversations Into Digital Assets",
    paragraphs: [
      "1. Every repeated question from a client or prospect is a chapter of your first e-book or training module.",
      "2. Package one focused transformation rather than an overwhelming encyclopedia.",
      "3. Deliver via a protected browser reader with dynamic watermarking to eliminate piracy.",
    ],
  },
  {
    chapter: "CHAPTER 06 • TRUST IN INDIA (PREMIUM)",
    title: "Conversion Architecture for UPI & Cashfree Buyers",
    paragraphs: [
      "1. Indian buyers convert fastest when pricing is transparent in INR and checkout supports 1-tap UPI.",
      "2. Show a genuine 3-page sample + video preview upfront before asking for payment.",
      "3. Follow up abandoned checkouts within 60 minutes with a single clear privilege code.",
    ],
  },
  {
    chapter: "CHAPTER 07 • OFFER PACKAGING (PREMIUM)",
    title: "Structuring ₹116.82 Entry Tiers & ₹25k+ Backends",
    paragraphs: [
      "1. Use an accessible ₹99 (+ 18% GST = ₹116.82) digital edition to acquire high-intent buyers profitably.",
      "2. Inside the member vault, introduce deeper video workshops and 1-on-1 partner mentorship.",
      "3. Never discount recklessly; reward fast action with bonus sessions instead.",
    ],
  },
  {
    chapter: "CHAPTER 08 • DAILY PIPELINE (PREMIUM)",
    title: "The 90-Minute Daily Outreach Protocol",
    paragraphs: [
      "1. Block 9:00 AM to 10:30 AM strictly for client conversations and partner follow-ups.",
      "2. Log every lead with Name, Phone, Stage, and Next Follow-Up Date.",
      "3. Consistency beats intensity: 10 meaningful conversations a day compounds into 300/month.",
    ],
  },
  {
    chapter: "CHAPTER 09 • SOCIAL PROOF (PREMIUM)",
    title: "Collecting Verified Case Studies Without Awkwardness",
    paragraphs: [
      "1. Ask for a 2-sentence outcome quote immediately after delivering a client win.",
      "2. Include real city names (Pune, Bengaluru, Jaipur, Kochi) to anchor regional trust.",
      "3. Feature verified feedback directly above your checkout CTA.",
    ],
  },
  {
    chapter: "CHAPTER 10 • BILINGUAL REACH (PREMIUM)",
    title: "Unlocking Bharat With English + Hindi Clarity",
    paragraphs: [
      "1. Over 65% of high-intent Indian buyers prefer toggling between English terms and crisp Hindi explanations.",
      "2. Keep Hindi natural and conversational—avoid robotic textbook translations.",
      "3. Bilingual landing pages improve mobile dwell time and checkout completion by up to 35%.",
    ],
  },
  {
    chapter: "CHAPTER 11 • CAPITAL ALLOCATION (PREMIUM)",
    title: "The 3-Account Treasury System",
    paragraphs: [
      "1. Account 1: Operating Account (receives payouts and covers tools/ads).",
      "2. Account 2: Tax & GST Reserve (20% swept automatically so tax season never shocks you).",
      "3. Account 3: Sovereign Compounding Account (long-term wealth assets touched only for equity/income).",
    ],
  },
  {
    chapter: "CHAPTER 12 • RUNWAY DEFENSE (PREMIUM)",
    title: "Building a 6-Month Liquid Fortress",
    paragraphs: [
      "1. Keep 6 months of core family expenses in liquid instruments before taking aggressive risks.",
      "2. Financial runway buys negotiation leverage—you never accept bad clients out of desperation.",
      "3. Audit recurring subscriptions quarterly and cut zero-ROI expenses.",
    ],
  },
  {
    chapter: "CHAPTER 13 • OBJECTION HANDLING (PREMIUM)",
    title: "Answering 'I Need Time to Think' With Empathy",
    paragraphs: [
      "1. Separate polite stalls from genuine questions about time, price, or fit.",
      "2. Clarify the exact downside of waiting another 6 months without a system.",
      "3. Offer a clear, bounded decision window with zero pushy pressure.",
    ],
  },
  {
    chapter: "CHAPTER 14 • VIDEO AUTHORITY (PREMIUM)",
    title: "Using Short Founder Briefings to 3x Trust",
    paragraphs: [
      "1. A 90-second video showing your face and framework outperforms 2,000 words of cold copy.",
      "2. Pair a public teaser video on your landing page with deeper implementation videos inside the member vault.",
      "3. End every video with one clear next step: unlock the edition or submit your partner application.",
    ],
  },
  {
    chapter: "CHAPTER 15 • AUTOMATION STACK (PREMIUM)",
    title: "Zero-Touch Fulfillment With Webhooks & Magic Links",
    paragraphs: [
      "1. Never verify payments only on the browser—always rely on cryptographic server webhooks.",
      "2. Issue passwordless magic links immediately upon payment capture, then let readers set a password for repeat logins.",
      "3. Enforce device limits (e.g. 3 devices) and forensic page watermarks automatically.",
    ],
  },
  {
    chapter: "CHAPTER 16 • WEEK 1 SPRINT (PREMIUM)",
    title: "Days 1–7: Foundation & Offer Clarity",
    paragraphs: [
      "Day 1-2: Define your core buyer persona and biggest financial/career bottleneck.",
      "Day 3-4: Draft your one-page offer promise and 3-tier pricing table.",
      "Day 5-7: Record two concise 60-90 second briefing videos on your phone or laptop.",
    ],
  },
  {
    chapter: "CHAPTER 17 • WEEK 2 SPRINT (PREMIUM)",
    title: "Days 8–14: Publishing Proof & Lead Capture",
    paragraphs: [
      "Day 8-10: Publish 3 actionable breakdowns showing real INR numbers and checklists.",
      "Day 11-12: Launch your lead capture & partner inquiry form directly below your videos.",
      "Day 13-14: Call every warm lead within 15 minutes of submission.",
    ],
  },
  {
    chapter: "CHAPTER 18 • WEEK 3 SPRINT (PREMIUM)",
    title: "Days 15–21: Closing Your First 10 Customers",
    paragraphs: [
      "1. Focus on speed of onboarding and clear expectation-setting.",
      "2. Walk every early buyer through Chapter 1 and Bonus Video #1 on Day 1.",
      "3. Track conversion rate from landing view -> checkout -> paid webhook.",
    ],
  },
  {
    chapter: "CHAPTER 19 • WEEK 4 SPRINT (PREMIUM)",
    title: "Days 22–30: Scaling & Compounding",
    paragraphs: [
      "1. Reinvest 20% of net profits into targeted distribution and referrals.",
      "2. Turn happy readers into partner agents or affiliate advocates.",
      "3. Sweep 50% of surplus cash into your Sovereign Treasury account on the 1st of every month.",
    ],
  },
  {
    chapter: "CHAPTER 20 • RISK & COMPLIANCE (PREMIUM)",
    title: "Operating Cleanly for Long-Term Reputation",
    paragraphs: [
      "1. Always collect explicit KYC details properly for partner/insurance onboarding.",
      "2. Publish transparent Privacy, Terms, and Refund policies.",
      "3. Protect customer data with encrypted passwords, HTTPS, and zero public leaks.",
    ],
  },
  {
    chapter: "APPENDIX • SOVEREIGN CHECKLIST (FINAL)",
    title: "Your Daily Execution Non-Negotiables",
    paragraphs: [
      "1. 90 minutes of deep skill/distribution creation before checking social feeds.",
      "2. 10 meaningful buyer or partner conversations logged daily.",
      "3. Weekly revenue, conversion, and treasury sweep review every Sunday.",
      "Thank you for reading The Novexabooks Playbook. Watch your full Bonus Videos inside the Bonus Videos tab.",
    ],
  },
];

export const PRICING_VAULT_PAGES: PageSpec[] = SAMPLE_BOOK_PAGES.slice(0, 6);
export const CAPITAL_COHORT_PAGES: PageSpec[] = SAMPLE_BOOK_PAGES.slice(10, 16);

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, (ch) => {
      if (ch === "₹") return "INR ";
      if (ch === "•") return "-";
      if (ch === "—" || ch === "–") return "-";
      return "";
    })
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxChars = 74): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length <= maxChars) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function generateSampleEbookPdf(
  pages: PageSpec[] = SAMPLE_BOOK_PAGES
): { buffer: Buffer; pageCount: number } {
  const objects: string[] = [];

  const pageObjectIds: number[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("");
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n"
  );

  let nextId = 5;

  pages.forEach((page, idx) => {
    const contentId = nextId++;
    const pageId = nextId++;
    pageObjectIds.push(pageId);

    const cmds: string[] = [];
    cmds.push("0.04 0.04 0.05 rg");
    cmds.push("0 740 595 102 re f");
    cmds.push("0.83 0.69 0.22 rg");
    cmds.push("48 736 499 2 re f");

    cmds.push("BT /F2 10 Tf 0.83 0.69 0.22 rg 48 790 Td");
    cmds.push(`(${escapePdfText(page.chapter)}) Tj ET`);

    cmds.push("BT /F1 10 Tf 0.80 0.80 0.82 rg 490 790 Td");
    cmds.push(`(Page ${idx + 1} / ${pages.length}) Tj ET`);

    cmds.push("BT /F2 20 Tf 0.08 0.08 0.10 rg 48 688 Td");
    cmds.push(`(${escapePdfText(page.title)}) Tj ET`);

    let y = 640;
    for (const para of page.paragraphs) {
      const wrapped = wrapLine(para, 72);
      for (const line of wrapped) {
        cmds.push(`BT /F1 12 Tf 0.16 0.16 0.20 rg 48 ${y} Td`);
        cmds.push(`(${escapePdfText(line)}) Tj ET`);
        y -= 20;
      }
      y -= 14;
    }

    cmds.push("BT /F1 9 Tf 0.45 0.45 0.50 rg 48 44 Td");
    cmds.push(
      `(NOVEXABOOKS.COM - Licensed Digital Edition - Download & Redistribution Prohibited) Tj ET`
    );

    const stream = cmds.join("\n");
    objects.push(
      `${contentId} 0 obj\n<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  });

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds
    .map((id) => `${id} 0 R`)
    .join(" ")}] /Count ${pageObjectIds.length} >>\nendobj\n`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return {
    buffer: Buffer.from(pdf, "utf8"),
    pageCount: pages.length,
  };
}

/**
 * Generates a strict 3-page free preview PDF so unauthenticated visitors
 * never receive bytes for Pages 4-22.
 */
export function generateFreePreviewPdf(previewPages = 3): {
  buffer: Buffer;
  pageCount: number;
} {
  return generateSampleEbookPdf(SAMPLE_BOOK_PAGES.slice(0, previewPages));
}
