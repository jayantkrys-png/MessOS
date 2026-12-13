# MessOS — Product & Engineering Rules

This document locks in the non-negotiable product rules and architecture conventions for **MessOS**. All future changes—whether UI, state, API, or database migrations—must preserve these invariants.

## Core Product Rules

1. **Opt-Out RSVP**
   - Students default to **"eating"** for every meal across the week.
   - Students only tap to mark **"skipping"** (and can tap again to revert to eating).
   - Meal headcount is always computed as `HOSTEL_BASE_STRENGTH - skippingCount` (floored at `0`).

2. **Macro Transparency**
   - Calories and macronutrients (`kcal`, `protein`, `carbs`, `fat`) must be presented as **realistic per-serving ranges/estimates** (never false-precision claims).
   - Numeric baseline macro values in `/data/seed.ts` remain available for threshold checks (e.g., low-protein flagging), while UI displays clearly indicate estimated per-serving values/ranges.

3. **Inventory-Gated Demand**
   - Every student dish suggestion must include **key ingredients**.
   - Feasibility is evaluated strictly against the Admin's combined **In-Stock** + **Can-Buy** lists (case-insensitive normalized comparison).
   - Any suggestion requiring an ingredient outside `In-Stock ∪ Can-Buy` is automatically placed in **"Excluded / Not Procurable"** and **must be ignored** by the Smart Menu Balancer.

4. **Cost-Neutral Swaps**
   - Smart Menu Balancer recommendations for a flagged meal (`avg rating <= 2.8` or `protein < 16g`) **must match or stay below** the flagged dish's cost tier (`Low` ≤ `Medium` ≤ `High`).
   - Swaps must also satisfy **Inventory-Gated Demand** (all ingredients present in `In-Stock` or `Can-Buy`).

5. **Data Separation**
   - All 28 weekly meals (7 days × 4 meals), initial inventory lists (`INITIAL_INVENTORY`, `INITIAL_BUY_LIST`), `SWAP_CATALOG`, initial suggestions, and initial feedback must live strictly in **`/data/seed.ts`** so real hostel menus and vendor lists can be swapped in easily without modifying components or business logic.

## Project Structure

- `/prototype/messos_functional_mvp.html` — Original single-file wireframe/prototype kept for reference.
- `/data/seed.ts` — Single source of truth for seed menus, macros, inventory, and swaps.
- `/lib/types.ts` — Shared TypeScript domain models.
- `/lib/logic.ts` — Pure business logic (inventory evaluation, headcount, rating stats, balancer engine).
- `/lib/store.tsx` — Client-side state management & `localStorage` persistence.
- `/components/student/*` — Mobile-first Student View components.
- `/components/admin/*` — Operational Admin Dashboard components.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
