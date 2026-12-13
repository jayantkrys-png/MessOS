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
    <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
      <div className="mb-5 border-b border-hairline pb-3.5">
        <h2 className="text-base font-semibold text-ink-primary">
          Inventory &amp; Procurement Manager
        </h2>
        <p className="mt-0.5 text-xs text-ink-secondary">
          Strict source of truth. Any student request or menu swap requiring
          ingredients outside these two lists is automatically excluded.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* In-Stock Column */}
        <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink-primary">
              In-Stock Inventory
            </h3>
            <span className="inline-flex items-center rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80]">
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
              className="min-w-0 flex-1 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-forest px-3 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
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
                  className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2 text-sm"
                >
                  <span className="font-medium text-ink-primary">{item}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveToBuyList(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface-subtle px-2 py-1 text-[11px] font-medium text-ink-primary transition hover:border-forest cursor-pointer"
                    >
                      <ArrowRight className="h-3 w-3" />
                      Buy List
                    </button>
                    <button
                      type="button"
                      onClick={() => removeInventoryItem(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 px-2 py-1 text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444] transition hover:bg-[#DC2626]/15 cursor-pointer"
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
        <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink-primary">
              Procurable / Can Buy List
            </h3>
            <span className="inline-flex items-center rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#B45309] dark:text-[#FBBF24]">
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
              className="min-w-0 flex-1 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 outline-none focus:border-forest"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-forest px-3 py-1.5 text-xs font-medium text-white transition hover:bg-forest-hover cursor-pointer"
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
                  className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2 text-sm"
                >
                  <span className="font-medium text-ink-primary">{item}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveToInventory(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#16A34A]/30 bg-[#16A34A]/10 px-2 py-1 text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80] transition hover:bg-[#16A34A]/15 cursor-pointer"
                    >
                      <ArrowLeft className="h-3 w-3" />
                      In-Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBuyListItem(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 px-2 py-1 text-[11px] font-medium text-[#DC2626] dark:text-[#EF4444] transition hover:bg-[#DC2626]/15 cursor-pointer"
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
