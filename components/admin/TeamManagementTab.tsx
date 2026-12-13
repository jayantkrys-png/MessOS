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
      <section className="rounded-2xl border border-slate-300 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                <ShieldAlert className="h-3 w-3" />
                Security Audit Roster
              </span>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                Authorized Mess Admins Roster
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Dedicated roster of every user holding{" "}
              <strong className="text-slate-800">Mess Admin</strong> access in{" "}
              {activeHostel.name}. Spot unknown sign-ups from leaked invite
              codes and revoke access in one click.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              {messAdmins.filter((a) => a.status === "active").length} active
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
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
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-4">Full Name</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Invite Code Used</th>
                  <th className="py-2.5 pr-4">Joined</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {messAdmins.map((admin) => {
                  const isSuspended = admin.status === "suspended";
                  return (
                    <tr
                      key={admin.id}
                      className={isSuspended ? "bg-rose-50/40" : ""}
                    >
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        {admin.fullName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{admin.email}</td>
                      <td className="py-3 pr-4">
                        <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                          {admin.joinedViaCode}
                        </code>
                      </td>
                      <td className="py-3 pr-4 text-slate-500">
                        {admin.joinedAt}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            isSuspended
                              ? "border-rose-200 bg-rose-50 text-rose-800"
                              : "border-emerald-200 bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          {isSuspended ? "Suspended" : "Active"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleUserStatus(admin.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                            isSuspended
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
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
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 border-b border-slate-200 pb-3.5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
            <KeyRound className="h-4 w-4 text-slate-700" />
            Invite Code Manager
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Generate capped Mess Admin codes (low cap recommended, e.g., 5) or
            Student codes for {activeHostel.name}. Rotate or deactivate anytime.
          </p>
        </div>

        <form
          onSubmit={handleGenerateCode}
          className="mb-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
        >
          {codeError && (
            <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {codeError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <label className="block text-xs sm:col-span-4">
              <span className="mb-1 block font-semibold text-slate-700">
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-slate-900"
              >
                <option value="mess_admin">Mess Admin (Low Cap)</option>
                <option value="student">Student</option>
              </select>
            </label>

            <label className="block text-xs sm:col-span-2">
              <span className="mb-1 block font-semibold text-slate-700">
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-slate-900"
              />
            </label>

            <label className="block text-xs sm:col-span-4">
              <span className="mb-1 block font-semibold text-slate-700">
                Custom Code (optional)
              </span>
              <input
                type="text"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="Leave blank to auto-generate"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs uppercase text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 outline-none focus:border-slate-900"
              />
            </label>

            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Generate
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {hostelInviteCodes.map((ic) => {
            const exhausted = ic.usedCount >= ic.maxUses;
            const usable = ic.active && !exhausted;
            return (
              <div
                key={ic.code}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-slate-900 border border-slate-200">
                      {ic.code}
                    </code>
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {getRoleLabel(ic.targetRole)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        usable
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      {!ic.active
                        ? "Deactivated"
                        : exhausted
                          ? "Limit Reached"
                          : "Active"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Uses: <strong>{ic.usedCount}</strong> / {ic.maxUses} •
                    Created by {ic.createdBy} ({ic.createdAt})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(ic.code)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedCode === ic.code ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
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
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                  >
                    {ic.active ? "Deactivate" : "Activate"}
                  </button>

                  <button
                    type="button"
                    onClick={() => rotateInviteCode(ic.code)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 transition hover:bg-slate-100 cursor-pointer"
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

      {/* 3. REGISTERED STUDENTS LIST & REVIEW MODERATION */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Registered Students List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Users className="h-4 w-4 text-slate-700" />
                Registered Students ({hostelStudents.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Search students by name, roll number, or email.
              </p>
            </div>
          </div>

          <div className="relative mb-3.5">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Search name, roll no., or email..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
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
                        ? "border-rose-200 bg-rose-50/40"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {stu.fullName}
                        </span>
                        {stu.rollNumber && (
                          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 border border-slate-200">
                            {stu.rollNumber}
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            isSuspended
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {isSuspended ? "Suspended" : "Active"}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {stu.email} • Code: {stu.joinedViaCode}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleUserStatus(stu.id)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        isSuspended
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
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

        {/* Live Review Spam Moderation */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs lg:col-span-5">
          <div className="mb-4 border-b border-slate-200 pb-3.5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-slate-700" />
              Live Review Moderation
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Remove spam or abusive Live Meal Pulse reviews in{" "}
              {activeHostel.name}.
            </p>
          </div>

          {hostelData.liveReviews.length === 0 ? (
            <EmptyState message="No live reviews in this hostel right now." />
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {hostelData.liveReviews.map((review) => (
                <div
                  key={review.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900">
                        {review.student}
                      </span>
                      <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        ★ {review.rating}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {review.createdAtLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">
                      {review.comment || "(No comment)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteLiveReview(review.id)}
                    aria-label="Delete live review"
                    className="shrink-0 rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 transition hover:bg-rose-100 cursor-pointer"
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
