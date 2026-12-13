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
      <section className="rounded-2xl border border-slate-900/15 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
              <ShieldCheck className="h-3 w-3" />
              Platform Owner Console
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-slate-900 sm:text-xl">
              Multi-Hostel Operations &amp; Super Admin Governance
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Create new hostels with single-use Hostel Super Admin setup codes,
              audit Super Admins, and inspect any hostel&apos;s Student or Admin
              view in one click.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
              <div className="text-lg font-bold text-slate-900">
                {state.hostels.length}
              </div>
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Hostels
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
              <div className="text-lg font-bold text-slate-900">
                {superAdmins.length}
              </div>
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Super Admins
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Create New Hostel + Single-Use Setup Code */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 border-b border-slate-200 pb-3.5">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Building2 className="h-4 w-4 text-slate-700" />
            Create New Hostel
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Automatically provisions an isolated hostel workspace and generates a
            single-use <code>hostel_super_admin</code> setup code.
          </p>
        </div>

        <form
          onSubmit={handleCreateHostel}
          className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
        >
          {formError && (
            <div className="sm:col-span-12 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {formError}
            </div>
          )}

          <label className="block text-xs sm:col-span-6">
            <span className="mb-1 block font-semibold text-slate-700">
              Hostel Name
            </span>
            <input
              type="text"
              required
              value={hostelName}
              onChange={(e) => setHostelName(e.target.value)}
              placeholder="e.g., Hostel C — East Wing"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
            />
          </label>

          <label className="block text-xs sm:col-span-3">
            <span className="mb-1 block font-semibold text-slate-700">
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
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <button
            type="submit"
            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create Hostel &amp; Code
          </button>
        </form>

        {lastSetupCode && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950">
            <div>
              <strong>{lastSetupCode.hostelName}</strong> created! Single-use
              Hostel Super Admin setup code:{" "}
              <code className="ml-1 rounded border border-emerald-300 bg-white px-2 py-0.5 font-mono font-bold text-slate-900">
                {lastSetupCode.code}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(lastSetupCode.code)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
            >
              {copiedCode === lastSetupCode.code ? (
                <>
                  <Check className="h-3.5 w-3.5" />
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
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 border-b border-slate-200 pb-3.5">
          <h3 className="text-base font-bold text-slate-900">
            All Hostels Overview
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Inspect any hostel&apos;s live Student or Admin view without losing
            Platform Owner context.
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
                className="flex flex-col justify-between gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {hostel.name}
                      </h4>
                      <p className="text-xs text-slate-500">
                        Capacity: <strong>{hostel.capacity}</strong> • Created{" "}
                        {hostel.createdAt}
                      </p>
                    </div>
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {hostel.id}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                      Students: <strong>{studentsCount}</strong>
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                      Mess Admins: <strong>{messAdminsCount}</strong>
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                      Super Admin:{" "}
                      <strong>{superAdmin?.fullName ?? "Pending Setup"}</strong>
                    </span>
                  </div>

                  {setupCodes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                      <span>Setup Code:</span>
                      {setupCodes.map((sc) => (
                        <button
                          key={sc.code}
                          type="button"
                          onClick={() => handleCopy(sc.code)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 font-mono font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                        >
                          {sc.code} ({sc.usedCount}/{sc.maxUses})
                          {copiedCode === sc.code ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-slate-400" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                  <button
                    type="button"
                    onClick={() => inspectHostel(hostel.id, "student")}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect Student View
                  </button>
                  <button
                    type="button"
                    onClick={() => inspectHostel(hostel.id, "admin")}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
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
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="mb-4 border-b border-slate-200 pb-3.5">
          <h3 className="text-base font-bold text-slate-900">
            Hostel Super Admins Roster
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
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
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-4">Full Name</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Hostel</th>
                  <th className="py-2.5 pr-4">Setup Code</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {superAdmins.map((sa) => {
                  const hostel = state.hostels.find(
                    (h) => h.id === sa.hostelId,
                  );
                  const isSuspended = sa.status === "suspended";
                  return (
                    <tr
                      key={sa.id}
                      className={isSuspended ? "bg-rose-50/40" : ""}
                    >
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        {sa.fullName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{sa.email}</td>
                      <td className="py-3 pr-4 font-medium text-slate-800">
                        {hostel?.name ?? sa.hostelId}
                      </td>
                      <td className="py-3 pr-4">
                        <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-800">
                          {sa.joinedViaCode}
                        </code>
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
                          onClick={() => toggleUserStatus(sa.id)}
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
    </div>
  );
}
