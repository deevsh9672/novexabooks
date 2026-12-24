"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  IndianRupee,
  KeyRound,
  Link2,
  LogOut,
  MessageSquareText,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { formatInr, getCreatorCommissionBreakdown } from "@/lib/pricing";
import { brandConfig } from "@/config/brand";

type SocialPlatform = "instagram" | "facebook" | "youtube";

interface SocialAccountState {
  connected: boolean;
  handle?: string;
  profileUrl?: string;
  accountId?: string;
  followersCount: number;
  verifiedBy: "oauth" | "admin" | "pending_admin" | "none";
  eligible: boolean;
  hasOAuthToken?: boolean;
  connectedAt?: string;
}

interface CreatorProfile {
  _id: string;
  name: string;
  phone: string;
  email: string;
  creatorSlug: string;
  status: "active" | "blocked";
  eligibilityStatus: "pending" | "eligible" | "not_eligible";
  adminNote?: string;
  socialAccounts: {
    instagram: SocialAccountState;
    facebook: SocialAccountState;
    youtube: SocialAccountState;
  };
  commentSettings: {
    keywords: string[];
    dmMessageTemplate: string;
    youtubeReplyTemplate: string;
    defaultCommentReply?: string;
    selectedReelId?: string;
    selectedReelUrl?: string;
    selectedProductId?: string;
    instagramEnabled: boolean;
    facebookEnabled: boolean;
    youtubeEnabled: boolean;
  };
  payoutDetails: {
    method: "upi" | "bank";
    upiId?: string;
    accountHolderName?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  stats: {
    totalClicks: number;
    totalSalesCount: number;
    instagramSales: number;
    facebookSales: number;
    youtubeSales: number;
    directSales: number;
    totalEarningsInr: number;
    pendingCommissionInr: number;
    availableBalanceInr: number;
    pendingWithdrawalInr: number;
    completedPayoutInr: number;
  };
}

interface WithdrawalRecord {
  _id: string;
  amountInr: number;
  method: "upi" | "bank";
  payoutSnapshot: {
    upiId?: string;
    accountHolderName?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  status: "pending" | "approved" | "paid" | "rejected";
  utrReference?: string;
  adminNote?: string;
  createdAt: string;
  processedAt?: string;
}

interface AutomationLogRecord {
  _id: string;
  platform: SocialPlatform;
  commenterHandle?: string;
  commentText: string;
  matchedKeyword: string;
  replyStatus: "sent" | "queued" | "failed" | "skipped";
  detail?: string;
  createdAt: string;
}

interface CreatorProductSummary {
  _id: string;
  title: string;
  slug: string;
  price: number;
  coverImage: string;
  commissionPct: number;
  commissionInr: number;
}

interface CreatorMePayload {
  creator: CreatorProfile;
  withdrawals: WithdrawalRecord[];
  automationLogs: AutomationLogRecord[];
  products?: CreatorProductSummary[];
  siteUrl: string;
  oauthReady: {
    meta: boolean;
    google: boolean;
    youtubeApi: boolean;
  };
  webhookVerifyToken: string;
}

function PlatformIcon({ platform }: { platform: SocialPlatform }) {
  if (platform === "instagram") {
    return (
      <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow">
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
          <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
        </svg>
      </span>
    );
  }
  if (platform === "facebook") {
    return (
      <span className="w-9 h-9 rounded-xl bg-[#1877F2] text-white flex items-center justify-center shrink-0 shadow">
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
          <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z" />
        </svg>
      </span>
    );
  }
  return (
    <span className="w-9 h-9 rounded-xl bg-[#FF0000] text-white flex items-center justify-center shrink-0 shadow">
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
      </svg>
    </span>
  );
}

const PRESET_KEYWORDS = [
  "LINK",
  "PRICE",
  "DETAILS",
  "DM",
  "BOOK",
  "BUY",
  "PP",
  "INTERESTED",
  "NEED",
  "CODE",
  "ORDER",
  "PLEASE",
  "PRODUCT",
  "PURCHASE",
  "SEND",
  "WOW",
];

interface InstagramReelSlot {
  id: string;
  label: string;
  caption: string;
  url: string;
  thumbnail?: string;
}

const DEFAULT_REEL_SLOTS: InstagramReelSlot[] = [
  {
    id: "reel-slot-1",
    label: "Reel 01 • Book Review",
    caption: "Comment BOOK or LINK to get this ₹159 playbook in your DM",
    url: "https://instagram.com/reels/",
  },
  {
    id: "reel-slot-2",
    label: "Reel 02 • Earning Story",
    caption: "Comment LINK for full 16-page edition + video vault",
    url: "https://instagram.com/reels/",
  },
  {
    id: "reel-slot-3",
    label: "Reel 03 • Quick Hook",
    caption: "Comment PRICE or BUY to unlock instant browser access",
    url: "https://instagram.com/reels/",
  },
];

export function CreatorClubApp() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CreatorMePayload | null>(null);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Auth form state
  const [authMode, setAuthMode] = useState<
    "register" | "login" | "forgot" | "reset"
  >("register");
  const [regForm, setRegForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
  });
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetNewPwd, setResetNewPwd] = useState("");
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newAccountPwd, setNewAccountPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard UI nav section
  const [section, setSection] = useState<
    "overview" | "social" | "comments" | "withdraw"
  >("overview");

  // Social form inputs per platform
  const [socialDrafts, setSocialDrafts] = useState<
    Record<
      SocialPlatform,
      { handle: string; profileUrl: string; followersCount: string }
    >
  >({
    instagram: { handle: "", profileUrl: "", followersCount: "50" },
    facebook: { handle: "", profileUrl: "", followersCount: "50" },
    youtube: { handle: "", profileUrl: "", followersCount: "10" },
  });
  const [linkingPlatform, setLinkingPlatform] = useState<SocialPlatform | null>(
    null
  );

  // QR Code
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // Comment settings draft & Meesho 4-Step AutoDM Flow
  const [autoDmStep, setAutoDmStep] = useState<1 | 2 | 3 | 4>(1);
  const [keywordsDraft, setKeywordsDraft] = useState<string[]>([
    "LINK",
    "BUY",
    "BOOK",
  ]);
  const [customKeyword, setCustomKeyword] = useState("");
  const [customKwError, setCustomKwError] = useState("");
  const [dmTemplateDraft, setDmTemplateDraft] = useState("");
  const [ytReplyDraft, setYtReplyDraft] = useState("");
  const [defaultCommentReplyDraft, setDefaultCommentReplyDraft] = useState(
    "Link sent to your DM! Check your inbox 📩"
  );
  const [selectedReelId, setSelectedReelId] = useState("reel-slot-1");
  const [customReelUrl, setCustomReelUrl] = useState("");
  const [igMediaItems, setIgMediaItems] = useState<InstagramReelSlot[]>(
    DEFAULT_REEL_SLOTS
  );
  const [igOauthMediaLoaded, setIgOauthMediaLoaded] = useState(false);
  const [igAuto, setIgAuto] = useState(true);
  const [fbAuto, setFbAuto] = useState(true);
  const [ytAuto, setYtAuto] = useState(true);
  const [testPlatform, setTestPlatform] =
    useState<SocialPlatform>("instagram");
  const [testHandle, setTestHandle] = useState("@demo_reader");
  const [testComment, setTestComment] = useState("LINK please");
  const [testResult, setTestResult] = useState("");
  const [testMessagePreview, setTestMessagePreview] = useState("");
  const [savingComments, setSavingComments] = useState(false);
  const [syncingYt, setSyncingYt] = useState(false);

  // Withdrawal form
  const [wdMethod, setWdMethod] = useState<"upi" | "bank">("upi");
  const [wdAmount, setWdAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [wdBusy, setWdBusy] = useState(false);

  // Meesho-style Get Commission Link Wizard
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wizardPlatform, setWizardPlatform] =
    useState<SocialPlatform>("instagram");
  const [selectedProductId, setSelectedProductId] = useState<string>("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch("/api/creator/me", { cache: "no-store" });
      if (!res.ok) {
        setData(null);
        setLoading(false);
        return;
      }
      const payload = (await res.json()) as CreatorMePayload;
      setData(payload);
      if (payload.products?.[0]?._id) {
        setSelectedProductId((prev) => prev || payload.products![0]._id);
      }

      const c = payload.creator;
      setKeywordsDraft(c.commentSettings.keywords || ["LINK"]);
      setDmTemplateDraft(c.commentSettings.dmMessageTemplate || "");
      setYtReplyDraft(c.commentSettings.youtubeReplyTemplate || "");
      setDefaultCommentReplyDraft(
        c.commentSettings.defaultCommentReply ||
          "Link sent to your DM! Check your inbox 📩"
      );
      if (c.commentSettings.selectedReelId) {
        setSelectedReelId(c.commentSettings.selectedReelId);
      }
      if (c.commentSettings.selectedReelUrl) {
        setCustomReelUrl(c.commentSettings.selectedReelUrl);
      }
      if (c.commentSettings.selectedProductId) {
        setSelectedProductId(c.commentSettings.selectedProductId);
      }
      setIgAuto(c.commentSettings.instagramEnabled);
      setFbAuto(c.commentSettings.facebookEnabled);
      setYtAuto(c.commentSettings.youtubeEnabled);
      setWdMethod(c.payoutDetails?.method || "upi");
      setUpiId(c.payoutDetails?.upiId || "");
      setAccountHolderName(c.payoutDetails?.accountHolderName || "");
      setBankName(c.payoutDetails?.bankName || "");
      setAccountNumber(c.payoutDetails?.accountNumber || "");
      setIfscCode(c.payoutDetails?.ifscCode || "");

      setSocialDrafts({
        instagram: {
          handle: c.socialAccounts.instagram.handle || "",
          profileUrl: c.socialAccounts.instagram.profileUrl || "",
          followersCount: String(
            c.socialAccounts.instagram.followersCount || 50
          ),
        },
        facebook: {
          handle: c.socialAccounts.facebook.handle || "",
          profileUrl: c.socialAccounts.facebook.profileUrl || "",
          followersCount: String(
            c.socialAccounts.facebook.followersCount || 50
          ),
        },
        youtube: {
          handle: c.socialAccounts.youtube.handle || "",
          profileUrl: c.socialAccounts.youtube.profileUrl || "",
          followersCount: String(
            c.socialAccounts.youtube.followersCount || 10
          ),
        },
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const rt = sp.get("resetToken");
      if (rt) {
        setResetToken(rt);
        setAuthMode("reset");
      }
    }
  }, [fetchMe]);

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setForgotMessage("");
    setAuthBusy(true);
    try {
      const res = await fetch("/api/creator/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(out.error || "Could not send password reset email.");
        return;
      }
      setForgotMessage(
        out.message ||
          "Password reset link sent via Brevo. Check your inbox."
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setAuthBusy(true);
    try {
      const res = await fetch("/api/creator/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, password: resetNewPwd }),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(out.error || "Could not reset password.");
        return;
      }
      setResetToken("");
      setResetNewPwd("");
      setAuthMode("login");
      setForgotMessage(
        out.emailWarning
          ? `Password updated! (${out.emailWarning})`
          : "Password updated! Confirmation sent to your email. Sign in now."
      );
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", "/creator-club");
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg("");
    setPwdBusy(true);
    try {
      const res = await fetch("/api/creator/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: currentPwd,
          newPassword: newAccountPwd,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setPwdMsg(out.error || "Could not change password.");
        return;
      }
      setCurrentPwd("");
      setNewAccountPwd("");
      setPwdMsg(
        out.emailWarning
          ? `Password updated! (${out.emailWarning})`
          : "Password updated & confirmation sent via Brevo!"
      );
      setTimeout(() => {
        setPwdModalOpen(false);
        setPwdMsg("");
      }, out.emailWarning ? 4000 : 1800);
    } finally {
      setPwdBusy(false);
    }
  }

  useEffect(() => {
    if (!data?.creator) return;
    const base = (
      data.siteUrl ||
      (typeof window !== "undefined" ? window.location.origin : "")
    ).replace(/\/$/, "");
    const bookUrl = `${base}/book/${data.creator.creatorSlug}`;
    QRCode.toDataURL(bookUrl, {
      width: 280,
      margin: 2,
      color: { dark: "#0A0A0D", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [data?.creator, data?.siteUrl]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setAuthBusy(true);
    try {
      const res = await fetch("/api/creator/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(regForm),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(out.error || "Registration failed.");
        return;
      }
      notify("Creator Club account created! Check Eligibility below.");
      await fetchMe();
      setSection("social");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setAuthBusy(true);
    try {
      const res = await fetch("/api/creator/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(out.error || "Login failed.");
        return;
      }
      notify("Welcome back to Creator Club!");
      await fetchMe();
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/creator/logout", { method: "POST" });
    setData(null);
    notify("Signed out.");
  }

  async function handleLinkSocial(platform: SocialPlatform, e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLinkingPlatform(platform);
    try {
      const draft = socialDrafts[platform];
      const res = await fetch("/api/creator/social/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          handle: draft.handle,
          profileUrl: draft.profileUrl,
          followersCount: Number(draft.followersCount || 0),
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(out.error || "Failed to link profile.");
        return;
      }
      if (out.creator?.eligibilityStatus === "eligible") {
        notify(
          `${platform.toUpperCase()} verified! You are ELIGIBLE — affiliate link & Auto-DM unlocked!`
        );
      } else {
        notify(
          `${platform.toUpperCase()} linked: minimum followers/subscribers not met yet.`
        );
      }
      await fetchMe();
    } finally {
      setLinkingPlatform(null);
    }
  }

  async function handleDisconnectSocial(platform: SocialPlatform) {
    const res = await fetch(
      `/api/creator/social/link?platform=${encodeURIComponent(platform)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      notify(`${platform} disconnected.`);
      await fetchMe();
    }
  }

  function toggleKeyword(kw: string) {
    const upper = kw.trim().toUpperCase();
    if (!upper) return;
    setKeywordsDraft((prev) =>
      prev.includes(upper) ? prev.filter((k) => k !== upper) : [...prev, upper]
    );
  }

  function addCustomKeyword() {
    setCustomKwError("");
    const upper = customKeyword.trim().toUpperCase();
    if (!upper) return;
    if (/[#%&*:<>?]/.test(upper)) {
      setCustomKwError(
        "Trigger word cannot contain special characters like # % & * : < > ?"
      );
      return;
    }
    const customCount = keywordsDraft.filter(
      (k) => !PRESET_KEYWORDS.includes(k)
    ).length;
    if (!PRESET_KEYWORDS.includes(upper) && customCount >= 10) {
      setCustomKwError("Maximum 10 custom trigger words allowed.");
      return;
    }
    if (!keywordsDraft.includes(upper)) {
      setKeywordsDraft((prev) => [...prev, upper]);
    }
    setCustomKeyword("");
  }

  async function loadInstagramMedia() {
    try {
      const res = await fetch("/api/creator/instagram-media", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const out = (await res.json()) as {
        oauthConnected?: boolean;
        items?: Array<{
          id: string;
          caption?: string;
          media_url?: string;
          thumbnail_url?: string;
          permalink?: string;
        }>;
      };
      if (out.oauthConnected && out.items && out.items.length > 0) {
        setIgOauthMediaLoaded(true);
        setIgMediaItems(
          out.items.map((m, idx) => ({
            id: m.id,
            label: `Reel ${idx + 1}`,
            caption: m.caption || "Instagram Reel / Post",
            url: m.permalink || "https://instagram.com",
            thumbnail: m.thumbnail_url || m.media_url,
          }))
        );
        setSelectedReelId(out.items[0].id);
      }
    } catch {}
  }

  async function saveCommentSettings(moveToLiveStep = false): Promise<boolean> {
    setSavingComments(true);
    try {
      const chosenReel = igMediaItems.find((r) => r.id === selectedReelId);
      const res = await fetch("/api/creator/comment-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keywords: keywordsDraft,
          dmMessageTemplate: dmTemplateDraft,
          youtubeReplyTemplate: ytReplyDraft,
          defaultCommentReply: defaultCommentReplyDraft,
          selectedReelId,
          selectedReelUrl: customReelUrl.trim() || chosenReel?.url || "",
          selectedProductId:
            selectedProductId || data?.products?.[0]?._id || "",
          instagramEnabled: igAuto,
          facebookEnabled: fbAuto,
          youtubeEnabled: ytAuto,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        notify(out.error || "Could not save settings.");
        return false;
      }
      notify("AUTO-DM IS LIVE! Settings saved.");
      await fetchMe();
      if (moveToLiveStep) {
        setAutoDmStep(4);
      }
      return true;
    } finally {
      setSavingComments(false);
    }
  }

  async function handleSaveCommentSettings(e: React.FormEvent) {
    e.preventDefault();
    await saveCommentSettings(false);
  }

  async function handleTestCommentAutomation() {
    setTestResult("Running automation test...");
    setTestMessagePreview("");
    const res = await fetch("/api/creator/comment-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform: testPlatform,
        commentText: testComment,
        commenterHandle: testHandle,
      }),
    });
    const out = await res.json();
    if (!res.ok) {
      setTestResult(out.error || "Test failed.");
      return;
    }
    setTestResult(
      out.matchedKeyword
        ? `Matched "${out.matchedKeyword}" → Status: ${out.replyStatus.toUpperCase()} (${out.detail})`
        : "No configured keyword matched this comment."
    );
    if (out.messagePreview) {
      setTestMessagePreview(out.messagePreview);
    }
    await fetchMe();
  }

  async function handleYoutubeSync() {
    setSyncingYt(true);
    try {
      const res = await fetch("/api/creator/youtube-sync", { method: "POST" });
      const out = await res.json();
      if (!res.ok) {
        notify(out.error || "YouTube sync failed.");
        return;
      }
      notify(`YouTube sync complete: ${out.repliedCount || 0} comment(s) replied.`);
      await fetchMe();
    } finally {
      setSyncingYt(false);
    }
  }

  async function handleWithdrawal(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setWdBusy(true);
    try {
      const res = await fetch("/api/creator/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountInr: Number(wdAmount),
          method: wdMethod,
          upiId: wdMethod === "upi" ? upiId : undefined,
          accountHolderName:
            wdMethod === "bank" ? accountHolderName : undefined,
          bankName: wdMethod === "bank" ? bankName : undefined,
          accountNumber: wdMethod === "bank" ? accountNumber : undefined,
          ifscCode: wdMethod === "bank" ? ifscCode : undefined,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        setErrorMsg(out.error || "Withdrawal failed.");
        return;
      }
      setWdAmount("");
      notify("Withdrawal request submitted for Admin approval!");
      await fetchMe();
    } finally {
      setWdBusy(false);
    }
  }

  function copyText(key: string, val: string) {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  const commission = getCreatorCommissionBreakdown(159, true);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar brandName={brandConfig.name} showShop={false} />
        <main className="dark flex-1 flex items-center justify-center p-8 bg-obsidian text-ivory">
          <div className="animate-pulse text-gold font-medium">
            Loading Novexabooks Creator Club...
          </div>
        </main>
        <Footer brandName={brandConfig.name} />
      </div>
    );
  }

  // LOGGED-OUT VIEW: REGISTER + LOGIN
  if (!data?.creator) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar brandName={brandConfig.name} showShop={false} />

        <main className="dark flex-1 py-10 sm:py-16 bg-obsidian bg-obsidian-radial text-ivory">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Info */}
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold tracking-wider uppercase text-emerald-300">
                <Sparkles className="w-3.5 h-3.5" />
                NOVEXABOOKS CREATOR CLUB
              </span>

              <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
                Promote Our Digital Book &amp; Earn{" "}
                <span className="text-gold-gradient">20% Commission</span>
              </h1>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                Make Reels, Shorts, or Videos on Instagram, Facebook, or
                YouTube. Share your unique Creator Link or enable Auto-DM on
                comments like &ldquo;LINK&rdquo;, and earn{" "}
                <strong className="text-gold">
                  ₹{formatInr(commission.creatorCommissionInr)}
                </strong>{" "}
                for every ₹159 book sale!
              </p>

              {/* Commission Breakdown Card */}
              <div className="rounded-2xl border border-gold/30 bg-obsidian-100/90 p-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-gold">
                  Transparent ₹159 Sale Commission Breakdown
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
                  <span className="text-zinc-400">Customer Pays (Incl. GST)</span>
                  <span className="text-right font-semibold">₹159.00</span>
                  <span className="text-zinc-400">18% GST Included</span>
                  <span className="text-right text-zinc-300">
                    - ₹{formatInr(commission.gstAmount)}
                  </span>
                  <span className="text-zinc-400">Book Base Value</span>
                  <span className="text-right text-zinc-300">
                    ₹{formatInr(commission.bookPrice)}
                  </span>
                  <span className="text-emerald-400 font-bold">
                    Your 20% Commission
                  </span>
                  <span className="text-right text-emerald-400 font-bold text-base">
                    ₹{formatInr(commission.creatorCommissionInr)} / sale
                  </span>
                </div>
              </div>

              {/* Minimum Eligibility Criteria */}
              <div className="rounded-2xl border border-zinc-800 bg-obsidian-100/80 p-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Minimum Eligibility Criteria
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-zinc-800 bg-obsidian-200 p-3 flex items-center gap-2.5">
                    <PlatformIcon platform="instagram" />
                    <div>
                      <p className="font-bold">Instagram</p>
                      <p className="text-gold">Min 50 Followers</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-obsidian-200 p-3 flex items-center gap-2.5">
                    <PlatformIcon platform="facebook" />
                    <div>
                      <p className="font-bold">Facebook</p>
                      <p className="text-gold">Min 50 Followers</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-obsidian-200 p-3 flex items-center gap-2.5">
                    <PlatformIcon platform="youtube" />
                    <div>
                      <p className="font-bold">YouTube</p>
                      <p className="text-gold">Min 10 Subscribers</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Auth Box */}
            <div className="lg:col-span-6">
              <div className="glass-card rounded-2xl border border-gold/35 bg-obsidian-100 p-4 sm:p-8 shadow-2xl space-y-5">
                <div className="grid grid-cols-2 rounded-xl bg-obsidian-200 p-1 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setErrorMsg("");
                    }}
                    className={`py-2.5 px-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                      authMode === "register"
                        ? "bg-gold-gradient text-obsidian-900"
                        : "text-zinc-400 hover:text-ivory"
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setErrorMsg("");
                    }}
                    className={`py-2.5 px-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                      authMode === "login"
                        ? "bg-gold-gradient text-obsidian-900"
                        : "text-zinc-400 hover:text-ivory"
                    }`}
                  >
                    Creator Login
                  </button>
                </div>

                {errorMsg && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                    {errorMsg}
                  </div>
                )}

                {authMode === "register" ? (
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        placeholder="e.g. Rohan Verma"
                        value={regForm.name}
                        onChange={(e) =>
                          setRegForm({ ...regForm, name: e.target.value })
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={10}
                        placeholder="10-digit WhatsApp / Mobile"
                        value={regForm.phone}
                        onChange={(e) =>
                          setRegForm({ ...regForm, phone: e.target.value })
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        Email ID
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={regForm.email}
                        onChange={(e) =>
                          setRegForm({ ...regForm, email: e.target.value })
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        Password (min 6 characters)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        placeholder="Create strong password"
                        value={regForm.password}
                        onChange={(e) =>
                          setRegForm({ ...regForm, password: e.target.value })
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm hover:brightness-105 transition-all disabled:opacity-60"
                    >
                      {authBusy
                        ? "Creating Creator Account..."
                        : "Register & Open Creator Dashboard →"}
                    </button>
                  </form>
                ) : authMode === "forgot" ? (
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      Enter your Creator Club email address. We will send you a
                      password reset link via Brevo.
                    </p>
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        Registered Email ID
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="creator@novexabooks.com"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    {forgotMessage && (
                      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                        {forgotMessage}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm hover:brightness-105 transition-all disabled:opacity-60"
                    >
                      {authBusy
                        ? "Sending Reset Email..."
                        : "Send Password Reset Link →"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setErrorMsg("");
                        setForgotMessage("");
                      }}
                      className="w-full text-xs text-zinc-400 hover:text-gold"
                    >
                      ← Back to Creator Login
                    </button>
                  </form>
                ) : authMode === "reset" ? (
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <p className="text-xs text-zinc-300">
                      Set a new password for your Creator Club account.
                    </p>
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        New Password (min 6 characters)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        placeholder="Enter new password"
                        value={resetNewPwd}
                        onChange={(e) => setResetNewPwd(e.target.value)}
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm hover:brightness-105 transition-all disabled:opacity-60"
                    >
                      {authBusy
                        ? "Updating Password..."
                        : "Update Password & Login →"}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleLogin} className="space-y-4">
                    {forgotMessage && (
                      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                        {forgotMessage}
                      </div>
                    )}
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        Email ID
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="creator@novexabooks.com"
                        value={loginForm.email}
                        onChange={(e) =>
                          setLoginForm({ ...loginForm, email: e.target.value })
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 uppercase tracking-wider">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Your Creator Club password"
                        value={loginForm.password}
                        onChange={(e) =>
                          setLoginForm({
                            ...loginForm,
                            password: e.target.value,
                          })
                        }
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode("forgot");
                          setForgotEmail(loginForm.email);
                          setErrorMsg("");
                          setForgotMessage("");
                        }}
                        className="text-xs text-gold hover:underline font-medium"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm hover:brightness-105 transition-all disabled:opacity-60"
                    >
                      {authBusy ? "Signing in..." : "Login to Creator Dashboard"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </main>

        <Footer brandName={brandConfig.name} />
      </div>
    );
  }

  // LOGGED-IN CREATOR DASHBOARD
  const c = data.creator;
  const siteBase = (
    data.siteUrl ||
    (typeof window !== "undefined" ? window.location.origin : "")
  ).replace(/\/$/, "");
  const mainBookLink = `${siteBase}/book/${c.creatorSlug}`;
  const igBookLink = `${mainBookLink}?src=instagram`;
  const fbBookLink = `${mainBookLink}?src=facebook`;
  const ytBookLink = `${mainBookLink}?src=youtube`;

  const eligibilityBadge =
    c.status === "blocked"
      ? {
          label: "ACCOUNT BLOCKED",
          cls: "bg-rose-500/20 text-rose-300 border-rose-500/40",
        }
      : c.eligibilityStatus === "eligible"
        ? {
            label: "ELIGIBLE FOR 20% COMMISSION",
            cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
          }
        : c.eligibilityStatus === "not_eligible"
          ? {
              label: "NOT ELIGIBLE",
              cls: "bg-rose-500/20 text-rose-300 border-rose-500/40",
            }
          : {
              label: "PENDING ELIGIBILITY CHECK",
              cls: "bg-amber-500/20 text-amber-300 border-amber-500/40",
            };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar brandName={brandConfig.name} showShop={false} />

      <main className="dark flex-1 pt-6 pb-24 sm:pt-10 md:pb-10 bg-obsidian text-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {toast && (
            <div className="fixed bottom-4 right-4 z-50 px-4 py-3 rounded-xl bg-gold text-obsidian-900 font-semibold text-sm shadow-xl">
              {toast}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Header Bar */}
          <div className="rounded-2xl border border-gold/30 bg-obsidian-100 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-gold">
                  CREATOR CLUB DASHBOARD
                </span>
                <span
                  data-testid="creator-eligibility-badge"
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${eligibilityBadge.cls}`}
                >
                  {eligibilityBadge.label}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold">
                {c.name}{" "}
                <span className="text-sm font-mono text-zinc-400">
                  (@{c.creatorSlug})
                </span>
              </h1>
              <p className="text-xs text-zinc-400">
                {c.email} • {c.phone}
                {c.adminNote ? ` • Note: ${c.adminNote}` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/book/${c.creatorSlug}`}
                target="_blank"
                className="px-3.5 py-2 rounded-xl border border-gold/40 text-xs font-semibold text-gold hover:bg-gold/10 inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Preview Book Link</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPwdMsg("");
                  setPwdModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-200 hover:border-gold/50 hover:text-gold inline-flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Change Password</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-300 hover:border-rose-500/50 hover:text-rose-300 inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-zinc-800 bg-obsidian-100 p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Total Book Sales</span>
                <TrendingUp className="w-4 h-4 text-gold" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-ivory">
                {c.stats.totalSalesCount}
              </p>
              <p className="text-[11px] text-zinc-400">
                IG: {c.stats.instagramSales} • FB: {c.stats.facebookSales} • YT:{" "}
                {c.stats.youtubeSales} • Clicks: {c.stats.totalClicks}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-obsidian-100 p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Total Earnings</span>
                <IndianRupee className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-emerald-400">
                ₹{formatInr(c.stats.totalEarningsInr)}
              </p>
              <p className="text-[11px] text-zinc-400">
                20% commission per ₹159 book (₹26.95)
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-obsidian-100 p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Pending Commission</span>
                <Award className="w-4 h-4 text-amber-400" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-amber-400">
                ₹{formatInr(c.stats.pendingCommissionInr)}
              </p>
              <p className="text-[11px] text-zinc-400">
                Unpaid / checkout-initiated orders
              </p>
            </div>

            <div className="rounded-2xl border border-gold/35 bg-obsidian-100 p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-gold">
                <span>Available Balance</span>
                <Wallet className="w-4 h-4 text-gold" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-bold text-gold">
                ₹{formatInr(c.stats.availableBalanceInr)}
              </p>
              <p className="text-[11px] text-zinc-400">
                Paid out: ₹{formatInr(c.stats.completedPayoutInr)}
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex md:flex-wrap gap-2 pb-1">
            {[
              {
                id: "overview" as const,
                label: "Get Affiliate Link & QR",
                icon: <Link2 className="w-4 h-4" />,
              },
              {
                id: "social" as const,
                label: "Eligibility Check",
                icon: <ShieldCheck className="w-4 h-4" />,
              },
              {
                id: "comments" as const,
                label: "AutoDM (Reel Comments)",
                icon: <MessageSquareText className="w-4 h-4" />,
              },
              {
                id: "withdraw" as const,
                label: "Payments & Withdraw",
                icon: <Wallet className="w-4 h-4" />,
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  section === item.id
                    ? "bg-gold-gradient text-obsidian-900 font-bold"
                    : "border border-zinc-800 bg-obsidian-100 text-zinc-300 hover:text-ivory"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* SECTION 1: MEESHO-STYLE AUTODM BANNER + GET COMMISSION LINK WIZARD */}
          {section === "overview" && (
            <div className="space-y-6">
              {/* Meesho-Style Top Auto-DM Promo Banner */}
              <div className="rounded-2xl border border-purple-500/35 bg-gradient-to-r from-[#211134] via-[#18122B] to-obsidian-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
                <div className="flex items-center gap-3.5">
                  <PlatformIcon platform="instagram" />
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/35 text-[10px] font-bold uppercase tracking-wider text-purple-200 mb-1">
                      AUTODM • INSTANT REEL LINK IN DM
                    </span>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-ivory">
                      Send commission links automatically to DMs
                    </h2>
                    <p className="text-xs text-zinc-300">
                      Connect Instagram, choose trigger words (BOOK, LINK, WHATSAPP), pick your Reel &amp; book — earn ₹26.95 per sale!
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {data.oauthReady.meta && !c.socialAccounts.instagram.hasOAuthToken ? (
                    <a
                      href="/api/creator/oauth/meta/start"
                      className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg inline-flex items-center gap-1.5"
                    >
                      <span>Connect Instagram</span>
                    </a>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSection("comments");
                          setAutoDmStep(1);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg inline-flex items-center gap-1.5"
                      >
                        <span>Setup AutoDM Kit →</span>
                      </button>
                      <a
                        href="https://zorcha.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2.5 rounded-xl border border-gold/50 text-gold font-bold text-xs hover:bg-gold/10 inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Connect IG Free (Zorcha)</span>
                      </a>
                    </>
                  )}
                </div>
              </div>

              {/* Meesho-Style 2-Step Get Commission Link Wizard */}
              <div className="rounded-2xl border border-gold/35 bg-obsidian-100 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
                      GET COMMISSION LINK • 20% PER SALE
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-bold mt-0.5">
                      Create Affiliate Link for Story, Bio, or Video
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold ${
                        wizardStep >= 1
                          ? "bg-gold text-obsidian-900"
                          : "bg-obsidian-200 text-zinc-400"
                      }`}
                    >
                      1. Platform
                    </span>
                    <span className="text-zinc-600">→</span>
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold ${
                        wizardStep >= 2
                          ? "bg-gold text-obsidian-900"
                          : "bg-obsidian-200 text-zinc-400"
                      }`}
                    >
                      2. Select Book
                    </span>
                    <span className="text-zinc-600">→</span>
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold ${
                        wizardStep === 3
                          ? "bg-emerald-500 text-obsidian-900"
                          : "bg-obsidian-200 text-zinc-400"
                      }`}
                    >
                      3. Share
                    </span>
                  </div>
                </div>

                {c.eligibilityStatus !== "eligible" && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      Instant Eligibility: Link your Instagram (≥50 followers),
                      Facebook (≥50 followers), or YouTube (≥10 subscribers) under{" "}
                      <button
                        type="button"
                        onClick={() => setSection("social")}
                        className="underline font-bold text-gold"
                      >
                        Eligibility Check
                      </button>{" "}
                      to activate automatic commission tracking right away (no admin wait).
                    </div>
                  </div>
                )}

                {wizardStep === 1 && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-zinc-300">
                      Step 1: Where will you share your affiliate link?
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(
                        [
                          {
                            platform: "instagram" as const,
                            title: "Instagram Story / Reel",
                            desc: "Get link for Story Link Sticker & Reel Bio",
                          },
                          {
                            platform: "youtube" as const,
                            title: "YouTube Shorts / Videos",
                            desc: "Get link for Description & Pinned Comment",
                          },
                          {
                            platform: "facebook" as const,
                            title: "Facebook Post / Reel",
                            desc: "Get link for your Post, Reel or Bio",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.platform}
                          type="button"
                          onClick={() => {
                            setWizardPlatform(opt.platform);
                            setWizardStep(2);
                          }}
                          className="rounded-2xl border border-zinc-800 hover:border-gold/60 bg-obsidian-200 p-4 text-left flex items-center gap-3 transition-all group"
                        >
                          <PlatformIcon platform={opt.platform} />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-sm group-hover:text-gold transition-colors">
                              {opt.title}
                            </p>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                              {opt.desc}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {wizardStep === 2 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-zinc-300">
                        Step 2: Select Book Product ({wizardPlatform.toUpperCase()})
                      </p>
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="text-xs text-gold hover:underline"
                      >
                        ← Change Platform
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {(data.products && data.products.length > 0
                        ? data.products
                        : [
                            {
                              _id: "default-playbook",
                              title: "The Novexabooks Playbook",
                              slug: "the-novexabooks-playbook",
                              price: 159,
                              coverImage: "/images/book-cover.svg",
                              commissionPct: 20,
                              commissionInr: commission.creatorCommissionInr,
                            },
                          ]
                      ).map((prod) => {
                        const isSelected =
                          (selectedProductId || prod._id) === prod._id;
                        return (
                          <button
                            key={prod._id}
                            type="button"
                            onClick={() => setSelectedProductId(prod._id)}
                            className={`rounded-2xl border p-3.5 text-left flex items-center gap-3.5 transition-all ${
                              isSelected
                                ? "border-gold bg-gold/10 shadow-lg shadow-gold/10"
                                : "border-zinc-800 bg-obsidian-200 hover:border-zinc-700"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={prod.coverImage || "/images/book-cover.svg"}
                              alt={prod.title}
                              className="w-14 h-20 rounded-lg object-cover border border-gold/30 shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="font-bold text-sm truncate">
                                {prod.title}
                              </p>
                              <p className="text-base font-display font-bold text-ivory">
                                ₹{formatInr(prod.price)}
                              </p>
                              <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                                {prod.commissionPct}% Commission (₹
                                {formatInr(prod.commissionInr)})
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setWizardStep(3)}
                      className="w-full sm:w-auto px-8 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm shadow-lg"
                    >
                      Generate Affiliate Link →
                    </button>
                  </div>
                )}

                {wizardStep === 3 && (
                  <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                        <div>
                          <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                            LINK CREATED!
                          </p>
                          <h3 className="font-display text-lg font-bold">
                            Share commission link on {wizardPlatform.toUpperCase()}
                          </h3>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="text-xs text-gold hover:underline"
                      >
                        Create Another Link
                      </button>
                    </div>

                    {(() => {
                      const generatedUrl = `${mainBookLink}?src=${wizardPlatform}`;
                      return (
                        <>
                          <div className="rounded-xl border border-dashed border-gold/50 bg-obsidian-200 p-3 flex items-center gap-2">
                            <input
                              type="text"
                              readOnly
                              value={generatedUrl}
                              className="flex-1 bg-transparent text-xs sm:text-sm font-mono text-ivory outline-none truncate"
                            />
                            <button
                              type="button"
                              onClick={() => copyText("wizardlink", generatedUrl)}
                              className="px-4 py-2 rounded-lg bg-gold-gradient text-obsidian-900 font-bold text-xs shrink-0"
                            >
                              {copiedKey === "wizardlink" ? "COPIED ✓" : "COPY"}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2.5">
                            <button
                              type="button"
                              onClick={async () => {
                                copyText("wizardstory", generatedUrl);
                                if (typeof navigator !== "undefined" && navigator.share) {
                                  await navigator
                                    .share({
                                      title: "The Novexabooks Playbook (₹159)",
                                      text: "Read & unlock this 16-page Wealth Playbook:",
                                      url: generatedUrl,
                                    })
                                    .catch(() => {});
                                } else {
                                  notify(
                                    "Link copied! Open Instagram → Add to Story → Tap Sticker → LINK → Paste & Share."
                                  );
                                }
                              }}
                              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>
                                {wizardPlatform === "instagram"
                                  ? "Share on Insta Story / WhatsApp"
                                  : `Share ${wizardPlatform} Link`}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSection("comments")}
                              className="px-4 py-2.5 rounded-xl border border-gold/40 text-gold text-xs font-semibold"
                            >
                              Setup Reel Auto-DM Keywords →
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-zinc-800 text-[11px] text-zinc-300">
                            <div className="rounded-xl bg-obsidian-200 p-3">
                              <strong className="text-gold">Step 1:</strong> Copy link &amp; open Instagram Story / Reel
                            </div>
                            <div className="rounded-xl bg-obsidian-200 p-3">
                              <strong className="text-gold">Step 2:</strong> Tap Sticker → choose{" "}
                              <span className="px-1.5 py-0.5 rounded bg-white text-black font-bold text-[10px]">
                                🔗 LINK
                              </span>{" "}
                              and paste URL
                            </div>
                            <div className="rounded-xl bg-obsidian-200 p-3">
                              <strong className="text-gold">Step 3:</strong> Every ₹159 buyer from your link earns you ₹26.95!
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl border border-zinc-800 bg-obsidian-100 p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    All Ready-to-Use Affiliate &amp; Platform Links
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Share these links anywhere — Stories, Reels, WhatsApp, YouTube
                    Shorts, or Bio. Every buyer credits ₹
                    {formatInr(commission.creatorCommissionInr)} to your account.
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      key: "main",
                      label: "Primary Book Selling Link",
                      url: mainBookLink,
                    },
                    {
                      key: "ig",
                      label: "Instagram Tracking Link (?src=instagram)",
                      url: igBookLink,
                    },
                    {
                      key: "fb",
                      label: "Facebook Tracking Link (?src=facebook)",
                      url: fbBookLink,
                    },
                    {
                      key: "yt",
                      label: "YouTube Tracking Link (?src=youtube)",
                      url: ytBookLink,
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl border border-zinc-800 bg-obsidian-200 p-3.5 space-y-1.5"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gold">
                        {item.label}
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={item.url}
                          className="flex-1 bg-transparent text-xs sm:text-sm font-mono text-zinc-200 outline-none truncate"
                        />
                        <button
                          type="button"
                          onClick={() => copyText(item.key, item.url)}
                          className="px-3 py-1.5 rounded-lg bg-gold/15 border border-gold/30 text-gold text-xs font-semibold inline-flex items-center gap-1 shrink-0 hover:bg-gold/25"
                        >
                          {copiedKey === item.key ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* QR CODE CARD */}
              <div className="lg:col-span-5 rounded-2xl border border-gold/30 bg-obsidian-100 p-5 sm:p-6 flex flex-col items-center text-center justify-between space-y-4">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold">
                    <QrCode className="w-4 h-4" /> My QR Code
                  </span>
                  <h3 className="font-display text-xl font-bold">
                    Scan &amp; Buy QR Sticker
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Add to video overlays, WhatsApp statuses, or print handouts.
                  </p>
                </div>

                {qrDataUrl ? (
                  <div className="p-3 rounded-2xl bg-white shadow-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`QR Code for ${c.creatorSlug}`}
                      className="w-48 h-48 sm:w-56 sm:h-56"
                    />
                  </div>
                ) : (
                  <div className="w-48 h-48 rounded-2xl bg-obsidian-200 animate-pulse" />
                )}

                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`novexabooks-${c.creatorSlug}-qr.png`}
                    className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download QR Code PNG</span>
                  </a>
                )}
              </div>
              </div>
            </div>
          )}

          {/* SECTION 2: ELIGIBILITY & SOCIAL ACCOUNTS */}
          {section === "social" && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-gold/30 bg-obsidian-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    Eligibility Check &amp; Official Social Linking
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Automatic Rules: Instagram ≥ 50 Followers • Facebook ≥ 50
                    Followers • YouTube ≥ 10 Subscribers.{" "}
                    <strong className="text-emerald-300">
                      Instant Eligibility — NO Admin Wait &amp; NO Social Password!
                    </strong>
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full border text-xs font-bold whitespace-nowrap ${eligibilityBadge.cls}`}
                >
                  {eligibilityBadge.label}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {(
                  [
                    {
                      platform: "instagram" as const,
                      title: "Instagram",
                      rule: "Minimum 50 Followers",
                      oauthHref: data.oauthReady.meta
                        ? "/api/creator/oauth/meta/start"
                        : null,
                      oauthLabel: "Connect via Meta OAuth",
                      handlePlaceholder: "@yourhandle",
                      urlPlaceholder: "https://instagram.com/yourhandle",
                      countLabel: "Followers Count",
                    },
                    {
                      platform: "facebook" as const,
                      title: "Facebook Page / Profile",
                      rule: "Minimum 50 Followers",
                      oauthHref: data.oauthReady.meta
                        ? "/api/creator/oauth/meta/start"
                        : null,
                      oauthLabel: "Connect via Meta OAuth",
                      handlePlaceholder: "@yourpage",
                      urlPlaceholder: "https://facebook.com/yourpage",
                      countLabel: "Followers Count",
                    },
                    {
                      platform: "youtube" as const,
                      title: "YouTube Channel",
                      rule: "Minimum 10 Subscribers",
                      oauthHref: data.oauthReady.google
                        ? "/api/creator/oauth/google/start"
                        : null,
                      oauthLabel: "Connect via Google OAuth",
                      handlePlaceholder: "@yourchannel",
                      urlPlaceholder: "https://youtube.com/@yourchannel",
                      countLabel: "Subscribers Count",
                    },
                  ] as const
                ).map((cfg) => {
                  const acc = c.socialAccounts[cfg.platform];
                  const draft = socialDrafts[cfg.platform];

                  const statusPill = !acc.connected
                    ? {
                        text: "Not Linked",
                        cls: "border-zinc-700 text-zinc-400",
                      }
                    : acc.eligible
                      ? {
                          text: "ELIGIBLE",
                          cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
                        }
                      : {
                          text: "NOT ELIGIBLE",
                          cls: "border-rose-500/40 bg-rose-500/15 text-rose-300",
                        };

                  return (
                    <div
                      key={cfg.platform}
                      className="rounded-2xl border border-zinc-800 bg-obsidian-100 p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <PlatformIcon platform={cfg.platform} />
                            <div>
                              <h3 className="font-bold text-base">
                                {cfg.title}
                              </h3>
                              <p className="text-xs text-gold">{cfg.rule}</p>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${statusPill.cls}`}
                          >
                            {statusPill.text}
                          </span>
                        </div>

                        {acc.connected && (
                          <div className="rounded-xl bg-obsidian-200 border border-zinc-800 p-3 text-xs space-y-1">
                            <p>
                              <span className="text-zinc-400">Handle:</span>{" "}
                              <strong>{acc.handle}</strong>
                            </p>
                            <p>
                              <span className="text-zinc-400">Count:</span>{" "}
                              <strong>
                                {acc.followersCount.toLocaleString("en-IN")}
                              </strong>{" "}
                              <span className="text-zinc-500">
                                (
                                {acc.verifiedBy === "oauth"
                                  ? "official API"
                                  : acc.verifiedBy === "admin"
                                    ? "admin verified"
                                    : acc.eligible
                                      ? "auto-approved"
                                      : "auto-checked"}
                                )
                              </span>
                            </p>
                          </div>
                        )}

                        {cfg.oauthHref && (
                          <a
                            href={cfg.oauthHref}
                            className="w-full py-2.5 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-500/20"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{cfg.oauthLabel}</span>
                          </a>
                        )}

                        <form
                          onSubmit={(e) => handleLinkSocial(cfg.platform, e)}
                          className="space-y-2.5"
                        >
                          <div>
                            <label className="text-[11px] text-zinc-400">
                              Handle / Channel Name
                            </label>
                            <input
                              type="text"
                              required
                              placeholder={cfg.handlePlaceholder}
                              value={draft.handle}
                              onChange={(e) =>
                                setSocialDrafts((prev) => ({
                                  ...prev,
                                  [cfg.platform]: {
                                    ...prev[cfg.platform],
                                    handle: e.target.value,
                                  },
                                }))
                              }
                              className="w-full mt-0.5 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-zinc-400">
                              Public Profile / Channel URL
                            </label>
                            <input
                              type="url"
                              required
                              placeholder={cfg.urlPlaceholder}
                              value={draft.profileUrl}
                              onChange={(e) =>
                                setSocialDrafts((prev) => ({
                                  ...prev,
                                  [cfg.platform]: {
                                    ...prev[cfg.platform],
                                    profileUrl: e.target.value,
                                  },
                                }))
                              }
                              className="w-full mt-0.5 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-zinc-400">
                              {cfg.countLabel}
                            </label>
                            <input
                              type="number"
                              min={0}
                              required
                              value={draft.followersCount}
                              onChange={(e) =>
                                setSocialDrafts((prev) => ({
                                  ...prev,
                                  [cfg.platform]: {
                                    ...prev[cfg.platform],
                                    followersCount: e.target.value,
                                  },
                                }))
                              }
                              className="w-full mt-0.5 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-xs"
                            />
                          </div>

                          <div className="flex gap-2 pt-1">
                            <button
                              type="submit"
                              disabled={linkingPlatform === cfg.platform}
                              className="flex-1 py-2.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs disabled:opacity-60"
                            >
                              {linkingPlatform === cfg.platform
                                ? "Checking..."
                                : acc.connected
                                  ? "Update & Check Eligibility"
                                  : "Link & Check Eligibility"}
                            </button>
                            {acc.connected && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleDisconnectSocial(cfg.platform)
                                }
                                title="Disconnect"
                                className="px-3 py-2.5 rounded-xl border border-zinc-700 text-zinc-400 hover:text-rose-400 hover:border-rose-500/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </form>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 3: MEESHO-STYLE 4-STEP AUTODM FLOW */}
          {section === "comments" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl border border-zinc-800 bg-obsidian-100 p-5 sm:p-6 space-y-5">
                {/* Top Header + Meesho Stepper */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
                      MEESHO-STYLE AFFILIATE AUTODM
                    </span>
                    <h2 className="font-display text-xl font-bold mt-0.5">
                      {autoDmStep === 1
                        ? "Step 1: Trigger Words & Auto DM"
                        : autoDmStep === 2
                          ? "Step 2: Select Post / Reel for AutoDM"
                          : autoDmStep === 3
                            ? "Step 3: Add Book Product"
                            : "AUTO-DM IS LIVE!"}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px]">
                    {[
                      { step: 1 as const, label: "1. Triggers" },
                      { step: 2 as const, label: "2. Select Post" },
                      { step: 3 as const, label: "3. Add Book" },
                      { step: 4 as const, label: "4. Live" },
                    ].map((s) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => {
                          if (s.step === 2) loadInstagramMedia();
                          setAutoDmStep(s.step);
                        }}
                        className={`px-2.5 py-1 rounded-full font-bold transition-colors ${
                          autoDmStep === s.step
                            ? "bg-gold text-obsidian-900"
                            : autoDmStep > s.step
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                              : "bg-obsidian-200 text-zinc-400"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* STEP 1: < AUTODM — TOGGLE + DEFAULT & CUSTOM TRIGGER WORDS + COMMENT REPLY */}
                {autoDmStep === 1 && (
                  <div className="space-y-5">
                    {/* Auto DM Master Switch */}
                    <div className="rounded-xl border border-zinc-800 bg-obsidian-200 p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-ivory">Auto DM</p>
                        <p className="text-xs text-zinc-400">
                          Send book links directly into users&apos; Instagram DMs when they comment a trigger word.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={igAuto}
                        onClick={() => setIgAuto((v) => !v)}
                        className={`w-12 h-7 rounded-full transition-colors p-1 shrink-0 ${
                          igAuto ? "bg-emerald-500" : "bg-zinc-700"
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                            igAuto ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>

                    {/* Instagram Connection Status Strip */}
                    {data.oauthReady.meta && !c.socialAccounts.instagram.hasOAuthToken && (
                      <div className="rounded-xl border border-purple-500/40 bg-purple-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-purple-200">
                          Connect your Instagram Professional account to fetch Reels &amp; send live DMs automatically.
                        </p>
                        <a
                          href="/api/creator/oauth/meta/start"
                          className="px-3.5 py-2 rounded-lg bg-purple-600 text-white text-xs font-bold hover:bg-purple-500"
                        >
                          Connect Instagram
                        </a>
                      </div>
                    )}

                    {/* Default Trigger Words */}
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-gold">
                          Default Trigger Words
                        </label>
                        <p className="text-[11px] text-zinc-400">
                          We will initiate an Auto-DM whenever a comment mentions any selected trigger word.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {PRESET_KEYWORDS.map((kw) => {
                          const active = keywordsDraft.includes(kw);
                          return (
                            <button
                              key={kw}
                              type="button"
                              onClick={() => toggleKeyword(kw)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                                active
                                  ? "bg-gold-gradient text-obsidian-900 border-gold"
                                  : "border-zinc-700 bg-obsidian-200 text-zinc-300 hover:border-gold/40"
                              }`}
                            >
                              {active ? "✓ " : "+ "}
                              {kw}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Trigger Words (Max 10) */}
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-gold">
                          Custom Trigger Words (Max 10)
                        </label>
                        <p className="text-[11px] text-zinc-400">
                          Add custom words like WHATSAPP, BIO, GOOD, HINDI. No special chars (# % &amp; * : &lt; &gt; ?).
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Custom Words (Optional) e.g. WHATSAPP"
                          value={customKeyword}
                          onChange={(e) => {
                            setCustomKwError("");
                            setCustomKeyword(e.target.value);
                          }}
                          className="flex-1 px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-700 text-xs text-ivory placeholder:text-zinc-500"
                        />
                        <button
                          type="button"
                          onClick={addCustomKeyword}
                          className="px-4 py-2.5 rounded-xl border border-gold/50 text-gold text-xs font-bold hover:bg-gold/10"
                        >
                          ADD
                        </button>
                      </div>
                      {customKwError && (
                        <p className="text-xs text-rose-400">{customKwError}</p>
                      )}
                      {keywordsDraft.filter((k) => !PRESET_KEYWORDS.includes(k)).length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {keywordsDraft
                            .filter((k) => !PRESET_KEYWORDS.includes(k))
                            .map((kw) => (
                              <button
                                key={kw}
                                type="button"
                                onClick={() => toggleKeyword(kw)}
                                className="px-3 py-1 rounded-lg bg-purple-500/20 border border-purple-400/40 text-purple-200 text-xs font-bold"
                              >
                                ✓ {kw} ×
                              </button>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Default Comment Reply + Auto-DM Message */}
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <label className="text-xs text-zinc-300 font-semibold">
                          Default Comment Reply (Public Reply Under Reel Comment)
                        </label>
                        <input
                          type="text"
                          value={defaultCommentReplyDraft}
                          onChange={(e) => setDefaultCommentReplyDraft(e.target.value)}
                          placeholder="Link sent to your DM! Check your inbox 📩"
                          className="w-full mt-1 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-700 text-xs text-ivory placeholder:text-zinc-500"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-zinc-300 font-semibold">
                          DM Message Template ({"{{link}}"} = your book tracking link)
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={dmTemplateDraft}
                          onChange={(e) => setDmTemplateDraft(e.target.value)}
                          className="w-full mt-1 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-700 text-xs sm:text-sm text-ivory"
                        />
                      </div>
                    </div>

                    {/* Live Instagram DM Preview Card */}
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/book-cover.svg"
                        alt="Book DM Card"
                        className="w-10 h-14 rounded object-cover border border-gold/30 shrink-0"
                      />
                      <div className="min-w-0 flex-1 text-xs space-y-0.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          Instagram DM Card Preview
                        </p>
                        <p className="font-bold text-ivory truncate">
                          {(data.products?.[0]?.title || "The Novexabooks Playbook")} (₹
                          {data.products?.[0]?.price || 159})
                        </p>
                        <p className="text-zinc-300 line-clamp-2">
                          {(dmTemplateDraft || "Get instant access here: {{link}}")
                            .replace(/\{\{link\}\}/g, igBookLink)
                            .replace(/\{\{BOOK_LINK\}\}/g, igBookLink)}
                        </p>
                      </div>
                    </div>

                    {/* Secondary Platform Toggles (FB + YT) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <label className="flex items-center justify-between rounded-xl border border-zinc-800 bg-obsidian-200 px-3 py-2.5">
                        <span>Facebook Comment Auto-DM</span>
                        <input
                          type="checkbox"
                          checked={fbAuto}
                          onChange={(e) => setFbAuto(e.target.checked)}
                        />
                      </label>
                      <label className="flex items-center justify-between rounded-xl border border-zinc-800 bg-obsidian-200 px-3 py-2.5">
                        <span>YouTube Auto-Reply</span>
                        <input
                          type="checkbox"
                          checked={ytAuto}
                          onChange={(e) => setYtAuto(e.target.checked)}
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          loadInstagramMedia();
                          setAutoDmStep(2);
                        }}
                        className="flex-1 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
                      >
                        Next: Select Post / Reel →
                      </button>
                      <button
                        type="button"
                        disabled={savingComments}
                        onClick={() => saveCommentSettings(false)}
                        className="px-4 py-3 rounded-xl border border-gold/40 text-gold text-xs font-bold"
                      >
                        {savingComments ? "Saving..." : "Save Draft"}
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: (1) SELECT POST / INSTAGRAM REEL */}
                {autoDmStep === 2 && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-bold text-ivory">Select Post</p>
                      <p className="text-xs text-zinc-400">
                        To share book links via AutoDM{" "}
                        {igOauthMediaLoaded
                          ? "• Live Reels loaded from your connected Instagram"
                          : "• Pick a Reel template or paste your Instagram Reel URL below"}
                      </p>
                    </div>

                    <div>
                      <label className="text-[11px] text-zinc-400 uppercase tracking-wider">
                        Paste Instagram Reel / Post Link (Optional)
                      </label>
                      <input
                        type="url"
                        value={customReelUrl}
                        onChange={(e) => setCustomReelUrl(e.target.value)}
                        placeholder="https://www.instagram.com/reel/..."
                        className="w-full mt-1 px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-700 text-xs text-ivory placeholder:text-zinc-500"
                      />
                    </div>

                    {/* 3-Column Reel Grid with Meesho Circular Radio Selectors */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {igMediaItems.map((reel) => {
                        const selected = selectedReelId === reel.id;
                        return (
                          <button
                            key={reel.id}
                            type="button"
                            onClick={() => {
                              setSelectedReelId(reel.id);
                              if (reel.url && reel.url !== "https://instagram.com/reels/") {
                                setCustomReelUrl(reel.url);
                              }
                            }}
                            className={`relative rounded-xl overflow-hidden border text-left transition-all ${
                              selected
                                ? "border-gold ring-2 ring-gold/40 bg-gold/10"
                                : "border-zinc-800 bg-obsidian-200 hover:border-zinc-600"
                            }`}
                          >
                            {/* Circular Radio Circle in Top-Left */}
                            <span
                              className={`absolute top-2.5 left-2.5 z-10 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                selected
                                  ? "border-gold bg-gold text-obsidian-900"
                                  : "border-white/70 bg-black/50"
                              }`}
                            >
                              {selected && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>

                            <div className="aspect-[9/12] bg-gradient-to-br from-[#1f1235] via-obsidian-900 to-[#162019] flex flex-col justify-end p-3">
                              {reel.thumbnail && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={reel.thumbnail}
                                  alt={reel.label}
                                  className="absolute inset-0 w-full h-full object-cover opacity-50"
                                />
                              )}
                              <div className="relative z-10 space-y-1">
                                <span className="inline-block px-2 py-0.5 rounded bg-black/70 text-[10px] font-bold text-gold">
                                  {reel.label}
                                </span>
                                <p className="text-[11px] text-ivory line-clamp-2 font-medium">
                                  {reel.caption}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setAutoDmStep(1)}
                        className="px-4 py-2.5 rounded-xl border border-zinc-700 text-xs text-zinc-300"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoDmStep(3)}
                        className="flex-1 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
                      >
                        Next: Add Products →
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: (2) ADD PRODUCTS */}
                {autoDmStep === 3 && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-zinc-800 bg-obsidian-200 p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gold">
                          Selected Reel / Post
                        </p>
                        <p className="text-xs font-semibold text-ivory truncate">
                          {igMediaItems.find((r) => r.id === selectedReelId)?.label ||
                            "Instagram Reel"}{" "}
                          {customReelUrl ? `• ${customReelUrl}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAutoDmStep(2)}
                        className="text-xs text-gold hover:underline shrink-0"
                      >
                        Change
                      </button>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-ivory">
                        Select Book Product to Send in DM
                      </p>
                      <p className="text-xs text-zinc-400">
                        When viewers comment{" "}
                        <strong className="text-gold">
                          {keywordsDraft.slice(0, 4).join(", ")}
                        </strong>
                        , this product&apos;s commission link is sent automatically.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {(
                        data.products && data.products.length > 0
                          ? data.products
                          : [
                              {
                                _id: "default",
                                title: "The Novexabooks Playbook",
                                slug: "the-novexabooks-playbook",
                                price: 159,
                                coverImage: "/images/book-cover.svg",
                                commissionPct: 20,
                                commissionInr: 26.95,
                              },
                            ]
                      ).map((prod) => {
                        const checked =
                          (selectedProductId || data.products?.[0]?._id || "default") ===
                          prod._id;
                        return (
                          <button
                            key={prod._id}
                            type="button"
                            onClick={() => setSelectedProductId(prod._id)}
                            className={`w-full rounded-xl p-3.5 border text-left flex items-center gap-3.5 transition-all ${
                              checked
                                ? "border-gold bg-gold/10"
                                : "border-zinc-800 bg-obsidian-200 hover:border-zinc-700"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={prod.coverImage || "/images/book-cover.svg"}
                              alt={prod.title}
                              className="w-12 h-16 rounded-lg object-cover border border-gold/30 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-sm text-ivory truncate">
                                {prod.title}
                              </p>
                              <p className="text-xs text-zinc-300 mt-0.5">
                                ₹{prod.price} •{" "}
                                <span className="text-emerald-300 font-semibold">
                                  20% Commission (₹{prod.commissionInr})
                                </span>
                              </p>
                            </div>
                            <span
                              className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                                checked
                                  ? "bg-gold border-gold text-obsidian-900"
                                  : "border-zinc-600"
                              }`}
                            >
                              {checked && <Check className="w-4 h-4 stroke-[3]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-obsidian-200 p-3 flex items-center justify-between gap-3">
                      <span className="text-xs font-bold text-ivory">
                        1 selected • Ready for AutoDM
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setAutoDmStep(2)}
                          className="px-3.5 py-2 rounded-xl border border-zinc-700 text-xs text-zinc-300"
                        >
                          ← Back
                        </button>
                        <button
                          type="button"
                          disabled={savingComments}
                          onClick={() => saveCommentSettings(true)}
                          className="px-6 py-2.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs sm:text-sm"
                        >
                          {savingComments ? "Activating..." : "Done"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: AUTO-DM IS LIVE! */}
                {autoDmStep === 4 && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center space-y-2">
                      <div className="w-12 h-12 rounded-full bg-emerald-500 text-obsidian-900 flex items-center justify-center mx-auto shadow-lg">
                        <Check className="w-7 h-7 stroke-[3]" />
                      </div>
                      <h3 className="font-display text-2xl font-bold text-emerald-300">
                        AUTO-DM IS LIVE!
                      </h3>
                      <p className="text-xs text-zinc-300">
                        {igAuto ? "Auto DM ON" : "Auto DM Paused"} •{" "}
                        {keywordsDraft.length} trigger words active (
                        {keywordsDraft.slice(0, 5).join(", ")}
                        {keywordsDraft.length > 5 ? "..." : ""})
                      </p>
                    </div>

                    {/* Add this to fix your caption! */}
                    <div className="rounded-xl border border-gold/30 bg-obsidian-200 p-4 space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-gold">
                        Add this to fix your caption!
                      </p>
                      <p className="text-xs text-ivory bg-obsidian-100 rounded-lg p-3 border border-zinc-800">
                        Comment &apos;{keywordsDraft[0] || "LINK"}&apos; or &apos;
                        {keywordsDraft.includes("BOOK") ? "BOOK" : keywordsDraft[1] || "BUY"}
                        &apos; to get the book link in DM! 👇📖
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              "livecaption",
                              `Comment '${keywordsDraft[0] || "LINK"}' or '${
                                keywordsDraft.includes("BOOK") ? "BOOK" : keywordsDraft[1] || "BUY"
                              }' to get the book link in DM! 👇📖`
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs inline-flex items-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>
                            {copiedKey === "livecaption" ? "Copied ✓" : "Copy Caption"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            copyText("storylink2", igBookLink);
                            notify("Book link copied! Paste in Insta Story Link Sticker.");
                          }}
                          className="px-4 py-2 rounded-xl border border-gold/40 text-gold font-bold text-xs"
                        >
                          {copiedKey === "storylink2" ? "Copied Link ✓" : "Share on Insta Story"}
                        </button>
                      </div>
                    </div>

                    {/* ZORCHA.COM OFFICIAL FREE IG AUTO-DM LAUNCH KIT */}
                    <div className="rounded-2xl border border-purple-500/40 bg-gradient-to-br from-[#1f1333] via-obsidian-200 to-obsidian-100 p-4 sm:p-5 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            ZORCHA.COM · ₹0 FREE · UNLIMITED DMs · META APPROVED
                          </span>
                          <h4 className="font-display text-lg font-bold text-ivory mt-1">
                            Activate Real Instagram Auto-DM via Zorcha (2 Mins)
                          </h4>
                        </div>
                        <a
                          href="https://zorcha.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-lg shrink-0"
                        >
                          <span>Open Zorcha.com Free</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            copyText("zorchakws", keywordsDraft.join(", "))
                          }
                          className="flex items-center justify-between rounded-xl bg-obsidian-100 border border-zinc-800 px-3 py-2.5 hover:border-gold/50"
                        >
                          <span className="truncate text-zinc-200">
                            1. Keywords: <strong className="text-gold">{keywordsDraft.slice(0, 3).join(", ")}</strong>
                          </span>
                          <span className="text-gold font-bold shrink-0 ml-2">
                            {copiedKey === "zorchakws" ? "Copied ✓" : "Copy"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyText("zorchareply", defaultCommentReplyDraft)
                          }
                          className="flex items-center justify-between rounded-xl bg-obsidian-100 border border-zinc-800 px-3 py-2.5 hover:border-gold/50"
                        >
                          <span className="truncate text-zinc-200">
                            2. Comment Reply
                          </span>
                          <span className="text-gold font-bold shrink-0 ml-2">
                            {copiedKey === "zorchareply" ? "Copied ✓" : "Copy"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              "zorchadm",
                              (dmTemplateDraft || "Get instant access: {{link}}")
                                .replace(/\{\{link\}\}/g, igBookLink)
                                .replace(/\{\{BOOK_LINK\}\}/g, igBookLink)
                            )
                          }
                          className="flex items-center justify-between rounded-xl bg-obsidian-100 border border-zinc-800 px-3 py-2.5 hover:border-gold/50"
                        >
                          <span className="truncate text-zinc-200">
                            3. DM Message Text
                          </span>
                          <span className="text-gold font-bold shrink-0 ml-2">
                            {copiedKey === "zorchadm" ? "Copied ✓" : "Copy"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText("zorchalink", igBookLink)}
                          className="flex items-center justify-between rounded-xl bg-obsidian-100 border border-zinc-800 px-3 py-2.5 hover:border-gold/50"
                        >
                          <span className="truncate text-zinc-200">
                            4. Book Tracking Link
                          </span>
                          <span className="text-gold font-bold shrink-0 ml-2">
                            {copiedKey === "zorchalink" ? "Copied ✓" : "Copy"}
                          </span>
                        </button>
                      </div>

                      <ol className="text-[11px] text-zinc-300 space-y-1 list-decimal list-inside bg-obsidian-100/70 rounded-xl p-3 border border-zinc-800">
                        <li>Instagram ko <strong>Professional (Creator/Business)</strong> par switch karein.</li>
                        <li><strong>Zorcha.com</strong> par free account banakar apna Instagram 1 click me connect karein.</li>
                        <li>Zorcha me apni <strong>Reel select</strong> karein aur upar copy kiye hue <strong>Keywords + DM Message + Book Link</strong> paste karke Publish karein.</li>
                        <li>Live! Har viewer ko automatic DM milega aur ₹159 ki har sale par <strong>₹26.95 commission</strong> aapke Novexabooks wallet me judega.</li>
                      </ol>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setSection("overview")}
                        className="flex-1 py-3 rounded-xl bg-obsidian-200 border border-zinc-700 text-ivory font-bold text-xs sm:text-sm hover:border-gold"
                      >
                        GO TO HOMEPAGE
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoDmStep(1)}
                        className="px-4 py-3 rounded-xl border border-gold/40 text-gold text-xs font-bold"
                      >
                        Edit AutoDM Rules
                      </button>
                    </div>
                  </div>
                )}

                {/* Quick-Reply Copy Bar + YouTube Settings Always Accessible Below */}
                <form
                  onSubmit={handleSaveCommentSettings}
                  className="pt-4 border-t border-zinc-800 space-y-3"
                >
                  <div className="rounded-xl bg-obsidian-200 border border-zinc-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-300 truncate flex-1">
                      IG/FB Quick-Reply:{" "}
                      {(dmTemplateDraft || "{{link}}")
                        .replace(/\{\{link\}\}/g, igBookLink)
                        .replace(/\{\{BOOK_LINK\}\}/g, igBookLink)}
                    </span>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            "igdm",
                            (dmTemplateDraft || "{{link}}")
                              .replace(/\{\{link\}\}/g, igBookLink)
                              .replace(/\{\{BOOK_LINK\}\}/g, igBookLink)
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-gold/40 text-gold font-semibold"
                      >
                        {copiedKey === "igdm" ? "Copied" : "Copy IG DM"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            "fbdm",
                            (dmTemplateDraft || "{{link}}")
                              .replace(/\{\{link\}\}/g, fbBookLink)
                              .replace(/\{\{BOOK_LINK\}\}/g, fbBookLink)
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-zinc-700 text-zinc-200 font-semibold"
                      >
                        {copiedKey === "fbdm" ? "Copied" : "Copy FB DM"}
                      </button>
                    </div>
                  </div>

                  {data.oauthReady.google && (
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleYoutubeSync}
                        disabled={syncingYt}
                        className="px-4 py-2.5 rounded-xl border border-red-500/40 bg-red-500/10 text-red-300 font-semibold text-xs inline-flex items-center gap-1.5"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${syncingYt ? "animate-spin" : ""}`}
                        />
                        <span>Sync YouTube Comments</span>
                      </button>
                    </div>
                  )}
                </form>
              </div>

              {/* Right Column: Live Test + Logs */}
              <div className="lg:col-span-5 space-y-5">
                <div className="rounded-2xl border border-gold/30 bg-obsidian-100 p-5 space-y-3">
                  <h3 className="font-display text-lg font-bold">
                    Test Comment Automation Live
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Simulate a viewer comment to verify your keyword rule and
                    auto-DM/reply message right now.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={testPlatform}
                      onChange={(e) =>
                        setTestPlatform(e.target.value as SocialPlatform)
                      }
                      className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-xs"
                    >
                      <option value="instagram">Instagram</option>
                      <option value="facebook">Facebook</option>
                      <option value="youtube">YouTube</option>
                    </select>
                    <input
                      type="text"
                      value={testHandle}
                      onChange={(e) => setTestHandle(e.target.value)}
                      placeholder="@viewer"
                      className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-xs"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={testComment}
                      onChange={(e) => setTestComment(e.target.value)}
                      placeholder="Comment text (e.g. LINK)"
                      className="flex-1 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleTestCommentAutomation}
                      className="px-4 py-2 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Trigger</span>
                    </button>
                  </div>
                  {testResult && (
                    <div className="rounded-xl bg-obsidian-200 border border-zinc-800 p-3 text-xs text-emerald-300 space-y-2">
                      <p>{testResult}</p>
                      {testMessagePreview && (
                        <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2 text-zinc-200">
                          <span className="truncate">{testMessagePreview}</span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText("testpreview", testMessagePreview)
                            }
                            className="px-2.5 py-1 rounded-lg bg-gold/15 border border-gold/30 text-gold font-semibold shrink-0"
                          >
                            {copiedKey === "testpreview"
                              ? "Copied!"
                              : "Copy Reply"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {data.oauthReady.meta ? (
                    <div className="pt-2 border-t border-zinc-800 text-[11px] text-zinc-400 space-y-1">
                      <p>
                        <strong>Meta Webhook URL:</strong>{" "}
                        <code>{siteBase}/api/webhooks/meta-comments</code>
                      </p>
                      <p>
                        <strong>Verify Token:</strong>{" "}
                        <code>{data.webhookVerifyToken}</code>
                      </p>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-zinc-800 text-[11px] text-zinc-300 space-y-2">
                      <p>
                        <strong className="text-emerald-300">
                          Zorcha Free Auto-DM Mode (₹0/mo):
                        </strong>{" "}
                        Meta Developer App banaye bina real Instagram Reels par unlimited Auto-DM chalane ke liye Zorcha connect karein aur apna tracking link paste karein.
                      </p>
                      <a
                        href="https://zorcha.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/80 hover:bg-purple-500 text-white font-bold text-[11px]"
                      >
                        <span>Connect Free via Zorcha.com</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Recent Logs */}
                <div className="rounded-2xl border border-zinc-800 bg-obsidian-100 p-5 space-y-3">
                  <h3 className="font-bold text-sm">
                    Recent Comment Automation Activity
                  </h3>
                  {data.automationLogs.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      No automated replies dispatched yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {data.automationLogs.slice(0, 12).map((log) => (
                        <div
                          key={log._id}
                          className="rounded-xl bg-obsidian-200 border border-zinc-800 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold uppercase text-gold">
                              {log.platform} • {log.matchedKeyword}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                              {log.replyStatus}
                            </span>
                          </div>
                          <p className="text-zinc-300">
                            {log.commenterHandle || "User"}: &ldquo;
                            {log.commentText}&rdquo;
                          </p>
                          {log.detail && (
                            <p className="text-[11px] text-zinc-500">
                              {log.detail}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: WITHDRAW MONEY & PAYMENT HISTORY */}
          {section === "withdraw" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleWithdrawal}
                className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-obsidian-100 p-5 sm:p-6 space-y-4"
              >
                <div>
                  <h2 className="font-display text-xl font-bold">
                    Withdraw Money
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Available to withdraw:{" "}
                    <strong className="text-gold">
                      ₹{formatInr(c.stats.availableBalanceInr)}
                    </strong>{" "}
                    (Pending: ₹{formatInr(c.stats.pendingWithdrawalInr)})
                  </p>
                </div>

                <div className="grid grid-cols-2 rounded-xl bg-obsidian-200 p-1 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setWdMethod("upi")}
                    className={`py-2 rounded-lg text-xs font-bold ${
                      wdMethod === "upi"
                        ? "bg-gold-gradient text-obsidian-900"
                        : "text-zinc-400"
                    }`}
                  >
                    UPI ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setWdMethod("bank")}
                    className={`py-2 rounded-lg text-xs font-bold ${
                      wdMethod === "bank"
                        ? "bg-gold-gradient text-obsidian-900"
                        : "text-zinc-400"
                    }`}
                  >
                    Bank Transfer
                  </button>
                </div>

                <div>
                  <label className="text-xs text-zinc-400">
                    Withdrawal Amount (INR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={1}
                    max={c.stats.availableBalanceInr || undefined}
                    required
                    placeholder="e.g. 500"
                    value={wdAmount}
                    onChange={(e) => setWdAmount(e.target.value)}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                  />
                </div>

                {wdMethod === "upi" ? (
                  <div>
                    <label className="text-xs text-zinc-400">Your UPI ID</label>
                    <input
                      type="text"
                      required
                      placeholder="yourname@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full mt-1 px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Account Holder Name"
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Bank Name (e.g. HDFC / SBI)"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Account Number"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="IFSC Code (e.g. HDFC0001234)"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={wdBusy || c.stats.availableBalanceInr < 1}
                  className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm disabled:opacity-50"
                >
                  {wdBusy ? "Submitting..." : "Submit Withdrawal Request"}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl border border-zinc-800 bg-obsidian-100 p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-xl font-bold">
                  Payment History
                </h2>
                {data.withdrawals.length === 0 ? (
                  <p className="text-sm text-zinc-400">
                    No withdrawal requests yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm min-w-[540px]">
                      <thead>
                        <tr className="border-b border-zinc-800 text-left text-zinc-400">
                          <th className="py-2 pr-3">Date</th>
                          <th className="py-2 pr-3">Amount</th>
                          <th className="py-2 pr-3">Destination</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2">UTR / Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/70">
                        {data.withdrawals.map((w) => (
                          <tr key={w._id}>
                            <td className="py-3 pr-3 text-zinc-400">
                              {new Date(w.createdAt).toLocaleDateString("en-IN")}
                            </td>
                            <td className="py-3 pr-3 font-bold text-gold">
                              ₹{formatInr(w.amountInr)}
                            </td>
                            <td className="py-3 pr-3 text-zinc-300">
                              {w.method === "upi"
                                ? w.payoutSnapshot.upiId
                                : `${w.payoutSnapshot.bankName || "Bank"} (${w.payoutSnapshot.ifscCode || ""})`}
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                                  w.status === "paid"
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : w.status === "approved"
                                      ? "bg-sky-500/20 text-sky-300"
                                      : w.status === "rejected"
                                        ? "bg-rose-500/20 text-rose-300"
                                        : "bg-amber-500/20 text-amber-300"
                                }`}
                              >
                                {w.status}
                              </span>
                            </td>
                            <td className="py-3 text-zinc-400 font-mono text-xs">
                              {w.utrReference || w.adminNote || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer brandName={brandConfig.name} />

      {/* Creator Change Password Modal */}
      {pwdModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="dark fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm text-ivory"
        >
          <div className="w-full max-w-md rounded-2xl border border-gold/35 bg-obsidian-100 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-gold" />
                <span>Change Creator Password</span>
              </h3>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="text-xs text-zinc-400 hover:text-gold"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Confirmation email will be sent to <strong>{c.email}</strong> via Brevo.
            </p>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <input
                type="password"
                required
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                placeholder="Current password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newAccountPwd}
                onChange={(e) => setNewAccountPwd(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm focus:border-gold outline-none"
              />
              {pwdMsg && <p className="text-xs text-gold">{pwdMsg}</p>}
              <button
                type="submit"
                disabled={pwdBusy}
                className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm disabled:opacity-60"
              >
                {pwdBusy ? "Updating..." : "Save New Password"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Meesho-Style Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-gold/25 bg-obsidian-100/95 backdrop-blur-md grid grid-cols-4 gap-1 px-2 py-2">
        {[
          { id: "overview" as const, label: "Get Link", icon: <Link2 className="w-4 h-4" /> },
          { id: "social" as const, label: "Eligibility", icon: <ShieldCheck className="w-4 h-4" /> },
          { id: "comments" as const, label: "AutoDM", icon: <MessageSquareText className="w-4 h-4" /> },
          { id: "withdraw" as const, label: "Payments", icon: <Wallet className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-semibold transition-colors ${
              section === item.id
                ? "text-gold bg-gold/15"
                : "text-zinc-400 hover:text-ivory"
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
