"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Download,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  RefreshCw,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Tag,
  Upload,
  Users,
  Video,
  Check,
  Pencil,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";

type Tab =
  | "overview"
  | "creator-club"
  | "products"
  | "orders"
  | "customers"
  | "agents"
  | "subscribers"
  | "coupons"
  | "reviews"
  | "settings";

interface OverviewData {
  revenueAll: number;
  revenueToday: number;
  revenue7d: number;
  revenue30d: number;
  paidOrdersCount: number;
  totalOrdersCount: number;
  ordersToday: number;
  orders7d: number;
  orders30d: number;
  conversionRate: number;
  totalCustomers: number;
  totalSubscribers: number;
  totalProducts: number;
}

interface ProductItem {
  _id: string;
  type: "ebook" | "video" | "course";
  title: string;
  slug: string;
  subtitle?: string;
  description: string;
  coverImage: string;
  price: number;
  compareAtPrice?: number;
  fileKey: string;
  totalPages: number;
  previewVideoId?: string;
  secondaryVideoId?: string;
  bonusVideoIds?: string[];
  published: boolean;
  featured: boolean;
}

interface OrderItem {
  _id: string;
  orderNumber: string;
  amount: number;
  status: string;
  couponCode?: string;
  createdAt: string;
  user?: { name?: string; email?: string; phone?: string };
  productId?: { title?: string };
}

