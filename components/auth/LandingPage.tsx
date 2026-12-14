"use client";

import { useState } from "react";
import {
  ArrowRight,
  Building2,
  Eye,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  getCurrentMealId,
  getMealHeadcount,
  getMealLifetimeStats,
  getMealRsvpStatus,
  getRoleLabel,
  getTodayPulseStats,
  matchActiveHostels,
} from "@/lib/logic";
import { useMessStore } from "@/lib/store";

type AuthModalTab = "login" | "signup" | "guest";

const IS_NON_PROD = process.env.NODE_ENV !== "production";

export function LandingPage() {
  const {
    state,
    hydrated,
    todayName,
    currentMealType,
    nowMs,
    loginWithPassword,
    launchDemoProfile,
    signUpWithInviteCode,
    createSelfServeHostel,
    enterGuestMode,
    clearAuthModalInitialTab,
    resetDemo,
  } = useMessStore();

  const [authModalOpen, setAuthModalOpen] = useState(
    Boolean(state.authModalInitialTab),
  );
  const [authTab, setAuthTab] = useState<AuthModalTab>(
    state.authModalInitialTab ?? "login",
  );
  const [createHostelOpen, setCreateHostelOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  // Create Hostel form state
  const [newHostelName, setNewHostelName] = useState("");
  const [newHostelCapacity, setNewHostelCapacity] = useState<number>(120);
  const [adminFullName, setAdminFullName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [createHostelError, setCreateHostelError] = useState<string | null>(
    null,
  );

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sign-up form state
  const [fullName, setFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [signupError, setSignupError] = useState<string | null>(null);

  // Guest hostel text lookup
  const [guestQuery, setGuestQuery] = useState("");
  const [guestError, setGuestError] = useState<string | null>(null);
  const [guestDisambiguate, setGuestDisambiguate] = useState(false);

  const openAuthModal = (tab: AuthModalTab) => {
    clearAuthModalInitialTab();
    setAuthTab(tab);
    setLoginError(null);
    setSignupError(null);
    setGuestError(null);
    setGuestDisambiguate(false);
    setAuthModalOpen(true);
  };

  // Live preview strip data (read-only from Hostel A active meal)
  const previewHostel = state.hostels[0];
  const previewData = previewHostel
    ? state.hostelDataById[previewHostel.id]
    : undefined;
  const previewMealId = previewData
    ? getCurrentMealId(previewData.menu, todayName, currentMealType)
    : null;
  const previewMeal =
    previewData && previewMealId
      ? previewData.menu.find((m) => m.id === previewMealId)
      : undefined;
  const previewHc =
    previewMeal && previewData && previewHostel
      ? getMealHeadcount(
          previewMeal.id,
          previewData.skips,
          previewHostel.capacity,
        )
      : null;
  const previewRsvp =
    previewMeal && previewData
      ? getMealRsvpStatus(
          previewMeal.day,
          previewMeal.mealType,
          todayName,
          previewData.mealScheduleConfig,
          hydrated ? nowMs : null,
        )
      : null;
  const previewToday =
    previewMeal && previewData
      ? getTodayPulseStats(previewMeal.id, previewData.liveReviews)
      : null;
  const previewLifetime =
    previewMeal && previewData
      ? getMealLifetimeStats(
          previewMeal,
          previewData.feedback,
          previewData.liveReviews,
        )
      : null;

  // Live preview of entered invite code
  const normalizedCode = inviteCode.trim().toUpperCase();
  const matchedInvite = normalizedCode
    ? state.inviteCodes.find((c) => c.code.toUpperCase() === normalizedCode)
    : undefined;
  const matchedHostel = matchedInvite
    ? state.hostels.find((h) => h.id === matchedInvite.hostelId)
    : undefined;
  const showRollField =
    !matchedInvite || matchedInvite.targetRole === "student";

  // Guest active hostel matching
  const guestLookup = matchActiveHostels(guestQuery, state.hostels);
  const showGuestSuggestions =
    guestQuery.trim().length >= 2 || guestDisambiguate;
  const visibleGuestSuggestions = showGuestSuggestions
    ? guestLookup.matches.slice(0, 5)
    : [];

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await loginWithPassword(loginEmail, loginPassword);
    if (!res.ok) {
      setLoginError(res.error);
    }
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    const res = signUpWithInviteCode({
      fullName,
      email: signupEmail,
      rollNumber,
      password: signupPassword,
      code: inviteCode,
    });
    if (!res.ok) {
      setSignupError(res.error);
    }
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGuestError(null);
    setGuestDisambiguate(false);
    const trimmed = guestQuery.trim();
    if (!trimmed) {
      setGuestError("Please enter a hostel name to continue.");
      return;
    }
    if (guestLookup.exactMatch) {
      enterGuestMode(guestLookup.exactMatch.id);
      return;
    }
    if (guestLookup.matches.length === 1) {
      enterGuestMode(guestLookup.matches[0].id);
      return;
    }
    if (guestLookup.matches.length > 1) {
      setGuestDisambiguate(true);
      return;
    }
    setGuestError(
      "No active hostel found with that name. Check the spelling and try again.",
    );
  };

  const handleQuickUseCode = (code: string) => {
    setInviteCode(code);
    setDemoModalOpen(false);
    openAuthModal("signup");
  };

  const handleCreateHostelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateHostelError(null);
    const res = createSelfServeHostel({
      hostelName: newHostelName,
      capacity: newHostelCapacity,
      fullName: adminFullName,
      email: adminEmail,
      password: adminPassword,
    });
    if (!res.ok) {
      setCreateHostelError(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex flex-col">
      {/* Minimal Sticky Top Navbar (1px bottom hairline) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a href="#" className="flex items-center gap-2.5">
            <BrandMark />
            <span className="text-sm font-semibold tracking-tight text-ink-primary">
              MessOS
            </span>
          </a>

          <nav
            aria-label="Landing Navigation"
            className="hidden items-center gap-6 text-xs font-medium text-ink-secondary sm:flex"
          >
            <a
              href="#how-it-works"
              className="transition hover:text-ink-primary"
            >
              How it works
            </a>
            <a href="#hostels" className="transition hover:text-ink-primary">
              Hostels
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDemoError(null);
                setDemoModalOpen(true);
              }}
              className="rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-ink-secondary/40 hover:text-ink-primary cursor-pointer"
            >
              Demo Cases
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
            >
              Log In
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Centered Editorial Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 pt-14 pb-16 text-center sm:px-6 sm:pt-22 sm:pb-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-subtle px-3 py-1 font-mono text-[11px] font-medium tracking-wider text-ink-secondary uppercase">
            Multi-Hostel Dining OS
          </div>

          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-ink-primary sm:text-5xl sm:leading-[1.1]">
            Know what&apos;s cooking.
            <br />
            Skip the guesswork.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            Default opt-out headcounts, live kitchen execution ratings, and
            inventory-gated menu swaps—isolated cleanly for every hostel hall.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openAuthModal("signup")}
              className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
            >
              Join or Sign In
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateHostelError(null);
                setCreateHostelOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-5 py-2.5 text-sm font-medium text-ink-primary transition hover:border-ink-secondary/40 cursor-pointer"
            >
              <Building2 className="h-4 w-4 text-forest" />
              Create Hostel
            </button>
          </div>

          {/* Quiet Horizontal Live Preview Strip */}
          {previewMeal && previewHc && previewRsvp && (
            <div className="mt-12 rounded-2xl border border-hairline bg-surface p-4 text-left sm:px-5 sm:py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#16A34A] dark:text-[#22C55E]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A] dark:bg-[#22C55E]" />
                      Today · {previewMeal.mealType}
                    </span>
                    <span className="text-[11px] text-ink-secondary">
                      {previewHostel?.name}
                    </span>
                  </div>
                  <p className="truncate text-sm font-medium text-ink-primary">
                    {previewMeal.items.join(" · ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 font-mono text-[11px] tabular-nums text-ink-primary">
                    {previewHc.eating} eating / {previewHc.skipping} skipping
                  </span>

                  <span
                    className={`rounded-full border px-2.5 py-1 font-mono text-[11px] tabular-nums ${
                      previewRsvp.isLocked
                        ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
                        : "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A] dark:text-[#22C55E]"
                    }`}
                  >
                    {previewRsvp.isLocked
                      ? "Locked"
                      : previewRsvp.timeRemaining
                        ? `Closes ${previewRsvp.timeRemaining}`
                        : `Cutoff ${previewRsvp.cutoffTimeLabel}`}
                  </span>

                  <span className="rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2.5 py-1 font-mono text-[11px] tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                    ★{" "}
                    {(
                      previewToday?.avg ??
                      previewLifetime?.avg ??
                      0
                    ).toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 1px Hairline Divider + Card-Free 3-Column Editorial Feature Strip */}
        <section
          id="how-it-works"
          className="border-t border-hairline bg-canvas"
        >
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
            <div className="grid grid-cols-1 divide-y divide-hairline md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="py-6 first:pt-0 md:py-0 md:pr-8">
                <div className="font-mono text-xs font-medium tabular-nums text-ink-secondary">
                  01
                </div>
                <h2 className="mt-2 text-base font-semibold text-ink-primary">
                  Live Feedback
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Students rate today&apos;s batch alongside a Worth Going
                  verdict. Mid-meal execution alerts surface cold trays without
                  distorting long-term menu rankings.
                </p>
              </div>

              <div className="py-6 md:px-8 md:py-0">
                <div className="font-mono text-xs font-medium tabular-nums text-ink-secondary">
                  02
                </div>
                <h2 className="mt-2 text-base font-semibold text-ink-primary">
                  Locked Headcount
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Residents default to Eating and tap once to skip before the
                  prep cutoff. Kitchen teams lock exact plate counts with
                  real-time Admin overrides.
                </p>
              </div>

              <div className="py-6 last:pb-0 md:py-0 md:pl-8">
                <div className="font-mono text-xs font-medium tabular-nums text-ink-secondary">
                  03
                </div>
                <h2 className="mt-2 text-base font-semibold text-ink-primary">
                  Surplus Alerts
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Post-meal leftover batches broadcast immediately to student
                  feeds with approximate portions and pickup cutoffs—then close
                  in one click when claimed.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Hostels Strip */}
        <section id="hostels" className="border-t border-hairline">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-sm font-semibold text-ink-primary">
                Isolated Multi-Hostel Workspaces
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                {state.hostels.length} active dining halls configured with
                invite-code onboarding and Super Admin roster auditing.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDemoError(null);
                  setDemoModalOpen(true);
                }}
                className="rounded-full border border-hairline bg-surface px-4 py-1.5 text-xs font-medium text-ink-primary transition hover:border-forest cursor-pointer"
              >
                Explore Demo Cases
              </button>
              <button
                type="button"
                onClick={() => openAuthModal("guest")}
                className="rounded-full border border-hairline bg-surface px-4 py-1.5 text-xs font-medium text-ink-primary transition hover:border-ink-secondary/40 cursor-pointer"
              >
                Search Hostel as Guest
              </button>
              {IS_NON_PROD && (
                <button
                  type="button"
                  onClick={resetDemo}
                  className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition hover:text-ink-primary cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Demo
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* CENTERED AUTHENTICATION MODAL */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="MessOS Authentication"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuthModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BrandMark />
                <span className="text-sm font-semibold text-ink-primary">
                  MessOS Access
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close dialog"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary transition hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Auth Modal Tabs */}
            <div
              role="tablist"
              aria-label="Authentication Mode"
              className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-hairline bg-surface-subtle p-1"
            >
              {(
                [
                  { id: "login", label: "Log In" },
                  { id: "signup", label: "Sign Up" },
                  { id: "guest", label: "Guest" },
                ] as const
              ).map((tab) => {
                const active = authTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setAuthTab(tab.id);
                      setLoginError(null);
                      setSignupError(null);
                      setGuestError(null);
                      setGuestDisambiguate(false);
                    }}
                    className={`rounded-lg px-2 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? "bg-forest text-white"
                        : "text-ink-secondary hover:text-ink-primary"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: LOG IN */}
            {authTab === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                {loginError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#EF4444]"
                  >
                    {loginError}
                  </div>
                )}

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Email
                  </span>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@messos.in"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                >
                  Log In
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* TAB 2: JOIN WITH CODE */}
            {authTab === "signup" && (
              <form
                onSubmit={handleSignUpSubmit}
                noValidate
                className="space-y-3"
              >
                {signupError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#EF4444]"
                  >
                    {signupError}
                  </div>
                )}

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Full Name <span className="text-[#DC2626]">*</span>
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Rohan Deshmukh"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="mb-1 block font-medium text-ink-secondary">
                      Email <span className="text-[#DC2626]">*</span>
                    </span>
                    <input
                      type="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="name@college.edu"
                      className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="mb-1 block font-medium text-ink-secondary">
                      Password <span className="text-[#DC2626]">*</span>
                    </span>
                    <input
                      type="password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Min 4 chars"
                      className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                    />
                  </label>
                </div>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Invite Code <span className="text-[#DC2626]">*</span>
                  </span>
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g., NORTH-STU-26"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 font-mono text-sm uppercase text-ink-primary placeholder:normal-case placeholder:font-sans placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                  {normalizedCode && (
                    <div className="mt-1.5">
                      {matchedInvite &&
                      matchedInvite.active &&
                      matchedInvite.usedCount < matchedInvite.maxUses ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                          <ShieldCheck className="h-3 w-3" />
                          {matchedHostel?.name ?? matchedInvite.hostelId} ·{" "}
                          {getRoleLabel(matchedInvite.targetRole)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                          {matchedInvite
                            ? "Code inactive or usage limit reached"
                            : "Unrecognized invite code"}
                        </span>
                      )}
                    </div>
                  )}
                </label>

                {showRollField && (
                  <label className="block text-xs">
                    <span className="mb-1 block font-medium text-ink-secondary">
                      Roll Number (optional, for students)
                    </span>
                    <input
                      type="text"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      placeholder="e.g., 24CS145"
                      className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                >
                  Create Account &amp; Enter
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* TAB 3: GUEST VIEW (TEXT LOOKUP) */}
            {authTab === "guest" && (
              <form onSubmit={handleGuestSubmit} className="space-y-3.5">
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Enter an active hostel name to view its weekly menu, macro
                  ranges, and notices in read-only mode.
                </p>

                {guestError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#EF4444]"
                  >
                    {guestError}
                  </div>
                )}

                {guestDisambiguate && guestLookup.matches.length > 1 && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 px-3.5 py-2.5 text-xs font-medium text-[#B45309] dark:text-[#FBBF24]"
                  >
                    Multiple hostels match &ldquo;{guestQuery.trim()}&rdquo;.
                    Select one below or type a more specific name.
                  </div>
                )}

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Hostel Name
                  </span>
                  <input
                    type="text"
                    value={guestQuery}
                    onChange={(e) => {
                      setGuestQuery(e.target.value);
                      setGuestError(null);
                      setGuestDisambiguate(false);
                    }}
                    placeholder="Enter hostel name, e.g. North Hall"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                </label>

                {visibleGuestSuggestions.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-hairline bg-surface-subtle p-2">
                    <div className="px-1.5 text-[11px] font-medium text-ink-secondary">
                      Matching active hostels ({visibleGuestSuggestions.length})
                    </div>
                    {visibleGuestSuggestions.map((hostel) => (
                      <button
                        key={hostel.id}
                        type="button"
                        onClick={() => enterGuestMode(hostel.id)}
                        className="flex w-full items-center justify-between rounded-lg border border-hairline bg-surface px-3 py-2 text-left transition hover:border-forest cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 text-ink-secondary" />
                          <span className="text-xs font-semibold text-ink-primary">
                            {hostel.name}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                          {hostel.capacity} →
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
                  <Lock className="h-3 w-3 shrink-0" />
                  Read-only: Meal status, ratings, and suggestions remain disabled.
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                  Browse as Guest
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SELF-SERVE CREATE HOSTEL MODAL */}
      {createHostelOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Hostel"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateHostelOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-forest" />
                <div>
                  <h2 className="text-sm font-semibold text-ink-primary">
                    Create a Hostel Workspace
                  </h2>
                  <p className="text-[11px] text-ink-secondary">
                    Provisions an isolated hostel &amp; Hostel Super Admin
                    account.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCreateHostelOpen(false)}
                aria-label="Close create hostel dialog"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary transition hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateHostelSubmit}
              noValidate
              className="space-y-3"
            >
              {createHostelError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#EF4444]"
                >
                  {createHostelError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <label className="block text-xs sm:col-span-8">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Hostel Name <span className="text-[#DC2626]">*</span>
                  </span>
                  <input
                    type="text"
                    value={newHostelName}
                    onChange={(e) => setNewHostelName(e.target.value)}
                    placeholder="e.g., Hostel C — East Wing"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                </label>

                <label className="block text-xs sm:col-span-4">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Capacity
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    value={newHostelCapacity}
                    onChange={(e) =>
                      setNewHostelCapacity(
                        Number.parseInt(e.target.value, 10) || 120,
                      )
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-sm tabular-nums text-ink-primary outline-none focus:border-forest"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="mb-1 block font-medium text-ink-secondary">
                  Your Full Name <span className="text-[#DC2626]">*</span>
                </span>
                <input
                  type="text"
                  value={adminFullName}
                  onChange={(e) => setAdminFullName(e.target.value)}
                  placeholder="e.g., Meera Kulkarni"
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Admin Email <span className="text-[#DC2626]">*</span>
                  </span>
                  <input
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="warden@hostel.edu"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-medium text-ink-secondary">
                    Password <span className="text-[#DC2626]">*</span>
                  </span>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Min 4 chars"
                    className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-white transition hover:bg-forest-hover cursor-pointer"
              >
                Create Hostel &amp; Open Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PUBLIC DEMO CASES & SAMPLE INVITE CODES MODAL */}
      {demoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Demo Cases"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDemoModalOpen(false);
          }}
        >
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-hairline pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-forest" />
                  <h2 className="text-sm font-semibold text-ink-primary">
                    Interactive Demo Cases
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Launch a pre-seeded role scenario in your browser sandbox, or
                  test invite-code sign-up.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                aria-label="Close demo cases dialog"
                className="rounded-lg border border-hairline p-1.5 text-ink-secondary transition hover:text-ink-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {demoError && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2 text-xs text-[#DC2626] dark:text-[#EF4444]">
                <span>{demoError}</span>
                <button
                  type="button"
                  onClick={() => {
                    resetDemo();
                    setDemoError(null);
                  }}
                  className="rounded-lg border border-current px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                >
                  Reset Sandbox
                </button>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  Guided Role &amp; Multi-Hostel Scenarios
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    resetDemo();
                    setDemoError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition hover:text-ink-primary cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Demo Data
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {[
                  {
                    id: "case-owner",
                    title: "Jayant K. (Platform Owner)",
                    badge: "All Hostels",
                    description:
                      "Platform Owner Console across North Hall, South Hall, and East Wing with 1-click hostel inspection.",
                    actionType: "demo" as const,
                    userId: "usr-owner",
                    meta: "jayant.krys@gmail.com",
                  },
                  {
                    id: "case-super-north",
                    title: "Aarav Sharma (Super Admin)",
                    badge: "North Hall · 120 Students",
                    description:
                      "Full hostel operations, Staff & Invite Codes roster, Past Records headcount chart, and Excel export.",
                    actionType: "demo" as const,
                    userId: "usr-super-a",
                    meta: "aarav.sharma@messos.in · super123",
                  },
                  {
                    id: "case-admin-north",
                    title: "Ramesh Verma (Mess Admin)",
                    badge: "North Hall · Veg + Non-Veg",
                    description:
                      "Kitchen Today ops, 12-hour lock timings, 12-item stock tracker, feasible student demand, and surplus notices.",
                    actionType: "demo" as const,
                    userId: "usr-adm-a1",
                    meta: "ramesh.verma@messos.in · admin123",
                  },
                  {
                    id: "case-student-north",
                    title: "Priya Nair (Student)",
                    badge: "North Hall · Veg + Non-Veg",
                    description:
                      "Active extra-food banner, Eating/Skipping toggle, inline macros, Veg/Non-Veg filter, and 1-per-meal review.",
                    actionType: "demo" as const,
                    userId: "usr-stu-a1",
                    meta: "priya.nair@messos.in · student123",
                  },
                  {
                    id: "case-student-south",
                    title: "Rohan Mehta (Student)",
                    badge: "South Hall · Veg-Only Today",
                    description:
                      "Isolated 95-student hostel with Veg-only Lunch & Dinner (conditional Non-Veg toggle hidden automatically).",
                    actionType: "demo" as const,
                    userId: "usr-stu-b1",
                    meta: "rohan.mehta@messos.in · student123",
                  },
                  {
                    id: "case-guest-north",
                    title: "Guest Visitor (Guest)",
                    badge: "North Hall · View-Only",
                    description:
                      "Read-only schedule, macros, ratings, and Switch Hostel search across North Hall, South Hall, and East Wing.",
                    actionType: "guest" as const,
                    hostelId: "hostel-a",
                    meta: "Read-only preview",
                  },
                ].map((demoCase) => (
                  <div
                    key={demoCase.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-hairline bg-surface-subtle p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-ink-primary">
                          {demoCase.title}
                        </span>
                        <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                          {demoCase.badge}
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary">
                        {demoCase.description}
                      </p>
                      <div className="font-mono text-[11px] text-ink-secondary">
                        {demoCase.meta}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDemoError(null);
                        if (demoCase.actionType === "guest") {
                          setDemoModalOpen(false);
                          enterGuestMode(demoCase.hostelId);
                          return;
                        }
                        const res = launchDemoProfile(demoCase.userId);
                        if (!res.ok) {
                          setDemoError(
                            `${res.error} Click Reset Demo Data to restore this profile.`,
                          );
                        } else {
                          setDemoModalOpen(false);
                        }
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full bg-forest px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                    >
                      Launch Case
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-hairline pt-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                Sample Invite Codes (Test Sign-Up Flow)
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {state.inviteCodes
                  .filter((ic) => ic.active && ic.usedCount < ic.maxUses)
                  .map((ic) => {
                    const hostelName =
                      state.hostels.find((h) => h.id === ic.hostelId)?.name ??
                      ic.hostelId;
                    return (
                      <div
                        key={ic.code}
                        className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface-subtle px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <code className="font-mono font-semibold text-ink-primary">
                              {ic.code}
                            </code>
                            <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 text-[10px] text-ink-secondary">
                              {getRoleLabel(ic.targetRole)}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[10px] tabular-nums text-ink-secondary">
                            {hostelName} · {ic.usedCount}/{ic.maxUses} used
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickUseCode(ic.code)}
                          className="shrink-0 rounded-lg border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                        >
                          Use Code
                        </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
