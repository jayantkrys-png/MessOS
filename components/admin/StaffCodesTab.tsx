"use client";

import { useState } from "react";
import { Check, Copy, RefreshCw, Search, Trash2, Volume2, VolumeX } from "lucide-react";
import { EmptyState } from "@/components/ui/Badges";
import { norm } from "@/lib/logic";
import { useMessStore } from "@/lib/store";

export function StaffCodesTab() {
  const {
    state,
    activeHostel,
    toggleUserStatus,
    toggleStudentReviewsMuted,
    removeUserAccount,
    toggleAllowNewSignups,
    generateHostelInviteCode,
    rotateInviteCode,
  } = useMessStore();

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [studentQuery, setStudentQuery] = useState("");

  if (!activeHostel) return null;

  const messStaff = state.users.filter(
    (u) => u.hostelId === activeHostel.id && u.role === "mess_admin",
  );
  const students = state.users.filter(
    (u) => u.hostelId === activeHostel.id && u.role === "student",
  );
  const filteredStudents = students.filter((s) => {
    const q = norm(studentQuery);
    if (!q) return true;
    return (
      norm(s.fullName).includes(q) ||
      norm(s.email).includes(q) ||
      norm(s.rollNumber).includes(q)
    );
  });

  const activeStudentCode = state.inviteCodes.find(
    (c) =>
      c.hostelId === activeHostel.id &&
      c.targetRole === "student" &&
      c.active,
  );
  const activeStaffCode = state.inviteCodes.find(
    (c) =>
      c.hostelId === activeHostel.id &&
      c.targetRole === "mess_admin" &&
      c.active,
  );

  const allowNewSignups = activeHostel.allowNewSignups !== false;

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 1800);
  };

  const handleNewCode = (targetRole: "student" | "mess_admin", existingCode?: string) => {
    if (existingCode) {
      rotateInviteCode(existingCode);
    } else {
      generateHostelInviteCode({
        targetRole,
        maxUses: targetRole === "mess_admin" ? 5 : 200,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* TOP 7/5 SPLIT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT (7 cols): MESS STAFF */}
        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3.5">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                MESS STAFF
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                Authorized kitchen managers in {activeHostel.name}. Remove or
                suspend anyone holding an unauthorized admin code.
              </p>
            </div>
            <span className="rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-forest dark:text-[#4ADE80]">
              {messStaff.length} staff
            </span>
          </div>

          {messStaff.length === 0 ? (
            <EmptyState message="No mess staff accounts in this hostel." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead>
                  <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    <th className="py-2.5 pr-3">Name</th>
                    <th className="py-2.5 pr-3">Email</th>
                    <th className="py-2.5 pr-3">Role</th>
                    <th className="py-2.5 pr-3">Last Active</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {messStaff.map((staff) => (
                    <tr key={staff.id}>
                      <td className="py-3 pr-3 font-semibold text-ink-primary">
                        {staff.fullName}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-ink-secondary">
                        {staff.email}
                      </td>
                      <td className="py-3 pr-3 text-ink-secondary">
                        Mess Staff
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] tabular-nums text-ink-secondary">
                        {staff.lastActiveAt ?? "11:30 AM"}
                      </td>
                      <td className="py-3 pr-3">
                        {staff.status === "active" ? (
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(staff.id)}
                            title="Click to suspend access"
                            className="rounded-full bg-forest/10 px-2.5 py-0.5 text-[10px] font-medium text-forest dark:text-[#4ADE80] cursor-pointer"
                          >
                            Active
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(staff.id)}
                            title="Click to reactivate"
                            className="rounded-full bg-crimson/15 px-2.5 py-0.5 text-[10px] font-medium text-crimson cursor-pointer"
                          >
                            Suspended
                          </button>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeUserAccount(staff.id)}
                          className="rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-crimson transition hover:border-crimson cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* RIGHT (5 cols): HOSTEL INVITE CODES */}
        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 border-b border-hairline pb-3.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              HOSTEL INVITE CODES
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Share join codes with students or staff. Rotate codes immediately
              after onboarding.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                label: "Student Join Code",
                role: "student" as const,
                invite: activeStudentCode,
              },
              {
                label: "Mess Staff Join Code",
                role: "mess_admin" as const,
                invite: activeStaffCode,
              },
            ].map(({ label, role, invite }) => (
              <div
                key={label}
                className="rounded-xl border border-hairline bg-surface-subtle/60 p-3.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-secondary">
                    {label}
                  </span>
                  {invite && (
                    <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                      {invite.usedCount}/{invite.maxUses} used
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-semibold tracking-wide text-ink-primary">
                    {invite ? invite.code : "No active code"}
                  </code>
                  <div className="flex items-center gap-1.5">
                    {invite && (
                      <button
                        type="button"
                        onClick={() => handleCopy(invite.code)}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                      >
                        {copiedCode === invite.code ? (
                          <Check className="h-3 w-3 text-forest" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedCode === invite.code ? "Copied" : "Copy"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleNewCode(role, invite?.code)}
                      className="inline-flex items-center gap-1 rounded-lg bg-forest px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      New Code
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* Allow New Sign-ups Toggle */}
            <div className="flex items-center justify-between rounded-xl border border-hairline bg-surface-subtle/60 p-3.5">
              <div>
                <div className="text-xs font-semibold text-ink-primary">
                  Allow New Sign-ups
                </div>
                <div className="text-[11px] text-ink-secondary">
                  {allowNewSignups
                    ? "Active join codes can onboard new accounts."
                    : "All new invite-code sign-ups are paused."}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={allowNewSignups}
                onClick={() => toggleAllowNewSignups(activeHostel.id)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer ${
                  allowNewSignups
                    ? "border-forest bg-forest"
                    : "border-hairline bg-hairline"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                    allowNewSignups ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM FULL-WIDTH CARD: ALL STUDENTS MODERATION TABLE */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3.5">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              ALL STUDENTS
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Search hostel students, mute spam reviewers, or remove accounts.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-secondary" />
            <input
              type="text"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Search name, roll no, email..."
              className="w-full rounded-xl border border-hairline bg-canvas py-1.5 pr-3 pl-8 text-xs text-ink-primary outline-none focus:border-forest"
            />
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <EmptyState message="No students match your search." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Roll No.</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredStudents.map((stu) => (
                  <tr key={stu.id}>
                    <td className="py-3 pr-4 font-semibold text-ink-primary">
                      {stu.fullName}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-ink-secondary">
                      {stu.rollNumber ?? "—"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-ink-secondary">
                      {stu.email}
                    </td>
                    <td className="py-3 pr-4">
                      {stu.reviewsMuted ? (
                        <span className="rounded-full bg-terracotta/15 px-2.5 py-0.5 text-[10px] font-medium text-terracotta">
                          Reviews Muted
                        </span>
                      ) : stu.status === "active" ? (
                        <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-[10px] font-medium text-forest dark:text-[#4ADE80]">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-crimson/15 px-2.5 py-0.5 text-[10px] font-medium text-crimson">
                          Suspended
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleStudentReviewsMuted(stu.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                        >
                          {stu.reviewsMuted ? (
                            <>
                              <Volume2 className="h-3 w-3 text-forest" />
                              Unmute
                            </>
                          ) : (
                            <>
                              <VolumeX className="h-3 w-3 text-terracotta" />
                              Mute
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeUserAccount(stu.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-crimson transition hover:border-crimson cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