export function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState("");

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [orderFilter, setOrderFilter] = useState("all");
  const [customers, setCustomers] = useState<
    Array<{
      _id: string;
      name: string;
      email: string;
      phone: string;
      paidOrders: number;
      totalSpent: number;
    }>
  >([]);
  const [subscribers, setSubscribers] = useState<
    Array<{ _id: string; email: string; source: string; createdAt: string }>
  >([]);
  const [agentLeads, setAgentLeads] = useState<
    Array<{
      _id: string;
      name: string;
      aadhaarMasked: string;
      phone: string;
      city?: string;
      status: "new" | "contacted" | "approved";
      createdAt: string;
    }>
  >([]);
  const [coupons, setCoupons] = useState<
    Array<{
      _id: string;
      code: string;
      type: "percent" | "flat";
      value: number;
      usedCount: number;
      usageLimit: number;
      active: boolean;
    }>
  >([]);
  const [reviews, setReviews] = useState<
    Array<{
      _id: string;
      name: string;
      city?: string;
      rating: number;
      text: string;
      approved: boolean;
    }>
  >([]);
  const [settings, setSettings] = useState({
    brandName: "NOVEXABOOKS",
    announcementBar: "",
    announcementBarHi: "",
    heroTitle: "",
    heroTitleHi: "",
    heroSubtitle: "",
    heroSubtitleHi: "",
    showShop: false,
    showBundles: false,
    enableStartWorkingModule: false,
  });

  // Product Form (Add / Edit)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [savingHomeVideos, setSavingHomeVideos] = useState(false);
  const [homeVideos, setHomeVideos] = useState({
    productId: "",
    productTitle: "",
    previewVideoId: "",
    secondaryVideoId: "",
  });
  const [productForm, setProductForm] = useState({
    type: "ebook" as "ebook" | "video" | "course",
    title: "",
    slug: "",
    subtitle: "",
    description: "",
    coverImage: "/images/book-cover.svg",
    price: 159,
    compareAtPrice: 999,
    fileKey: "",
    totalPages: 16,
    previewVideoId: "",
    secondaryVideoId: "",
    bonusVideoIdsCsv: "",
    published: true,
    featured: false,
  });

  // New Coupon Form
  const [couponForm, setCouponForm] = useState({
    code: "",
    type: "percent" as "percent" | "flat",
    value: 15,
    usageLimit: 500,
  });

  const [creatorClubData, setCreatorClubData] = useState<{
    metrics: {
      totalCreators: number;
      eligibleCreators: number;
      pendingVerification: number;
      totalBookSales: number;
      instagramSales: number;
      facebookSales: number;
      youtubeSales: number;
      directSales: number;
      totalCommissionInr: number;
      pendingWithdrawalsCount: number;
      pendingWithdrawalsInr: number;
      completedPaymentsCount: number;
      completedPaymentsInr: number;
    };
    creators: Array<{
      _id: string;
      name: string;
      phone: string;
      email: string;
      creatorSlug: string;
      status: "active" | "blocked";
      eligibilityStatus: "pending" | "eligible" | "not_eligible";
      socialAccounts: {
        instagram: { connected: boolean; handle?: string; profileUrl?: string; followersCount: number; eligible: boolean };
        facebook: { connected: boolean; handle?: string; profileUrl?: string; followersCount: number; eligible: boolean };
        youtube: { connected: boolean; handle?: string; profileUrl?: string; followersCount: number; eligible: boolean };
      };
      stats: {
        totalSalesCount: number;
        instagramSales: number;
        facebookSales: number;
        youtubeSales: number;
        totalEarningsInr: number;
        pendingCommissionInr: number;
        availableBalanceInr: number;
      };
    }>;
    withdrawals: Array<{
      _id: string;
      creatorId: string;
      creatorName: string;
      creatorEmail: string;
      creatorSlug: string;
      amountInr: number;
      method: "upi" | "bank";
      payoutSnapshot: { upiId?: string; bankName?: string; accountNumber?: string; ifscCode?: string };
      status: "pending" | "approved" | "paid" | "rejected";
      utrReference?: string;
      createdAt: string;
    }>;
  } | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadTabData = useCallback(async (activeTab: Tab) => {
    if (activeTab === "overview") {
      const r = await fetch("/api/admin/overview");
      if (r.ok) setOverview(await r.json());
    } else if (activeTab === "creator-club") {
      const r = await fetch("/api/admin/creators");
      if (r.ok) setCreatorClubData(await r.json());
    } else if (activeTab === "products") {
      const r = await fetch("/api/admin/products");
      if (r.ok) {
        const list: ProductItem[] = (await r.json()).products || [];
        setProducts(list);
        const homeTarget =
          list.find((p) => p.published && p.featured) ||
          list.find((p) => p.published) ||
          list[0];
        if (homeTarget) {
          setHomeVideos({
            productId: homeTarget._id,
            productTitle: homeTarget.title,
            previewVideoId: homeTarget.previewVideoId || "",
            secondaryVideoId: homeTarget.secondaryVideoId || "",
          });
        }
      }
    } else if (activeTab === "orders") {
      const r = await fetch(`/api/admin/orders?status=${orderFilter}`);
      if (r.ok) setOrders((await r.json()).orders || []);
    } else if (activeTab === "customers") {
      const r = await fetch("/api/admin/customers");
      if (r.ok) setCustomers((await r.json()).customers || []);
    } else if (activeTab === "agents") {
      const r = await fetch("/api/admin/agent-leads");
      if (r.ok) setAgentLeads((await r.json()).leads || []);
    } else if (activeTab === "subscribers") {
      const r = await fetch("/api/admin/subscribers");
      if (r.ok) setSubscribers((await r.json()).subscribers || []);
    } else if (activeTab === "coupons") {
      const r = await fetch("/api/admin/coupons");
      if (r.ok) setCoupons((await r.json()).coupons || []);
    } else if (activeTab === "reviews") {
      const r = await fetch("/api/admin/reviews");
      if (r.ok) setReviews((await r.json()).reviews || []);
    } else if (activeTab === "settings") {
      const r = await fetch("/api/admin/settings");
      if (r.ok) {
        const d = (await r.json()).settings;
        if (d) setSettings((prev) => ({ ...prev, ...d }));
      }
    }
  }, [orderFilter]);

  useEffect(() => {
    loadTabData(tab);
  }, [tab, loadTabData]);

  async function uploadVideoToSlot(
    e: React.ChangeEvent<HTMLInputElement>,
    slot: "previewVideoId" | "secondaryVideoId"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", "video");
    setUploadingSlot(`home-${slot}`);
    notify(`Uploading ${slot === "previewVideoId" ? "Homepage Video 01" : "Homepage Video 02"}...`);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Video upload failed");
        return;
      }
      setHomeVideos((prev) => ({ ...prev, [slot]: data.videoRef }));
      notify(
        `${slot === "previewVideoId" ? "Homepage Video 01" : "Homepage Video 02"} uploaded (${data.provider}). Click "Save Homepage Videos" to publish.`
      );
    } finally {
      setUploadingSlot(null);
      e.target.value = "";
    }
  }

  async function saveHomepageVideos(e: React.FormEvent) {
    e.preventDefault();
    if (!homeVideos.productId) {
      notify("No featured product found to attach homepage videos.");
      return;
    }
    setSavingHomeVideos(true);
    try {
      const res = await fetch(`/api/admin/products/${homeVideos.productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          previewVideoId: homeVideos.previewVideoId.trim(),
          secondaryVideoId: homeVideos.secondaryVideoId.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not update homepage videos");
        return;
      }
      notify("Homepage videos updated live! Refresh homepage to view.");
      await loadTabData("products");
    } finally {
      setSavingHomeVideos(false);
    }
  }

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "pdf" | "cover" | "previewVideo" | "secondaryVideo" | "bonusVideo"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append(
      "kind",
      kind === "previewVideo" ||
        kind === "secondaryVideo" ||
        kind === "bonusVideo"
        ? "video"
        : kind
    );
    if (kind === "bonusVideo") {
      fd.append("authenticated", "true");
    }
    setUploadingSlot(kind);
    notify(`Uploading ${kind}...`);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Upload failed");
        return;
      }
      if (kind === "pdf") {
        setProductForm((p) => ({ ...p, fileKey: data.fileKey }));
        notify("Private PDF uploaded securely.");
      } else if (kind === "cover") {
        setProductForm((p) => ({ ...p, coverImage: data.coverUrl }));
        notify("Cover uploaded to Cloudinary / media storage.");
      } else if (kind === "previewVideo") {
        setProductForm((p) => ({ ...p, previewVideoId: data.videoRef }));
        notify(`Preview video uploaded (${data.provider}).`);
      } else if (kind === "secondaryVideo") {
        setProductForm((p) => ({ ...p, secondaryVideoId: data.videoRef }));
        notify(`Homepage Video 02 uploaded (${data.provider}).`);
      } else if (kind === "bonusVideo") {
        setProductForm((p) => ({
          ...p,
          bonusVideoIdsCsv: p.bonusVideoIdsCsv
            ? `${p.bonusVideoIdsCsv}, ${data.videoRef}`
            : data.videoRef,
        }));
        notify(`Bonus video uploaded (${data.provider}).`);
      }
    } finally {
      setUploadingSlot(null);
      e.target.value = "";
    }
  }

  function resetProductForm() {
    setEditingProductId(null);
    setProductForm({
      type: "ebook",
      title: "",
      slug: "",
      subtitle: "",
      description: "",
      coverImage: "/images/book-cover.svg",
      price: 159,
      compareAtPrice: 999,
      fileKey: "",
      totalPages: 16,
      previewVideoId: "",
      secondaryVideoId: "",
      bonusVideoIdsCsv: "",
      published: true,
      featured: false,
    });
  }

  function startEditProduct(p: ProductItem) {
    setEditingProductId(p._id);
    setProductForm({
      type: p.type,
      title: p.title,
      slug: p.slug,
      subtitle: p.subtitle || "",
      description: p.description,
      coverImage: p.coverImage || "/images/book-cover.svg",
      price: p.price,
      compareAtPrice: p.compareAtPrice || 999,
      fileKey: p.fileKey || "",
      totalPages: p.totalPages || 16,
      previewVideoId: p.previewVideoId || "",
      secondaryVideoId: p.secondaryVideoId || "",
      bonusVideoIdsCsv: (p.bonusVideoIds || []).join(", "),
      published: p.published,
      featured: p.featured,
    });
    notify(`Editing "${p.title}". Update fields or videos and click Save.`);
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...productForm,
      bonusVideoIds: productForm.bonusVideoIdsCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const isEditing = Boolean(editingProductId);
    const res = await fetch(
      isEditing
        ? `/api/admin/products/${editingProductId}`
        : "/api/admin/products",
      {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      notify(
        data.error ||
          (isEditing ? "Could not update product" : "Could not create product")
      );
      return;
    }
    notify(
      isEditing
        ? "Product & videos updated live!"
        : "Product created & landing cache revalidated."
    );
    resetProductForm();
    loadTabData("products");
  }

  async function togglePublish(p: ProductItem) {
    await fetch(`/api/admin/products/${p._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !p.published }),
    });
    loadTabData("products");
    notify("Publish status updated.");
  }

  async function resendOrderAccess(orderId: string) {
    const res = await fetch(`/api/admin/orders/${orderId}/resend`, {
      method: "POST",
    });
    const data = await res.json();
    notify(res.ok ? "Magic access link re-sent!" : data.error || "Failed");
  }

  async function refundOrder(orderId: string) {
    if (!confirm("Mark order refunded and immediately revoke reader access?")) {
      return;
    }
    const res = await fetch(`/api/admin/orders/${orderId}/refund`, {
      method: "POST",
    });
    notify(res.ok ? "Order refunded & access revoked." : "Refund failed");
    loadTabData("orders");
  }

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(couponForm),
    });
    if (res.ok) {
      notify("Coupon created.");
      setCouponForm({ code: "", type: "percent", value: 15, usageLimit: 500 });
      loadTabData("coupons");
    } else {
      notify((await res.json()).error || "Failed");
    }
  }

  async function toggleCoupon(id: string, active: boolean) {
    await fetch(`/api/admin/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !active }),
    });
    loadTabData("coupons");
  }

  async function moderateReview(id: string, approved: boolean) {
    await fetch(`/api/admin/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved }),
    });
    loadTabData("reviews");
    notify(approved ? "Review published." : "Review hidden.");
  }

  async function deleteReview(id: string) {
    await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
    loadTabData("reviews");
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    notify(res.ok ? "Settings saved & site revalidated." : "Failed to save.");
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  async function updateAgentStatus(
    id: string,
    status: "new" | "contacted" | "approved"
  ) {
    const res = await fetch("/api/admin/agent-leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      loadTabData("agents");
      notify(`Agent status updated to ${status}`);
    }
  }

  const navItems: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "Overview", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "creator-club", label: "Creator Club", icon: <Sparkles className="w-4 h-4" /> },
    { id: "products", label: "Products", icon: <BookOpen className="w-4 h-4" /> },
    { id: "orders", label: "Orders", icon: <ShoppingBag className="w-4 h-4" /> },
    { id: "customers", label: "Customers", icon: <Users className="w-4 h-4" /> },
    { id: "agents", label: "Agent Leads", icon: <UserCheck className="w-4 h-4" /> },
    { id: "subscribers", label: "Subscribers", icon: <Mail className="w-4 h-4" /> },
    { id: "coupons", label: "Coupons", icon: <Tag className="w-4 h-4" /> },
    { id: "reviews", label: "Reviews", icon: <MessageSquare className="w-4 h-4" /> },
    { id: "settings", label: "Site Settings", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="dark min-h-screen w-full bg-obsidian text-ivory flex flex-col md:flex-row overflow-x-hidden max-w-full">
      {/* Sidebar */}
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-gold/25 bg-obsidian-100 p-3 sm:p-4 flex flex-col justify-between">
        <div className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between gap-2 px-1 sm:px-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-bold tracking-[0.18em] text-gold">
                ADMIN CONSOLE
              </p>
              <p className="font-display text-base sm:text-lg font-bold truncate">
                NOVEXABOOKS
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/"
                className="text-xs text-zinc-300 hover:text-gold whitespace-nowrap"
              >
                View Site →
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Admin Sign Out"
                className="md:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-500/40 text-rose-400 text-[11px] font-semibold"
              >
                <LogOut className="w-3 h-3" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          <nav className="flex flex-wrap md:flex-nowrap md:flex-col gap-1.5 pb-1 md:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === item.id
                    ? "bg-gold-gradient text-obsidian-900 font-bold"
                    : "border border-zinc-800 md:border-transparent text-zinc-300 hover:text-ivory hover:bg-obsidian-200"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden md:block pt-4 border-t border-zinc-800 space-y-2">
          <p className="text-[11px] text-zinc-400 truncate">{adminEmail}</p>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-zinc-800 text-xs text-zinc-300 hover:text-rose-400 hover:border-rose-500/30"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-3.5 sm:p-8 overflow-y-auto overflow-x-hidden space-y-5 sm:space-y-6">
        {toast && (
          <div className="fixed top-4 right-3 left-3 sm:left-auto sm:right-4 z-50 px-4 py-2.5 rounded-xl bg-gold text-obsidian-900 font-bold text-xs shadow-xl text-center">
            {toast}
          </div>
        )}

        {/* OVERVIEW */}
        {tab === "overview" && overview && (
          <div className="space-y-5 sm:space-y-6">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Revenue &amp; Funnel Overview
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "Revenue Today",
                  val: `₹${overview.revenueToday.toLocaleString("en-IN")}`,
                  sub: `${overview.ordersToday} paid orders`,
                },
                {
                  label: "Revenue (7 Days)",
                  val: `₹${overview.revenue7d.toLocaleString("en-IN")}`,
                  sub: `${overview.orders7d} paid orders`,
                },
                {
                  label: "Revenue (30 Days)",
                  val: `₹${overview.revenue30d.toLocaleString("en-IN")}`,
                  sub: `${overview.orders30d} paid orders`,
                },
                {
                  label: "Checkout Conversion",
                  val: `${overview.conversionRate}%`,
                  sub: `${overview.paidOrdersCount}/${overview.totalOrdersCount} orders paid`,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="glass-card rounded-2xl p-5 border border-gold/20 space-y-1"
                >
                  <p className="text-xs text-zinc-400">{card.label}</p>
                  <p className="font-display text-3xl font-bold text-gold">
                    {card.val}
                  </p>
                  <p className="text-xs text-zinc-500">{card.sub}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-zinc-400">All-Time Revenue</p>
                <p className="font-display text-2xl font-bold mt-1">
                  ₹{overview.revenueAll.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-zinc-400">Customers</p>
                <p className="font-display text-2xl font-bold mt-1">
                  {overview.totalCustomers}
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-zinc-400">Email Subscribers</p>
                <p className="font-display text-2xl font-bold mt-1">
                  {overview.totalSubscribers}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === "products" && (
          <div className="space-y-6 sm:space-y-8">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Products, Homepage Videos &amp; Private Assets
            </h1>

            {/* DEDICATED HOMEPAGE VIDEOS MANAGER */}
            <form
              onSubmit={saveHomepageVideos}
              data-testid="homepage-videos-manager"
              className="glass-card rounded-2xl p-4 sm:p-6 border border-gold/40 bg-gold/[0.04] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold">
                  <Video className="w-4 h-4" />
                  <span>
                    Homepage Videos Manager{" "}
                    {homeVideos.productTitle ? `(${homeVideos.productTitle})` : ""}
                  </span>
                </div>
                <span className="text-[11px] text-zinc-400">
                  Shown live on Homepage &amp; Creator Referral pages (MP4 / WebM up to 200MB)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-obsidian-200/80 border border-zinc-800 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ivory">
                      Video 01 • Inside The Playbook
                    </span>
                    {homeVideos.previewVideoId && (
                      <button
                        type="button"
                        onClick={() =>
                          setHomeVideos((v) => ({ ...v, previewVideoId: "" }))
                        }
                        className="text-[11px] text-zinc-400 hover:text-rose-400"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    placeholder="Video 01 Cloudinary URL / cld:id / MP4 path"
                    value={homeVideos.previewVideoId}
                    onChange={(e) =>
                      setHomeVideos({
                        ...homeVideos,
                        previewVideoId: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-obsidian-100 border border-zinc-700 text-xs text-ivory"
                  />
                  <label className="block text-[11px] text-zinc-300">
                    <span className="inline-flex items-center gap-1.5 mb-1 font-semibold text-gold">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingSlot === "home-previewVideoId"
                        ? "Uploading Video 01..."
                        : "Upload / Replace Homepage Video 01"}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/*"
                      disabled={uploadingSlot !== null}
                      onChange={(e) => uploadVideoToSlot(e, "previewVideoId")}
                      className="w-full text-xs text-zinc-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gold/20 file:text-gold file:font-semibold"
                    />
                  </label>
                </div>

                <div className="rounded-xl bg-obsidian-200/80 border border-zinc-800 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ivory">
                      Video 02 • Creator &amp; Agent Briefing
                    </span>
                    {homeVideos.secondaryVideoId && (
                      <button
                        type="button"
                        onClick={() =>
                          setHomeVideos((v) => ({ ...v, secondaryVideoId: "" }))
                        }
                        className="text-[11px] text-zinc-400 hover:text-rose-400"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    placeholder="Video 02 Cloudinary URL / cld:id / MP4 path"
                    value={homeVideos.secondaryVideoId}
                    onChange={(e) =>
                      setHomeVideos({
                        ...homeVideos,
                        secondaryVideoId: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-obsidian-100 border border-zinc-700 text-xs text-ivory"
                  />
                  <label className="block text-[11px] text-zinc-300">
                    <span className="inline-flex items-center gap-1.5 mb-1 font-semibold text-gold">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingSlot === "home-secondaryVideoId"
                        ? "Uploading Video 02..."
                        : "Upload / Replace Homepage Video 02"}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/*"
                      disabled={uploadingSlot !== null}
                      onChange={(e) => uploadVideoToSlot(e, "secondaryVideoId")}
                      className="w-full text-xs text-zinc-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gold/20 file:text-gold file:font-semibold"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingHomeVideos || !homeVideos.productId}
                className="px-5 py-2.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs sm:text-sm disabled:opacity-60"
              >
                {savingHomeVideos
                  ? "Saving Homepage Videos..."
                  : "Save & Update Homepage Videos"}
              </button>
            </form>

            <form
              onSubmit={saveProduct}
              className="glass-card rounded-2xl p-4 sm:p-6 border border-gold/25 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4"
            >
              <div className="md:col-span-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold">
                  <Package className="w-4 h-4" />
                  <span>
                    {editingProductId
                      ? `Edit Product: ${productForm.title}`
                      : "Add New E-Book / Video / Course"}
                  </span>
                </div>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 text-xs text-zinc-300 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel Edit
                  </button>
                )}
              </div>

              <select
                value={productForm.type}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    type: e.target.value as "ebook" | "video" | "course",
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              >
                <option value="ebook">E-Book</option>
                <option value="video">Video</option>
                <option value="course">Course</option>
              </select>

              <input
                required
                placeholder="Slug (e.g. wealth-playbook-2)"
                value={productForm.slug}
                onChange={(e) =>
                  setProductForm({ ...productForm, slug: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <input
                required
                placeholder="Product Title"
                value={productForm.title}
                onChange={(e) =>
                  setProductForm({ ...productForm, title: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <input
                placeholder="Subtitle"
                value={productForm.subtitle}
                onChange={(e) =>
                  setProductForm({ ...productForm, subtitle: e.target.value })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <input
                type="number"
                required
                placeholder="Price (INR)"
                value={productForm.price}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    price: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <input
                type="number"
                placeholder="Compare At Price (INR)"
                value={productForm.compareAtPrice}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    compareAtPrice: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <input
                placeholder="Homepage Video 01 (Cloudinary URL/cld:id or MP4)"
                value={productForm.previewVideoId}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    previewVideoId: e.target.value,
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <input
                placeholder="Homepage Video 02 (Cloudinary URL/cld:id or MP4)"
                value={productForm.secondaryVideoId}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    secondaryVideoId: e.target.value,
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <input
                placeholder="Bonus Videos (comma-separated Cloudinary/Bunny refs)"
                value={productForm.bonusVideoIdsCsv}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    bonusVideoIdsCsv: e.target.value,
                  })
                }
                className="md:col-span-2 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <textarea
                required
                rows={3}
                placeholder="Description"
                value={productForm.description}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    description: e.target.value,
                  })
                }
                className="md:col-span-2 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />

              <div className="space-y-1.5 min-w-0">
                <label className="text-xs text-zinc-300 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-gold shrink-0" />
                  Upload Private PDF (R2 / Private Storage)
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => handleFileUpload(e, "pdf")}
                  className="w-full max-w-full text-xs text-zinc-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gold/20 file:text-gold file:font-semibold"
                />
                {productForm.fileKey && (
                  <p className="text-[11px] text-emerald-400 break-all">
                    Key: {productForm.fileKey}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 min-w-0">
                <label className="text-xs text-zinc-300 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-gold shrink-0" />
                  Upload Cover Image (Cloudinary)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, "cover")}
                  className="w-full max-w-full text-xs text-zinc-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gold/20 file:text-gold file:font-semibold"
                />
                <p className="text-[11px] text-zinc-400 truncate">
                  Cover: {productForm.coverImage}
                </p>
              </div>

              <div className="space-y-1.5 min-w-0">
                <label className="text-xs text-zinc-300 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-gold shrink-0" />
                  {uploadingSlot === "previewVideo"
                    ? "Uploading Video 01..."
                    : "Upload Homepage Video 01 (Cloudinary)"}
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/*"
                  disabled={uploadingSlot !== null}
                  onChange={(e) => handleFileUpload(e, "previewVideo")}
                  className="w-full max-w-full text-xs text-zinc-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gold/20 file:text-gold file:font-semibold"
                />
              </div>

              <div className="space-y-1.5 min-w-0">
                <label className="text-xs text-zinc-300 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-gold shrink-0" />
                  {uploadingSlot === "secondaryVideo"
                    ? "Uploading Video 02..."
                    : "Upload Homepage Video 02 (Cloudinary)"}
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/*"
                  disabled={uploadingSlot !== null}
                  onChange={(e) => handleFileUpload(e, "secondaryVideo")}
                  className="w-full max-w-full text-xs text-zinc-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gold/20 file:text-gold file:font-semibold"
                />
              </div>

              <div className="space-y-1.5 min-w-0 md:col-span-2">
                <label className="text-xs text-zinc-300 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-gold shrink-0" />
                  {uploadingSlot === "bonusVideo"
                    ? "Uploading Bonus Video..."
                    : "Upload Bonus Video (Cloudinary Authenticated)"}
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/*"
                  disabled={uploadingSlot !== null}
                  onChange={(e) => handleFileUpload(e, "bonusVideo")}
                  className="w-full max-w-full text-xs text-zinc-300 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-gold/20 file:text-gold file:font-semibold"
                />
              </div>

              <label className="md:col-span-2 inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={productForm.featured}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      featured: e.target.checked,
                    })
                  }
                  className="accent-gold"
                />
                <span>Featured on Homepage (displays this product &amp; its videos on /)</span>
              </label>

              <button
                type="submit"
                className="md:col-span-2 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
              >
                {editingProductId ? "Save Product Changes" : "Create Product"}
              </button>
            </form>

            <div className="space-y-3">
              {products.map((p) => (
                <div
                  key={p._id}
                  className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-gold/15 text-gold">
                        {p.type}
                      </span>
                      {p.featured && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          Featured on Home
                        </span>
                      )}
                      <h3 className="font-bold">{p.title}</h3>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      ₹{p.price} • Slug: {p.slug} • Videos:{" "}
                      {(p.previewVideoId ? 1 : 0) + (p.secondaryVideoId ? 1 : 0)}/2
                      {" "}• Private Key: {p.fileKey || "default"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditProduct(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gold/20 text-gold hover:bg-gold/30"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit / Videos
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePublish(p)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                        p.published
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {p.published ? "Published" : "Draft"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === "orders" && (
          <div className="space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Orders</h1>
              <select
                value={orderFilter}
                onChange={(e) => setOrderFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            <div className="overflow-x-auto max-w-full glass-card rounded-2xl border border-zinc-800">
              <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                <thead className="border-b border-zinc-800 text-zinc-400">
                  <tr>
                    <th className="p-3.5">Order #</th>
                    <th className="p-3.5">Customer</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td className="p-3.5 font-mono text-xs">{o.orderNumber}</td>
                      <td className="p-3.5">
                        <p className="font-semibold">{o.user?.name || "—"}</p>
                        <p className="text-xs text-zinc-400">
                          {o.user?.email}
                        </p>
                      </td>
                      <td className="p-3.5 font-semibold">
                        ₹{o.amount.toLocaleString("en-IN")}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                            o.status === "paid"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : o.status === "refunded"
                                ? "bg-rose-500/20 text-rose-400"
                                : "bg-amber-500/20 text-amber-400"
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        {o.status === "paid" && (
                          <>
                            <button
                              type="button"
                              onClick={() => resendOrderAccess(o._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gold/30 text-gold text-xs hover:bg-gold/10"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Resend
                            </button>
                            <button
                              type="button"
                              onClick={() => refundOrder(o._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-400 text-xs hover:bg-rose-500/10"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Refund
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === "customers" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Customers</h1>
            <div className="overflow-x-auto max-w-full glass-card rounded-2xl border border-zinc-800">
              <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
                <thead className="border-b border-zinc-800 text-zinc-400">
                  <tr>
                    <th className="p-3.5">Name</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Phone</th>
                    <th className="p-3.5">Paid Orders</th>
                    <th className="p-3.5">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {customers.map((c) => (
                    <tr key={c._id}>
                      <td className="p-3.5 font-semibold">{c.name}</td>
                      <td className="p-3.5">{c.email}</td>
                      <td className="p-3.5">{c.phone}</td>
                      <td className="p-3.5">{c.paidOrders}</td>
                      <td className="p-3.5 text-gold font-semibold">
                        ₹{c.totalSpent.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AGENT LEADS */}
        {tab === "agents" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Agent Partner Applications
            </h1>
            <div className="overflow-x-auto max-w-full glass-card rounded-2xl border border-zinc-800">
              <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                <thead className="border-b border-zinc-800 text-zinc-400">
                  <tr>
                    <th className="p-3.5">Full Name</th>
                    <th className="p-3.5">Aadhaar (Masked)</th>
                    <th className="p-3.5">Mobile</th>
                    <th className="p-3.5">City</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {agentLeads.map((lead) => (
                    <tr key={lead._id}>
                      <td className="p-3.5 font-semibold">{lead.name}</td>
                      <td className="p-3.5 font-mono text-xs text-gold">
                        {lead.aadhaarMasked}
                      </td>
                      <td className="p-3.5">{lead.phone}</td>
                      <td className="p-3.5">{lead.city || "—"}</td>
                      <td className="p-3.5">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            updateAgentStatus(
                              lead._id,
                              e.target.value as "new" | "contacted" | "approved"
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-obsidian-200 border border-zinc-700 text-xs"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="approved">Approved</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SUBSCRIBERS */}
        {tab === "subscribers" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold">Subscribers</h1>
              <a
                href="/api/admin/subscribers/export"
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </a>
            </div>
            <div className="glass-card rounded-2xl border border-zinc-800 divide-y divide-zinc-800/70">
              {subscribers.map((s) => (
                <div
                  key={s._id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <span className="break-all">{s.email}</span>
                  <span className="text-zinc-400 uppercase text-[11px]">
                    {s.source}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COUPONS */}
        {tab === "coupons" && (
          <div className="space-y-5 sm:space-y-6">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Coupons</h1>
            <form
              onSubmit={createCoupon}
              className="glass-card rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input
                required
                placeholder="CODE (e.g. DIWALI20)"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    code: e.target.value.toUpperCase(),
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm uppercase"
              />
              <select
                value={couponForm.type}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    type: e.target.value as "percent" | "flat",
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              >
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
              <input
                type="number"
                required
                value={couponForm.value}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, value: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />
              <input
                type="number"
                required
                value={couponForm.usageLimit}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    usageLimit: Number(e.target.value),
                  })
                }
                className="px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm py-2"
              >
                Create
              </button>
            </form>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c._id}
                  className="glass-card rounded-xl p-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <span className="font-mono font-bold text-gold mr-3">
                      {c.code}
                    </span>
                    <span className="text-zinc-400">
                      {c.type === "percent" ? `${c.value}%` : `₹${c.value}`} off
                      • Used {c.usedCount}/{c.usageLimit}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCoupon(c._id, c.active)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      c.active
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {c.active ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REVIEWS */}
        {tab === "reviews" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Reviews Moderation
            </h1>
            <div className="space-y-3">
              {reviews.map((r) => (
                <div
                  key={r._id}
                  className="glass-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="max-w-xl space-y-1">
                    <p className="text-sm font-bold">
                      {r.name} {r.city ? `(${r.city})` : ""} • {r.rating}★
                    </p>
                    <p className="text-xs text-zinc-400">{r.text}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => moderateReview(r._id, !r.approved)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                        r.approved
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-amber-500/20 text-amber-400"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {r.approved ? "Approved" : "Approve"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReview(r._id)}
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === "settings" && (
          <form onSubmit={saveSettings} className="max-w-2xl space-y-5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Site Settings &amp; Feature Flags
            </h1>

            <div className="glass-card rounded-2xl p-4 sm:p-6 space-y-4">
              <div>
                <label className="text-xs text-zinc-400">Brand Name</label>
                <input
                  value={settings.brandName}
                  onChange={(e) =>
                    setSettings({ ...settings, brandName: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">
                  Announcement Bar (EN)
                </label>
                <input
                  value={settings.announcementBar}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementBar: e.target.value,
                    })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Hero Title (EN)</label>
                <input
                  value={settings.heroTitle}
                  onChange={(e) =>
                    setSettings({ ...settings, heroTitle: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">
                  Hero Subtitle (EN)
                </label>
                <textarea
                  rows={2}
                  value={settings.heroSubtitle}
                  onChange={(e) =>
                    setSettings({ ...settings, heroSubtitle: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm"
                />
              </div>

              <div className="pt-3 border-t border-zinc-800 space-y-3 text-sm">
                <label className="flex items-center justify-between">
                  <span>Enable Multi-Product Shop Page (/shop)</span>
                  <input
                    type="checkbox"
                    checked={settings.showShop}
                    onChange={(e) =>
                      setSettings({ ...settings, showShop: e.target.checked })
                    }
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Enable Bundles</span>
                  <input
                    type="checkbox"
                    checked={settings.showBundles}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        showBundles: e.target.checked,
                      })
                    }
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>
                    Enable &ldquo;Start Working&rdquo; Action Plan Flag
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.enableStartWorkingModule}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        enableStartWorkingModule: e.target.checked,
                      })
                    }
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
              >
                Save &amp; Revalidate Landing Page
              </button>
            </div>
          </form>
        )}

        {/* CREATOR CLUB */}
        {tab === "creator-club" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  Creator Club Management
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400">
                  Verify creators, track Instagram / Facebook / YouTube sales, and process withdrawals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadTabData("creator-club")}
                className="px-3.5 py-2 rounded-xl border border-gold/40 text-gold text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {creatorClubData && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {[
                    { label: "Total Creators", val: creatorClubData.metrics.totalCreators },
                    { label: "Eligible Creators", val: creatorClubData.metrics.eligibleCreators },
                    { label: "Pending Verification", val: creatorClubData.metrics.pendingVerification },
                    { label: "Total Book Sales", val: creatorClubData.metrics.totalBookSales },
                    { label: "Instagram Sales", val: creatorClubData.metrics.instagramSales },
                    { label: "Facebook Sales", val: creatorClubData.metrics.facebookSales },
                    { label: "YouTube Sales", val: creatorClubData.metrics.youtubeSales },
                    { label: "Total Commission", val: `₹${creatorClubData.metrics.totalCommissionInr.toFixed(2)}` },
                    {
                      label: "Pending Withdrawals",
                      val: `${creatorClubData.metrics.pendingWithdrawalsCount} (₹${creatorClubData.metrics.pendingWithdrawalsInr.toFixed(0)})`,
                    },
                    {
                      label: "Completed Payments",
                      val: `${creatorClubData.metrics.completedPaymentsCount} (₹${creatorClubData.metrics.completedPaymentsInr.toFixed(0)})`,
                    },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-zinc-800 bg-obsidian-100 p-3.5 space-y-1"
                    >
                      <p className="text-[11px] text-zinc-400">{m.label}</p>
                      <p className="font-display text-lg sm:text-xl font-bold text-gold">
                        {m.val}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Creators Table */}
                <div className="rounded-2xl border border-zinc-800 bg-obsidian-100 p-4 sm:p-5 space-y-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      Creator-Wise Sales &amp; Verification
                    </h2>
                    <p className="text-[11px] text-zinc-400">
                      Click any social handle to check live followers/subscribers and Approve without needing Meta or YouTube API keys.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] sm:text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-left text-zinc-400">
                          <th className="py-2 pr-2">Creator</th>
                          <th className="py-2 pr-2">Social Channels</th>
                          <th className="py-2 pr-2">Status</th>
                          <th className="py-2 pr-2">Sales</th>
                          <th className="py-2 pr-2">Earnings</th>
                          <th className="py-2">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/70">
                        {creatorClubData.creators.map((cr) => (
                          <tr key={cr._id}>
                            <td className="py-2.5 pr-2">
                              <p className="font-bold text-ivory">{cr.name}</p>
                              <p className="text-zinc-400 font-mono">@{cr.creatorSlug}</p>
                              <p className="text-zinc-500 text-[10px]">{cr.phone}</p>
                            </td>
                            <td className="py-2.5 pr-2 space-y-0.5 text-[11px]">
                              {(
                                [
                                  ["IG", cr.socialAccounts.instagram],
                                  ["FB", cr.socialAccounts.facebook],
                                  ["YT", cr.socialAccounts.youtube],
                                ] as const
                              ).map(([label, acc]) => (
                                <p key={label}>
                                  {label}:{" "}
                                  {acc.connected ? (
                                    acc.profileUrl ? (
                                      <a
                                        href={acc.profileUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-gold underline"
                                      >
                                        {acc.handle} ({acc.followersCount})
                                      </a>
                                    ) : (
                                      `${acc.handle} (${acc.followersCount})`
                                    )
                                  ) : (
                                    "—"
                                  )}
                                </p>
                              ))}
                            </td>
                            <td className="py-2.5 pr-2 space-y-1">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  cr.eligibilityStatus === "eligible"
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : cr.eligibilityStatus === "not_eligible"
                                      ? "bg-rose-500/20 text-rose-300"
                                      : "bg-amber-500/20 text-amber-300"
                                }`}
                              >
                                {cr.eligibilityStatus}
                              </span>
                              <p className="text-[10px] text-zinc-400">
                                {cr.status.toUpperCase()}
                              </p>
                            </td>
                            <td className="py-2.5 pr-2">
                              <p className="font-bold">{cr.stats.totalSalesCount} sales</p>
                              <p className="text-zinc-400 text-[10px]">
                                IG {cr.stats.instagramSales} • FB {cr.stats.facebookSales} • YT {cr.stats.youtubeSales}
                              </p>
                            </td>
                            <td className="py-2.5 pr-2">
                              <p className="text-emerald-400 font-bold">
                                ₹{cr.stats.totalEarningsInr.toFixed(2)}
                              </p>
                              <p className="text-zinc-400 text-[10px]">
                                Bal: ₹{cr.stats.availableBalanceInr.toFixed(2)}
                              </p>
                            </td>
                            <td className="py-2.5">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const r = await fetch(`/api/admin/creators/${cr._id}`, {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ action: "approve" }),
                                    });
                                    if (r.ok) {
                                      notify(`Approved @${cr.creatorSlug}`);
                                      loadTabData("creator-club");
                                    }
                                  }}
                                  className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const r = await fetch(`/api/admin/creators/${cr._id}`, {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ action: "reject" }),
                                    });
                                    if (r.ok) {
                                      notify(`Marked @${cr.creatorSlug} not eligible`);
                                      loadTabData("creator-club");
                                    }
                                  }}
                                  className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 font-semibold"
                                >
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const nextAction = cr.status === "blocked" ? "unblock" : "block";
                                    const r = await fetch(`/api/admin/creators/${cr._id}`, {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ action: nextAction }),
                                    });
                                    if (r.ok) {
                                      notify(`${nextAction.toUpperCase()}ed @${cr.creatorSlug}`);
                                      loadTabData("creator-club");
                                    }
                                  }}
                                  className="px-2 py-1 rounded bg-rose-500/20 text-rose-300 font-semibold"
                                >
                                  {cr.status === "blocked" ? "Unblock" : "Block"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Withdrawals Queue */}
                <div className="rounded-2xl border border-zinc-800 bg-obsidian-100 p-4 sm:p-5 space-y-3">
                  <h2 className="font-display text-lg font-bold">
                    Creator Withdrawal Requests
                  </h2>
                  {creatorClubData.withdrawals.length === 0 ? (
                    <p className="text-xs text-zinc-400">No withdrawal requests yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] sm:text-xs">
                        <thead>
                          <tr className="border-b border-zinc-800 text-left text-zinc-400">
                            <th className="py-2 pr-3">Creator</th>
                            <th className="py-2 pr-3">Amount</th>
                            <th className="py-2 pr-3">Payout Details</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/70">
                          {creatorClubData.withdrawals.map((w) => (
                            <tr key={w._id}>
                              <td className="py-3 pr-3">
                                <p className="font-bold">{w.creatorName}</p>
                                <p className="text-zinc-400 font-mono">@{w.creatorSlug}</p>
                              </td>
                              <td className="py-3 pr-3 font-bold text-gold">
                                ₹{w.amountInr.toFixed(2)}
                              </td>
                              <td className="py-3 pr-3">
                                {w.method === "upi"
                                  ? `UPI: ${w.payoutSnapshot.upiId}`
                                  : `Bank: ${w.payoutSnapshot.bankName || ""} • ${w.payoutSnapshot.accountNumber || ""} (${w.payoutSnapshot.ifscCode || ""})`}
                                {w.utrReference && (
                                  <p className="text-[11px] text-emerald-400 font-mono">
                                    UTR: {w.utrReference}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 pr-3 uppercase font-bold">
                                {w.status}
                              </td>
                              <td className="py-3">
                                {w.status === "pending" || w.status === "approved" ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {w.status === "pending" && (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const r = await fetch(`/api/admin/withdrawals/${w._id}`, {
                                            method: "PATCH",
                                            headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({ status: "approved" }),
                                          });
                                          if (r.ok) {
                                            notify("Withdrawal approved.");
                                            loadTabData("creator-club");
                                          }
                                        }}
                                        className="px-2 py-1 rounded bg-sky-500/20 text-sky-300 font-semibold"
                                      >
                                        Approve
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const utr = window.prompt("Enter UTR / Payment Reference:") || `UTR-${Date.now()}`;
                                        const r = await fetch(`/api/admin/withdrawals/${w._id}`, {
                                          method: "PATCH",
                                          headers: { "Content-Type": "application/json" },
                                          body: JSON.stringify({ status: "paid", utrReference: utr }),
                                        });
                                        if (r.ok) {
                                          notify("Marked as PAID.");
                                          loadTabData("creator-club");
                                        }
                                      }}
                                      className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold"
                                    >
                                      Mark Paid
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const r = await fetch(`/api/admin/withdrawals/${w._id}`, {
                                          method: "PATCH",
                                          headers: { "Content-Type": "application/json" },
                                          body: JSON.stringify({ status: "rejected", adminNote: "Refunded to creator balance" }),
                                        });
                                        if (r.ok) {
                                          notify("Rejected & refunded balance.");
                                          loadTabData("creator-club");
                                        }
                                      }}
                                      className="px-2 py-1 rounded bg-rose-500/20 text-rose-300 font-semibold"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-zinc-500">Processed</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
