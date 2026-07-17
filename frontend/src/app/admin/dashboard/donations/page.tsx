"use client";

import React, { useEffect, useState } from "react";
import { Heart, Download } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { API_BASE_URL, formatCurrency } from "@/lib/api";

interface Donation {
  id: string;
  amount: number;
  donorName: string;
  donorEmail: string;
  donorPhone: string | null;
  isMonthly: boolean;
  createdAt: string;
  project: { title: string } | null;
  receipt: { receiptNumber: string } | null;
}

export default function AdminDonationsPanel() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [exporting, setExporting] = useState(false);

  const fetchDonations = async () => {
    setLoading(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/donations`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load donations.");
      }

      const data = await res.json();
      setDonations(data);
    } catch {
      setErrorMsg("Failed to retrieve donations from the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        fetchDonations();
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleExport = async () => {
    setExporting(true);
    setErrorMsg("");
    const token = sessionStorage.getItem("admin_token");

    try {
      const res = await fetch(`${API_BASE_URL}/admin/donations/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error();
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vbgs_donations_export_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setErrorMsg("Failed to export donations. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center">
        <p className="font-mono text-xs text-ink-soft uppercase tracking-wider animate-pulse">
          Loading donations...
        </p>
      </div>
    );
  }

  const totalAmount = donations.reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className="space-y-8 font-sans text-ink">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-bold tracking-widest text-gold-deep uppercase">
            Donations
          </p>
          <h1 className="text-3xl font-serif font-semibold text-navy mt-1.5 leading-tight">
            All Donations
          </h1>
          <p className="mt-2 text-xs text-ink-soft max-w-xl">
            Every successful one-time and monthly donation recorded in the
            system. Export to CSV for accounting or audit purposes.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest bg-white border border-line px-3 py-1.5 rounded-full">
            {donations.length} donations · {formatCurrency(totalAmount)}
          </span>
          <button
            onClick={handleExport}
            disabled={exporting || donations.length === 0}
            className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-navy hover:bg-navy-deep disabled:opacity-50 disabled:cursor-not-allowed transition-colors px-4 py-2.5 rounded-xl shadow-xs"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-100 bg-red-50 text-xs text-red-700 leading-relaxed font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Mobile Card List */}
      <div className="block lg:hidden space-y-4">
        {donations.map((d) => (
          <div
            key={d.id}
            className="bg-white border border-line rounded-xl p-4 shadow-diffused flex flex-col gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="h-7 w-7 rounded-lg bg-paper-dim text-navy flex items-center justify-center shrink-0">
                <Heart size={13} />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">{d.donorName}</p>
                <p className="text-xs text-ink-soft">{d.donorEmail}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-y-2.5 text-xs border-t border-line/40 pt-2.5">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Amount</span>
                <span className="font-mono font-semibold text-ink mt-0.5">{formatCurrency(d.amount)}</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Type</span>
                <div className="mt-0.5">
                  <StatusBadge tone={d.isMonthly ? "warning" : "neutral"}>
                    {d.isMonthly ? "Monthly" : "One-time"}
                  </StatusBadge>
                </div>
              </div>
              <div className="flex flex-col col-span-2">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Allocated Project</span>
                <span className="text-ink-soft mt-0.5">{d.project?.title ?? "General Pool"}</span>
              </div>
              <div className="flex flex-col col-span-2">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Date</span>
                <span className="text-ink-soft mt-0.5">{new Date(d.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        ))}
        {donations.length === 0 && (
          <div className="bg-white border border-line rounded-xl p-8 text-center text-ink-soft text-xs shadow-diffused">
            No donations found in the database.
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block bg-white border border-line rounded-2xl overflow-hidden shadow-diffused">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-paper-dim border-b border-line">
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Donor
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Amount
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Project
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Type
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Receipt
                </th>
                <th className="px-6 py-4 text-[10px] font-mono font-bold text-ink-soft uppercase tracking-widest">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {donations.map((d) => (
                <tr key={d.id} className="hover:bg-paper-dim/40 transition-colors">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-7 w-7 rounded-lg bg-paper-dim text-navy flex items-center justify-center shrink-0">
                        <Heart size={13} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-ink">{d.donorName}</p>
                        <p className="text-xs text-ink-soft">{d.donorEmail}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-sm font-mono font-semibold text-ink">
                    {formatCurrency(d.amount)}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-ink-soft">
                    {d.project?.title ?? "General Pool"}
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusBadge tone={d.isMonthly ? "warning" : "neutral"}>
                      {d.isMonthly ? "Monthly" : "One-time"}
                    </StatusBadge>
                  </td>
                  <td className="px-6 py-3.5 text-xs font-mono text-ink-soft">
                    {d.receipt?.receiptNumber ?? "—"}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-ink-soft">
                    {new Date(d.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}

              {donations.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-ink-soft text-xs">
                    No donations found in the database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
