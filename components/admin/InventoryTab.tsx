"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/ui/Badges";
import { useMessStore } from "@/lib/store";

export function InventoryTab() {
  const {
    hostelData,
    addInventoryItem,
    removeInventoryItem,
    moveToBuyList,
    addBuyListItem,
    removeBuyListItem,
    moveToInventory,
  } = useMessStore();

  const [stockInput, setStockInput] = useState("");
  const [buyInput, setBuyInput] = useState("");

  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockInput.trim()) return;
    addInventoryItem(stockInput);
    setStockInput("");
  };

  const handleAddBuy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyInput.trim()) return;
    addBuyListItem(buyInput);
    setBuyInput("");
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
      <div className="mb-5 border-b border-slate-200 pb-3.5">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          Inventory &amp; Procurement Manager
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Strict source of truth. Any student request or menu swap requiring
          ingredients outside these two lists is automatically excluded.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* In-Stock Column */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              In-Stock Inventory
            </h3>
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              {hostelData.inventory.length} items
            </span>
          </div>

          <form onSubmit={handleAddStock} className="mb-3 flex gap-2">
            <input
              type="text"
              required
              value={stockInput}
              onChange={(e) => setStockInput(e.target.value)}
              placeholder="Add in-stock ingredient..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {hostelData.inventory.length === 0 ? (
              <EmptyState message="No items in stock." />
            ) : (
              hostelData.inventory.map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <span className="font-semibold text-slate-800">{item}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveToBuyList(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowRight className="h-3 w-3" />
                      Buy List
                    </button>
                    <button
                      type="button"
                      onClick={() => removeInventoryItem(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Procurable / Can Buy Column */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Procurable / Can Buy List
            </h3>
            <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
              {hostelData.buyList.length} items
            </span>
          </div>

          <form onSubmit={handleAddBuy} className="mb-3 flex gap-2">
            <input
              type="text"
              required
              value={buyInput}
              onChange={(e) => setBuyInput(e.target.value)}
              placeholder="Add vendor-procurable item..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {hostelData.buyList.length === 0 ? (
              <EmptyState message="No procurable items listed." />
            ) : (
              hostelData.buyList.map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <span className="font-semibold text-slate-800">{item}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveToInventory(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      In-Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBuyListItem(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
