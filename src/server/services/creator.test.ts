import { describe, expect, it } from "vitest";
import { getCreatorCommissionBreakdown } from "@/lib/pricing";
import { creatorCommentSettingsSchema } from "../lib/validation";
import {
  ELIGIBILITY_THRESHOLDS,
  evaluateSocialEligibility,
  matchCommentKeyword,
  parseYouTubeSubscriberText,
} from "./creator.service";
import type { DemoSocialAccount } from "../lib/demo-store";
import type { SocialPlatform } from "../models";

function emptySocials(): Record<SocialPlatform, Partial<DemoSocialAccount>> {
  return {
    instagram: { connected: false, followersCount: 0, verifiedBy: "none", eligible: false },
    facebook: { connected: false, followersCount: 0, verifiedBy: "none", eligible: false },
    youtube: { connected: false, followersCount: 0, verifiedBy: "none", eligible: false },
  };
}

describe("Creator Club pricing & 20% commission breakdown", () => {
  it("calculates ₹159 GST, ₹26.95 20% creator commission, and >= ₹100 company net share", () => {
    const b = getCreatorCommissionBreakdown(159, true);
    expect(b.totalInr).toBe(159);
    expect(b.bookPrice).toBe(134.75);
    expect(b.gstAmount).toBe(24.25);
    expect(b.creatorCommissionInr).toBe(26.95);
    expect(b.gatewayFeeInr).toBe(3.76);
    expect(b.netCompanyShareInr).toBe(104.04);
    expect(b.netCompanyShareInr).toBeGreaterThanOrEqual(100);
  });

  it("returns zero commission for direct unattributed sales", () => {
    const b = getCreatorCommissionBreakdown(159, false);
    expect(b.creatorCommissionInr).toBe(0);
    expect(b.netCompanyShareInr).toBe(130.99);
  });
});

describe("Creator Club eligibility thresholds & keyword matcher", () => {
  it("enforces IG>=50, FB>=50, YT>=10 thresholds", () => {
    expect(ELIGIBILITY_THRESHOLDS).toEqual({
      instagram: 50,
      facebook: 50,
      youtube: 10,
    });

    const lowYt = emptySocials();
    lowYt.youtube = {
      connected: true,
      followersCount: 9,
      verifiedBy: "oauth",
      eligible: false,
    };
    expect(evaluateSocialEligibility(lowYt)).toBe("not_eligible");

    const okYt = emptySocials();
    okYt.youtube = {
      connected: true,
      followersCount: 10,
      verifiedBy: "oauth",
      eligible: false,
    };
    expect(evaluateSocialEligibility(okYt)).toBe("eligible");
    expect(okYt.youtube.eligible).toBe(true);

    const autoIg = emptySocials();
    autoIg.instagram = {
      connected: true,
      followersCount: 55,
      verifiedBy: "pending_admin",
      eligible: false,
    };
    expect(evaluateSocialEligibility(autoIg)).toBe("eligible");
    expect(autoIg.instagram.eligible).toBe(true);

    const lowIg = emptySocials();
    lowIg.instagram = {
      connected: true,
      followersCount: 49,
      verifiedBy: "oauth",
      eligible: false,
    };
    expect(evaluateSocialEligibility(lowIg)).toBe("not_eligible");

    const adminRejected = emptySocials();
    adminRejected.instagram = {
      connected: true,
      followersCount: 200,
      verifiedBy: "admin",
      eligible: false,
    };
    expect(evaluateSocialEligibility(adminRejected)).toBe("not_eligible");
  });

  it("matches whole-word comment keywords case-insensitively", () => {
    const kws = ["LINK", "BUY", "BOOK", "MY BOOK", "PRICE"];
    expect(matchCommentKeyword("Please send link!", kws)).toBe("LINK");
    expect(matchCommentKeyword("How to buy?", kws)).toBe("BUY");
    expect(matchCommentKeyword("What is the price?", kws)).toBe("PRICE");
    expect(matchCommentKeyword("Nice video", kws)).toBeNull();
  });

  it("parses keyless public YouTube subscriber counts (plain, K, M)", () => {
    expect(parseYouTubeSubscriberText("15 subscribers")).toBe(15);
    expect(parseYouTubeSubscriberText("1.23K subscribers")).toBe(1230);
    expect(parseYouTubeSubscriberText("2.5M subscribers")).toBe(2500000);
    expect(parseYouTubeSubscriberText("")).toBeNull();
  });

  it("validates Meesho AutoDM comment settings with Reel & Product IDs and blocks special chars in triggers", () => {
    const valid = creatorCommentSettingsSchema.safeParse({
      keywords: ["LINK", "BOOK", "whatsapp"],
      dmMessageTemplate: "Here is your link: {{link}}",
      youtubeReplyTemplate: "Watch & buy: {{link}}",
      defaultCommentReply: "Sent to DM!",
      selectedReelId: "reel-slot-1",
      selectedReelUrl: "https://instagram.com/reel/abc123",
      selectedProductId: "prod-1",
      instagramEnabled: true,
      facebookEnabled: true,
      youtubeEnabled: false,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.keywords).toEqual(["LINK", "BOOK", "WHATSAPP"]);
      expect(valid.data.defaultCommentReply).toBe("Sent to DM!");
    }

    const bad = creatorCommentSettingsSchema.safeParse({
      keywords: ["LINK#1"],
      dmMessageTemplate: "Here is your link: {{link}}",
      youtubeReplyTemplate: "Watch & buy: {{link}}",
    });
    expect(bad.success).toBe(false);
  });
});
