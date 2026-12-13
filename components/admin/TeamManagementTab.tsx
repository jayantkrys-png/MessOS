"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/ui/Badges";
import { getRoleLabel, norm } from "@/lib/logic";
import { useMessStore } from "@/lib/store";
import type { AssignableRole } from "@/lib/types";

export function TeamManagementTab() {
  const {
    state,
    activeHostel,
    hostelData,
    toggleUserStatus,
    generateHostelInviteCode,
    toggleInviteCodeActive,
    rotateInviteCode,
    deleteLiveReview,
  } = useMessStore();

  const [targetRole, setTargetRole] =
    useState<Extract<AssignableRole, "mess_admin" | "student">>("mess_admin");
  const [maxUses, setMaxUses] = useState<number>(5);
  const [customCode, setCustomCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [studentQuery, setStudentQuery] = useState("");

  if (!activeHostel) return null;

  const messAdmins = state.users.filter(
    (u) => u.hostelId === activeHostel.id && u.role === "mess_admin",
  );
  const hostelStudents = state.users.filter(
    (u) => u.hostelId === activeHostel.id && u.role === "student",
  );
  const filteredStudents = hostelStudents.filter((stu) => {
    const q = norm(studentQuery);
    if (!q) return true;
    return (
      norm(stu.fullName).includes(q) ||
      norm(stu.email).includes(q) ||
      norm(stu.rollNumber).includes(q)
    );
  });

  const hostelInviteCodes = state.inviteCodes.filter(
    (c) => c.hostelId === activeHostel.id,
  );

  const handleRoleChange = (
    role: Extract<AssignableRole, "mess_admin" | "student">,
  ) => {
    setTargetRole(role);
    setMaxUses(role === "mess_admin" ? 5 : 200);
  };

  const handleGenerateCode = (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    const res = generateHostelInviteCode({
      targetRole,
      maxUses,
      customCode,
    });
    if (!res.ok) {
      setCodeError(res.error);
    } else {
      setCustomCode("");
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 1800);
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP PRIORITY SECURITY SECTION: AUTHORIZED MESS ADMINS ROSTER */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444]">
                <ShieldAlert className="h-3 w-3" />
                Security Audit Roster
              </span>
              <h2 className="text-base font-semibold text-ink-primary">
                Authorized Mess Admins Roster
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              Every user holding <strong>Mess Admin</strong> access in{" "}
              {activeHostel.name}. Revoke access in one click if an external
              person used an admin code.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
            <span className="rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-[#15803D] dark:text-[#4ADE80]">
              {messAdmins.filter((a) => a.status === "active").length} active
            </span>
            <span className="rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 text-ink-secondary">
              {messAdmins.length} total
            </span>
          </div>
        </div>

        {messAdmins.length === 0 ? (
          <EmptyState message="No Mess Admins registered for this hostel yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 pr-4">Full Name</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Invite Code Used</th>
                  <th className="py-2.5 pr-4">Joined</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {messAdmins.map((admin) => {
                  const isSuspended = admin.status === "suspended";
                  return (
                    <tr
                      key={admin.id}
                      className={isSuspended ? "bg-[#DC2626]/5" : ""}
                    >
                      <td className="py-3 pr-4 font-semibold text-ink-primary">
                        {admin.fullName}
                      </td>
                      <td className="py-3 pr-4 text-ink-secondary">
                        {admin.email}
                      </td>
                      <td className="py-3 pr-4">
                        <code className="rounded border border-hairline bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-ink-primary">
                          {admin.joinedViaCode}
                        </code>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] tabular-nums text-ink-secondary">
                        {admin.joinedAt}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            isSuspended
                              ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
                              : "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                          }`}
                        >
                          {isSuspended ? "Suspended" : "Active"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(admin.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                            isSuspended
                              ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                              : "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444] hover:bg-[#DC2626]/15"
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Reactivate
                            </>
                          ) : (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              Revoke / Suspend
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 2. INVITE CODE MANAGER */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 border-b border-hairline pb-3.5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-primary">
            <KeyRound className="h-4 w-4 text-forest" />
            Invite Code Manager
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Generate capped Mess Admin codes (low cap recommended) or Student
            codes for {activeHostel.name}.
          </p>
        </div>

        <form
          onSubmit={handleGenerateCode}
          className="mb-5 rounded-xl border border-hairline bg-surface-subtle/60 p-4"
        >
          {codeError && (
            <div className="mb-3 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2 text-xs font-medium text-[#DC2626] dark:text-[#EF4444]">
              {codeError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <label className="block text-xs sm:col-span-4">
              <span className="mb-1 block font-medium text-ink-secondary">
                Target Role
              </span>
              <select
                value={targetRole}
                onChange={(e) =>
                  handleRoleChange(
                    e.target.value as Extract<
                      AssignableRole,
                      "mess_admin" | "student"
                    >,
                  )
                }
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs font-medium text-ink-primary outline-none focus:border-forest"
              >
                <option value="mess_admin">Mess Admin (Low Cap)</option>
                <option value="student">Student</option>
              </select>
            </label>

            <label className="block text-xs sm:col-span-2">
              <span className="mb-1 block font-medium text-ink-secondary">
                Max Uses
              </span>
              <input
                type="number"
                min={1}
                max={5000}
                value={maxUses}
                onChange={(e) =>
                  setMaxUses(Number.parseInt(e.target.value, 10) || 1)
                }
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-xs tabular-nums text-ink-primary outline-none focus:border-forest"
              />
            </label>

            <label className="block text-xs sm:col-span-4">
              <span className="mb-1 block font-medium text-ink-secondary">
                Custom Code (optional)
              </span>
              <input
                type="text"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="Auto-generate"
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-xs uppercase text-ink-primary placeholder:normal-case placeholder:font-sans placeholder:text-ink-secondary/60 outline-none focus:border-forest"
              />
            </label>

            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-forest px-3 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Generate
            </button>
          </div>
        </form>

        <div className="divide-y divide-hairline">
          {hostelInviteCodes.map((ic) => {
            const exhausted = ic.usedCount >= ic.maxUses;
            const usable = ic.active && !exhausted;
            return (
              <div
                key={ic.code}
                className="flex flex-col justify-between gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded-lg border border-hairline bg-surface-subtle px-2.5 py-0.5 font-mono text-xs font-semibold text-ink-primary">
                      {ic.code}
                    </code>
                    <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                      {getRoleLabel(ic.targetRole)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        usable
                          ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                          : "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
                      }`}
                    >
                      {!ic.active
                        ? "Deactivated"
                        : exhausted
                          ? "Limit Reached"
                          : "Active"}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] tabular-nums text-ink-secondary">
                    Uses: {ic.usedCount} / {ic.maxUses} · Created by{" "}
                    {ic.createdBy} ({ic.createdAt})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(ic.code)}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[11px] font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                  >
                    {copiedCode === ic.code ? (
                      <>
                        <Check className="h-3 w-3 text-[#16A34A]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleInviteCodeActive(ic.code)}
                    className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[11px] font-medium text-ink-secondary transition hover:text-ink-primary cursor-pointer"
                  >
                    {ic.active ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    type="button"
                    onClick={() => rotateInviteCode(ic.code)}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[11px] font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Rotate
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. REGISTERED STUDENTS & LIVE REVIEW MODERATION */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 border-b border-hairline pb-3.5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink-primary">
              <Users className="h-4 w-4 text-forest" />
              Registered Students ({hostelStudents.length})
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Search students by name, roll number, or email.
            </p>
          </div>

          <div className="relative mb-3.5">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-ink-secondary" />
            <input
              type="text"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Search name, roll no., or email..."
              className="w-full rounded-xl border border-hairline bg-canvas py-2 pr-3 pl-8 text-xs text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
            />
          </div>

          {filteredStudents.length === 0 ? (
            <EmptyState message="No matching students found in this hostel." />
          ) : (
            <div className="space-y-2">
              {filteredStudents.map((stu) => {
                const isSuspended = stu.status === "suspended";
                return (
                  <div
                    key={stu.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                      isSuspended
                        ? "border-[#DC2626]/30 bg-[#DC2626]/5"
                        : "border-hairline bg-surface-subtle/60"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink-primary">
                          {stu.fullName}
                        </span>
                        {stu.rollNumber && (
                          <span className="rounded border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                            {stu.rollNumber}
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            isSuspended
                              ? "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
                              : "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                          }`}
                        >
                          {isSuspended ? "Suspended" : "Active"}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-ink-secondary">
                        {stu.email} ·{" "}
                        <span className="font-mono">{stu.joinedViaCode}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleUserStatus(stu.id)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        isSuspended
                          ? "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]"
                          : "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626] dark:text-[#EF4444]"
                      }`}
                    >
                      {isSuspended ? "Reactivate" : "Suspend"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 border-b border-hairline pb-3.5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink-primary">
              <ShieldCheck className="h-4 w-4 text-forest" />
              Live Review Moderation
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Remove spam Live Feedback reviews in {activeHostel.name}.
            </p>
          </div>

          {hostelData.liveReviews.length === 0 ? (
            <EmptyState message="No live reviews in this hostel right now." />
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {hostelData.liveReviews.map((review) => (
                <div
                  key={review.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-hairline bg-surface-subtle/60 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-ink-primary">
                        {review.student}
                      </span>
                      <span className="rounded border border-[#D97706]/30 bg-[#D97706]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                        ★ {review.rating}
                      </span>
                      <span className="font-mono text-[10px] text-ink-secondary">
                        {review.createdAtLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-ink-secondary">
                      {review.comment || "(No comment)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteLiveReview(review.id)}
                    aria-label="Delete live review"
                    className="shrink-0 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 p-1.5 text-[#DC2626] dark:text-[#EF4444] transition hover:bg-[#DC2626]/15 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
