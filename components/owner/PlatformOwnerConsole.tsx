"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  Copy,
  Eye,
  Plus,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import { EmptyState } from "@/components/ui/Badges";
import { useMessStore } from "@/lib/store";

export function PlatformOwnerConsole() {
  const { state, createHostel, inspectHostel, toggleUserStatus } =
    useMessStore();

  const [hostelName, setHostelName] = useState("");
  const [capacity, setCapacity] = useState<number>(120);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastSetupCode, setLastSetupCode] = useState<{
    hostelName: string;
    code: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const superAdmins = state.users.filter(
    (u) => u.role === "hostel_super_admin",
  );

  const handleCreateHostel = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const createdName = hostelName.trim();
    const res = createHostel({ name: createdName, capacity });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setLastSetupCode({ hostelName: createdName, code: res.setupCode });
    setHostelName("");
    setCapacity(120);
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 1800);
  };

  return (
    <div className="space-y-6">
      {/* Platform Overview Banner */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
              <ShieldCheck className="h-3 w-3 text-forest" />
              Platform Owner Console
            </span>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-ink-primary sm:text-xl">
              Multi-Hostel Operations &amp; Super Admin Governance
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Create new hostels with single-use Hostel Super Admin setup codes,
              audit Super Admins, and inspect any hostel&apos;s Student or Admin
              view in one click.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-xl border border-hairline bg-surface-subtle px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-semibold tabular-nums text-ink-primary">
                {state.hostels.length}
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-ink-secondary">
                Hostels
              </div>
            </div>
            <div className="rounded-xl border border-hairline bg-surface-subtle px-4 py-2.5 text-center">
              <div className="font-mono text-lg font-semibold tabular-nums text-ink-primary">
                {superAdmins.length}
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-ink-secondary">
                Super Admins
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Create New Hostel + Single-Use Setup Code */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 border-b border-hairline pb-3.5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-ink-primary">
            <Building2 className="h-4 w-4 text-forest" />
            Create New Hostel
          </h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Automatically provisions an isolated hostel workspace and generates a
            single-use{" "}
            <code className="font-mono text-ink-primary">
              hostel_super_admin
            </code>{" "}
            setup code.
          </p>
        </div>

        <form
          onSubmit={handleCreateHostel}
          className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
        >
          {formError && (
            <div className="sm:col-span-12 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2 text-xs font-medium text-[#DC2626] dark:text-[#EF4444]">
              {formError}
            </div>
          )}

          <label className="block text-xs sm:col-span-6">
            <span className="mb-1 block font-medium text-ink-secondary">
              Hostel Name
            </span>
            <input
              type="text"
              required
              value={hostelName}
              onChange={(e) => setHostelName(e.target.value)}
              placeholder="e.g., Hostel C — East Wing"
              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
            />
          </label>

          <label className="block text-xs sm:col-span-3">
            <span className="mb-1 block font-medium text-ink-secondary">
              Student Capacity
            </span>
            <input
              type="number"
              min={10}
              max={2000}
              required
              value={capacity}
              onChange={(e) =>
                setCapacity(Number.parseInt(e.target.value, 10) || 100)
              }
              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 font-mono text-sm tabular-nums text-ink-primary outline-none focus:border-forest"
            />
          </label>

          <button
            type="submit"
            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Hostel &amp; Code
          </button>
        </form>

        {lastSetupCode && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 p-3.5 text-xs text-ink-primary">
            <div>
              <strong>{lastSetupCode.hostelName}</strong> created! Single-use
              setup code:{" "}
              <code className="ml-1 rounded border border-hairline bg-surface px-2 py-0.5 font-mono font-semibold text-ink-primary">
                {lastSetupCode.code}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(lastSetupCode.code)}
              className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1 font-medium text-ink-primary hover:border-forest cursor-pointer"
            >
              {copiedCode === lastSetupCode.code ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Code
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* 2. All Hostels Overview */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 border-b border-hairline pb-3.5">
          <h3 className="text-base font-semibold text-ink-primary">
            All Hostels Overview
          </h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Inspect any hostel&apos;s live Student or Admin view while keeping
            the return bar visible.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.hostels.map((hostel) => {
            const hostelUsers = state.users.filter(
              (u) => u.hostelId === hostel.id,
            );
            const studentsCount = hostelUsers.filter(
              (u) => u.role === "student",
            ).length;
            const messAdminsCount = hostelUsers.filter(
              (u) => u.role === "mess_admin",
            ).length;
            const superAdmin = hostelUsers.find(
              (u) => u.role === "hostel_super_admin",
            );
            const setupCodes = state.inviteCodes.filter(
              (c) =>
                c.hostelId === hostel.id &&
                c.targetRole === "hostel_super_admin",
            );

            return (
              <div
                key={hostel.id}
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-hairline bg-surface-subtle/60 p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-ink-primary">
                        {hostel.name}
                      </h4>
                      <p className="font-mono text-[11px] tabular-nums text-ink-secondary">
                        Capacity: {hostel.capacity} · Created {hostel.createdAt}
                      </p>
                    </div>
                    <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                      {hostel.id}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 font-mono text-[11px] tabular-nums">
                    <span className="rounded-lg border border-hairline bg-surface px-2.5 py-1 text-ink-secondary">
                      Students:{" "}
                      <strong className="text-ink-primary">
                        {studentsCount}
                      </strong>
                    </span>
                    <span className="rounded-lg border border-hairline bg-surface px-2.5 py-1 text-ink-secondary">
                      Mess Admins:{" "}
                      <strong className="text-ink-primary">
                        {messAdminsCount}
                      </strong>
                    </span>
                    <span className="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-sans text-ink-secondary">
                      Super Admin:{" "}
                      <strong className="text-ink-primary">
                        {superAdmin?.fullName ?? "Pending Setup"}
                      </strong>
                    </span>
                  </div>

                  {setupCodes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-secondary">
                      <span>Setup Code:</span>
                      {setupCodes.map((sc) => (
                        <button
                          key={sc.code}
                          type="button"
                          onClick={() => handleCopy(sc.code)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2 py-0.5 font-mono font-medium tabular-nums text-ink-primary hover:border-forest cursor-pointer"
                        >
                          {sc.code} ({sc.usedCount}/{sc.maxUses})
                          {copiedCode === sc.code ? (
                            <Check className="h-3 w-3 text-[#16A34A]" />
                          ) : (
                            <Copy className="h-3 w-3 text-ink-secondary" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-hairline pt-3">
                  <button
                    type="button"
                    onClick={() => inspectHostel(hostel.id, "student")}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect Student View
                  </button>
                  <button
                    type="button"
                    onClick={() => inspectHostel(hostel.id, "admin")}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Inspect Admin View
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Hostel Super Admins Roster */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="mb-4 border-b border-hairline pb-3.5">
          <h3 className="text-base font-semibold text-ink-primary">
            Hostel Super Admins Roster
          </h3>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Every Hostel Super Admin across the platform with 1-click Revoke /
            Suspend control.
          </p>
        </div>

        {superAdmins.length === 0 ? (
          <EmptyState message="No Hostel Super Admins registered yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 pr-4">Full Name</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Hostel</th>
                  <th className="py-2.5 pr-4">Setup Code</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {superAdmins.map((sa) => {
                  const hostel = state.hostels.find(
                    (h) => h.id === sa.hostelId,
                  );
                  const isSuspended = sa.status === "suspended";
                  return (
                    <tr
                      key={sa.id}
                      className={isSuspended ? "bg-[#DC2626]/5" : ""}
                    >
                      <td className="py-3 pr-4 font-semibold text-ink-primary">
                        {sa.fullName}
                      </td>
                      <td className="py-3 pr-4 text-ink-secondary">
                        {sa.email}
                      </td>
                      <td className="py-3 pr-4 font-medium text-ink-primary">
                        {hostel?.name ?? sa.hostelId}
                      </td>
                      <td className="py-3 pr-4">
                        <code className="rounded border border-hairline bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-ink-primary">
                          {sa.joinedViaCode}
                        </code>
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
                          onClick={() => toggleUserStatus(sa.id)}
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
    </div>
  );
}
