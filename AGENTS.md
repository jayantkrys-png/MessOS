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

6. **Dual-Rating System (`Lifetime` = Menu Strategy, `Today` = Kitchen Execution)**
   - **Lifetime Rating** (`lifetimeAvg` & `lifetimeTotalCount`) folds Today's Live Meal Pulse ratings and feedback into each meal's seeded historical weighted average: `(historicalSum + todaySum) / (historicalCount + todayCount)`. Best/Worst dish rankings and Smart Menu Balancer flagging (`avg <= 2.8`) are driven **strictly** by Lifetime Rating.
   - **Today's Rating** (`todayRating` & `todayReviewCount`) is calculated **purely** from today's Live Meal Pulse reviews for the current meal (each review requires a 1–5 star `rating`, `"worth-going"` / `"skip-it"` verdict, optional quick tags, and comment).
   - **Single Rating Input on Current Meal**: Students rate the current meal exclusively inside the unified Live Meal Pulse form (no duplicate star pickers on the current meal card).
   - **Kitchen Execution Alerts**: Admin Mid-Meal Kitchen Pulse compares Today's Rating against Lifetime Rating—surfacing an **Execution Alert** when `lifetimeRating - todayRating >= 1.0`, and a **Great Batch** callout when `todayRating - lifetimeRating >= 0.7`, without forcing permanent menu swaps.

7. **Admin-Controlled RSVP Prep Cutoff**
   - Each meal slot (`Breakfast`, `Lunch`, `Snacks`, `Dinner`) has an Admin-configurable `startTime` (24h), `cutoffMinutesBefore` (default `120` mins), and `manualOverride` (`"auto"` | `"force_locked"` | `"force_open"`).
   - Today's meals lock automatically once `(startTime - cutoffMinutesBefore)` passes unless overridden by Admin; future days remain open for Opt-Out RSVP until their cutoff approaches.
   - When locked, Student View disables the Opt-Out toggle (`Locked: Eating` / `Locked: Skipping`) and Admin Headcount Forecast switches from **Live Estimate (RSVP Open)** to **Final Locked Headcount (Prep Ready)**.

8. **View-Only Student Announcements & Surplus Broadcast**
   - All announcements and post-meal **Surplus Food** broadcasts (`surplus` | `timing` | `menu` | `general`) are created, pinned, marked finished/reopened, and deleted exclusively in Admin View.
   - Student View is strictly read-only: displaying an urgent top banner for active Surplus alerts or active pinned announcements, plus a read-only Mess Announcements feed, with zero create, edit, lock, or delete controls.

9. **Landing Page Routing & Session Persistence**
   - `/` renders the Landing Page whenever `session === null` (no global Student/Admin switcher for regular users).
   - Logging in, signing up, or entering Guest mode routes directly to that user's exact role and hostel dashboard and persists until **Log Out**.

10. **Multi-Hostel Isolation (`hostelId`)**
    - Every operational dataset (`menu`, `skips`, `feedback`, `liveReviews`, `suggestions`, `inventory`, `buyList`, `announcements`, `mealScheduleConfig`) is strictly isolated per `hostelId`, using each hostel's own `capacity` for headcount calculations.

11. **Invite-Code Auth, Mandatory Full Name & 1-Review-Per-Meal**
    - Sign-ups strictly require non-empty `fullName`, unique case-insensitive `email` (`1 email = 1 account`), `password`, and a valid active `inviteCode` with `usedCount < maxUses`.
    - `suspended` accounts are blocked from logging in (`"Access revoked by hostel admin"`).
    - Verified students are limited to **1 Live Review per meal** (re-submitting updates their existing review in-place rather than duplicating).

12. **5-Role Hierarchy & Admin Roster Auditing**
    - Roles: `"platform_owner"` | `"hostel_super_admin"` | `"mess_admin"` | `"student"` | `"guest"`.
    - `guest` is strictly view-only (RSVP, Live Reviews, Suggestions, and Upvotes disabled) and enters via text-based hostel name lookup matching `active` hostels only (never revealing `suspended` hostels or exposing a full dropdown).
    - `mess_admin` operates their hostel's mess dashboard without access to invite codes or user rosters.
    - `hostel_super_admin` has full hostel admin controls plus **Team & Invite Codes** featuring the top-priority **Authorized Mess Admins Roster** (Full Name, Email, Invite Code Used, Joined Date/Time, Status, Suspend/Reactivate), Invite Code Manager, and searchable Students list + spam review moderation.
    - `platform_owner` manages all hostels via the **Platform Owner Console** (create hostel + auto-generate single-use Super Admin setup code, Super Admins Roster with Revoke/Suspend, and 1-click **Inspect Hostel**).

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
