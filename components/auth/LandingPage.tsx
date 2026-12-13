"use client";

import { useState } from "react";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronUp,
  Eye,
  KeyRound,
  LogIn,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserPlus,
  UtensilsCrossed,
} from "lucide-react";
import { getRoleLabel, matchActiveHostels } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

type LandingTab = "login" | "signup" | "guest";

export function LandingPage() {
  const {
    state,
    loginWithPassword,
    signUpWithInviteCode,
    enterGuestMode,
    resetDemo,
  } = useMessStore();

  const [activeTab, setActiveTab] = useState<LandingTab>("login");
  const [showDemoHelper, setShowDemoHelper] = useState(false);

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

  const guestLookup = matchActiveHostels(guestQuery, state.hostels);
  const showGuestSuggestions =
    guestQuery.trim().length >= 2 || guestDisambiguate;
  const visibleGuestSuggestions = showGuestSuggestions
    ? guestLookup.matches.slice(0, 5)
    : [];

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

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = loginWithPassword(loginEmail, loginPassword);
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

  const handleQuickUseCode = (code: string) => {
    setInviteCode(code);
    setSignupError(null);
    setActiveTab("signup");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Minimal Brand Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  MessOS
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                  Multi-Hostel
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Opt-Out Headcount, Live Meal Pulse &amp; Inventory-Gated Menus
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Hero & Value Pillars */}
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              Zero-Waste Hostel Mess Operating System
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Smarter hostel kitchens powered by real-time student signals.
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Students default to Eating and opt out before kitchen prep
                lockout. Mess teams track live plate counts, mid-meal execution
                alerts, inventory-gated demand, cost-neutral menu swaps, and
                surplus food broadcasts—isolated cleanly per hostel.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="text-xs font-bold text-slate-900">
                  Opt-Out RSVP + Cutoff Timers
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Accurate headcounts before prep starts with Admin override
                  controls.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="text-xs font-bold text-slate-900">
                  Dual-Rating Kitchen Pulse
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Separates Today&apos;s cooking execution from Lifetime dish
                  preference.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="text-xs font-bold text-slate-900">
                  Inventory &amp; Cost-Neutral Balancer
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Filters dish demand &amp; swaps strictly by In-Stock + Can-Buy
                  lists.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="text-xs font-bold text-slate-900">
                  Invite-Code Security &amp; Auditing
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Hostel Super Admins audit every Mess Admin in a dedicated
                  roster.
                </p>
              </div>
            </div>
          </div>

          {/* Right Auth & Guest Entry Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm lg:col-span-6">
            {/* 3 Entry Mode Tabs */}
            <div
              role="tablist"
              aria-label="Authentication Mode"
              className="mb-5 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "login"}
                onClick={() => {
                  setActiveTab("login");
                  setLoginError(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "login"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "signup"}
                onClick={() => {
                  setActiveTab("signup");
                  setSignupError(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "signup"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Invite Sign Up
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "guest"}
                onClick={() => {
                  setActiveTab("guest");
                  setGuestError(null);
                  setGuestDisambiguate(false);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === "guest"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Guest Mode
              </button>
            </div>

            {/* TAB 1: LOG IN */}
            {activeTab === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Sign In to Your Hostel
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Automatically routes you to your role and assigned hostel.
                  </p>
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                  >
                    {loginError}
                  </div>
                )}

                <label className="block text-xs">
                  <span className="mb-1 block font-semibold text-slate-700">
                    Email
                  </span>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@messos.app"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                  />
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block font-semibold text-slate-700">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  Log In
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* TAB 2: SIGN UP WITH INVITE CODE */}
            {activeTab === "signup" && (
              <form
                onSubmit={handleSignUpSubmit}
                noValidate
                className="space-y-3.5"
              >
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Sign Up with Hostel Invite Code
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Your invite code permanently binds your account to a hostel
                    and role. 1 email = 1 account.
                  </p>
                </div>

                {signupError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                  >
                    {signupError}
                  </div>
                )}

                <label className="block text-xs">
                  <span className="mb-1 block font-semibold text-slate-700">
                    Full Name <span className="text-rose-600">*</span>
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Rohan Deshmukh"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs">
                    <span className="mb-1 block font-semibold text-slate-700">
                      Email <span className="text-rose-600">*</span>
                    </span>
                    <input
                      type="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="name@college.edu"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                    />
                  </label>

                  <label className="block text-xs">
                    <span className="mb-1 block font-semibold text-slate-700">
                      Password <span className="text-rose-600">*</span>
                    </span>
                    <input
                      type="password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Min 4 characters"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                    />
                  </label>
                </div>

                <label className="block text-xs">
                  <span className="mb-1 block font-semibold text-slate-700">
                    Invite Code <span className="text-rose-600">*</span>
                  </span>
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g., NORTH-STU-2026 or NORTH-ADM-2026"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm uppercase text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 outline-none focus:border-slate-900"
                  />
                  {normalizedCode && (
                    <div className="mt-1.5">
                      {matchedInvite &&
                      matchedInvite.active &&
                      matchedInvite.usedCount < matchedInvite.maxUses ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <ShieldCheck className="h-3 w-3" />
                          Valid: {matchedHostel?.name ?? matchedInvite.hostelId}{" "}
                          · {getRoleLabel(matchedInvite.targetRole)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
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
                    <span className="mb-1 block font-semibold text-slate-700">
                      Roll Number (optional, for students)
                    </span>
                    <input
                      type="text"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      placeholder="e.g., 24CS145"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  Create Account &amp; Enter Dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* TAB 3: BROWSE AS GUEST (VIEW-ONLY) */}
            {activeTab === "guest" && (
              <form
                onSubmit={(e) => {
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
                }}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Browse as Guest (View-Only)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Enter your hostel&apos;s name to inspect its weekly menu,
                    macro estimates, and announcements. Interactive RSVP,
                    ratings, and suggestions are disabled.
                  </p>
                </div>

                {guestError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                  >
                    {guestError}
                  </div>
                )}

                {guestDisambiguate && guestLookup.matches.length > 1 && (
                  <div
                    role="status"
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900"
                  >
                    Multiple hostels match &ldquo;{guestQuery.trim()}&rdquo;.
                    Select one below or type a more specific name.
                  </div>
                )}

                <label className="block text-xs">
                  <span className="mb-1 block font-semibold text-slate-700">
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
                  />
                </label>

                {visibleGuestSuggestions.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
                    <div className="px-1.5 text-[11px] font-semibold text-slate-500">
                      Matching active hostels ({visibleGuestSuggestions.length})
                    </div>
                    {visibleGuestSuggestions.map((hostel) => (
                      <button
                        key={hostel.id}
                        type="button"
                        onClick={() => enterGuestMode(hostel.id)}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-slate-400 hover:bg-slate-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 text-slate-600" />
                          <span className="text-xs font-bold text-slate-900">
                            {hostel.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {hostel.capacity} students →
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                  Browse as Guest
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Collapsible Demo Quick-Login Helper */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <button
            type="button"
            onClick={() => setShowDemoHelper((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-700" />
              <span className="text-sm font-bold text-slate-900">
                Demo Quick-Login &amp; Invite Codes Helper
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                Dev Testing
              </span>
            </div>
            {showDemoHelper ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {showDemoHelper && (
            <div className="grid grid-cols-1 gap-6 border-t border-slate-200 p-5 lg:grid-cols-2">
              {/* Seeded Accounts */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-700">
                  Seeded Accounts (1-Click Sign In)
                </h3>
                <div className="space-y-2">
                  {state.users.map((u) => {
                    const hostelName = u.hostelId
                      ? state.hostels.find((h) => h.id === u.hostelId)?.name ??
                        u.hostelId
                      : "All Hostels";
                    return (
                      <div
                        key={u.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900">
                            {u.fullName}{" "}
                            <span className="font-medium text-slate-500">
                              ({getRoleLabel(u.role)})
                            </span>
                            {u.status === "suspended" && (
                              <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                Suspended
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {u.email} • pw:{" "}
                            <code className="font-mono text-slate-700">
                              {u.password}
                            </code>{" "}
                            • {hostelName}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const res = loginWithPassword(u.email, u.password);
                            if (!res.ok) {
                              setActiveTab("login");
                              setLoginEmail(u.email);
                              setLoginError(res.error);
                            }
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 transition hover:bg-slate-100 cursor-pointer"
                        >
                          Sign In
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Invite Codes */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-700">
                  Seeded Invite Codes (Click to Pre-Fill Sign Up)
                </h3>
                <div className="space-y-2">
                  {state.inviteCodes.map((ic) => {
                    const hostelName =
                      state.hostels.find((h) => h.id === ic.hostelId)?.name ??
                      ic.hostelId;
                    const usable = ic.active && ic.usedCount < ic.maxUses;
                    return (
                      <div
                        key={ic.code}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <code className="font-mono font-bold text-slate-900">
                              {ic.code}
                            </code>
                            <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {getRoleLabel(ic.targetRole)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {hostelName} • Uses: {ic.usedCount}/{ic.maxUses} •{" "}
                            {usable ? "Active" : "Exhausted / Inactive"}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleQuickUseCode(ic.code)}
                          className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
                        >
                          Use Code
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
