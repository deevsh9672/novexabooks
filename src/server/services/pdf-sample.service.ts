/**
 * Pure-JS multi-page PDF generator for seeded sample e-books & workbooks.
 * Ensures local development, Admin uploads preview, and Secure Reader verification
 * work immediately with distinct multi-page PDFs without external binaries.
 */

export interface PageSpec {
  chapter: string;
  title: string;
  paragraphs: string[];
}

export const SAMPLE_BOOK_PAGES: PageSpec[] = [
  {
    chapter: "SOVEREIGN PRESS • EDITION I",
    title: "THE SOVEREIGN PLAYBOOK",
    paragraphs: [
      "Asymmetrical Income Systems & Capital Compounding for Modern Builders in India.",
      "Written for creators, operators, engineers, and ambitious professionals ready to break out of linear salary traps.",
      "Notice: This edition is licensed strictly to the verified purchaser. Every page carries a dynamic forensic watermark.",
    ],
  },
  {
    chapter: "CHAPTER 01 • THE LEVERAGE MATRIX",
    title: "Why Linear Effort Never Creates Wealth",
    paragraphs: [
      "1. Most smart professionals spend their twenties optimizing hourly compensation instead of owning distribution or equity.",
      "2. In a market of 1.4 billion people, the winners are not the hardest workers; they are the ones who attach code, media, or capital to repeatable problems.",
      "3. Your first ₹10 Lakh is earned through high-skill execution. Your first ₹1 Crore is earned through productized leverage.",
    ],
  },
  {
    chapter: "CHAPTER 02 • HIGH-TICKET SKILL STACKS",
    title: "Choosing a ₹3L/Month Skill in 90 Days",
    paragraphs: [
      "1. Avoid saturated commodity skills. Pair two complementary domains: e.g., Performance Copy + AI Automation, or B2B Design + Conversion CRO.",
      "2. Clients do not pay for hours; they pay to eliminate painful bottlenecks or unlock measurable revenue.",
      "3. Action Exercise: List 3 industries in India already spending ₹50,000+ per month on agencies and craft a razor-sharp 14-day pilot offer.",
    ],
  },
  {
    chapter: "CHAPTER 03 • PRODUCTIZING YOUR KNOWLEDGE",
    title: "From Freelance Hustle to Digital Assets",
    paragraphs: [
      "1. Document every repeatable workflow you execute for clients. That documentation is the raw ore of your first digital product.",
      "2. Digital products have 95%+ gross margins, zero inventory risk, and compound silently while you sleep.",
      "3. Focus on solving ONE urgent transformation rather than writing an encyclopedia. Speed to result drives word-of-mouth.",
    ],
  },
  {
    chapter: "CHAPTER 04 • DISTRIBUTION & TRUST IN INDIA",
    title: "Building an Audience That Buys Without Discounts",
    paragraphs: [
      "1. Attention without trust is noise. Publish proof-of-work case studies, teardown threads, and unfiltered lessons every week.",
      "2. Owned channels (email lists and WhatsApp/private communities) insulate you from algorithm shifts.",
      "3. Price with confidence: ₹499 to ₹2,999 impulse-accessible tiers paired with high-trust video previews convert 3x better than vague promises.",
    ],
  },
  {
    chapter: "CHAPTER 05 • CAPITAL ALLOCATION",
    title: "Turning Cash Flow into Sovereign Assets",
    paragraphs: [
      "1. Treat your personal skill business like a holding company: pay yourself a fixed baseline and sweep 50%+ of surplus cash into compounding assets.",
      "2. Maintain a 6-month runway liquid fund so you never make desperate career or client decisions.",
      "3. Reinvest aggressively into tools, mentorship, and distribution until your asset yield covers your living baseline.",
    ],
  },
  {
    chapter: "CHAPTER 06 • THE 30-DAY EXECUTION SPRINT",
    title: "Your Day-by-Day Launch Protocol",
    paragraphs: [
      "Week 1: Audit your highest-value skill and interview 10 target buyers to uncover exact objections.",
      "Week 2: Build a lean Minimum Viable Offer and a crisp one-page conversion funnel.",
      "Week 3: Ship 15 pieces of proof-of-work content and close your first 10 paying customers.",
      "Week 4: Collect testimonials, refine onboarding, and automate delivery.",
    ],
  },
  {
    chapter: "APPENDIX • SOVEREIGN CHECKLIST",
    title: "Daily Non-Negotiables",
    paragraphs: [
      "1. Two uninterrupted hours of deep creation before opening messages.",
      "2. One outreach or distribution asset shipped every single day.",
      "3. Weekly cash-flow and conversion review every Sunday evening.",
      "Thank you for reading The Sovereign Playbook. Watch your Bonus Video Vault inside the Bonus Videos tab.",
    ],
  },
];

export const PRICING_VAULT_PAGES: PageSpec[] = [
  {
    chapter: "SOVEREIGN VAULT • COMPANION GUIDE",
    title: "ASYMMETRIC PRICING & HIGH-TICKET CLOSING",
    paragraphs: [
      "Companion Workbook to the 3-Hour High-Ticket Closing Video Vault.",
      "Designed for Indian consultants, agencies, and fractional operators charging ₹50,000 to ₹2,50,000/month retainers.",
    ],
  },
  {
    chapter: "MODULE 01 • ANCHORING IN INR",
    title: "Escaping Hourly & Per-Deliverable Quotes",
    paragraphs: [
      "1. Never send a line-item spreadsheet for creative or strategic work. Present 3 outcome tiers.",
      "2. Anchor the highest tier at 2.5x your target retainer so the middle tier feels obvious.",
    ],
  },
  {
    chapter: "MODULE 02 • THE 20-MINUTE DIAGNOSTIC CALL",
    title: "Diagnose Cost of Inaction Before Pitching",
    paragraphs: [
      "1. Spend the first 12 minutes quantifying the client's monthly revenue leak.",
      "2. Only present your fixed-scope sprint once the buyer agrees the bottleneck costs 5x your fee.",
    ],
  },
];

export const CAPITAL_COHORT_PAGES: PageSpec[] = [
  {
    chapter: "SOVEREIGN COHORT • ₹1 CR BLUEPRINT",
    title: "THE CAPITAL & DISTRIBUTION WORKBOOK",
    paragraphs: [
      "Systems Architecture for Solo Digital Founders scaling from ₹2L/month to ₹1 Cr+ annual net surplus.",
    ],
  },
  {
    chapter: "WEEK 01 • AUDIENCE FLYWHEEL",
    title: "Converting Attention into Owned Email Lists",
    paragraphs: [
      "1. Every piece of public proof-of-work links to one high-intent lead magnet or low-ticket playbook.",
      "2. Automated 5-day nurture sequence builds authority before pitching flagship offers.",
    ],
  },
  {
    chapter: "WEEK 02 • TREASURY & RUNWAY",
    title: "Automating Your 50% Capital Sweep",
    paragraphs: [
      "1. Separate Operating Account, Tax Reserve (GST + Advance Tax), and Sovereign Treasury.",
      "2. Compound monthly surplus systematically without lifestyle creep.",
    ],
  },
];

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

    cmds.push("BT /F2 22 Tf 0.08 0.08 0.10 rg 48 688 Td");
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
      `(SOVEREIGN PRESS - Licensed Digital Edition - Unauthorized distribution prohibited) Tj ET`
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
