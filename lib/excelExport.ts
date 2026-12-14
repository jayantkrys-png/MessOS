import type * as XLSXTypes from "xlsx";
import { getStockItemStatus } from "./logic";
import type { DailyHeadcountPoint, StockItem } from "./types";

function formatLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildExcelFileName(
  hostelName: string,
  now: Date = new Date(),
): string {
  const cleanHostel =
    hostelName
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "Hostel";
  return `MessOS_${cleanHostel}_Records_${formatLocalYmd(now)}.xlsx`;
}

function getCurrentWeekMonday(now: Date): Date {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const jsDay = monday.getDay(); // 0=Sun..6=Sat
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  monday.setDate(monday.getDate() + offsetToMonday);
  return monday;
}

function formatStockStatusLabel(item: StockItem): string {
  const status = getStockItemStatus(item);
  switch (status) {
    case "in-stock":
      return "In Stock";
    case "low-stock":
      return "Low Stock";
    case "critical":
      return "Critical";
    case "out-of-stock":
      return "Out of Stock";
  }
}

export function buildMessRecordsWorkbook(
  XLSX: typeof XLSXTypes,
  params: {
    points: DailyHeadcountPoint[];
    stockItems: StockItem[];
    now?: Date;
  },
): XLSXTypes.WorkBook {
  const now = params.now ?? new Date();
  const monday = getCurrentWeekMonday(now);

  // Sheet 1 — Daily Food Summary
  const dailyHeaders = [
    "Date",
    "Day",
    "Total Students",
    "Students Served",
    "Students Skipped",
    "Surplus Food Left (Servings)",
    "Surplus Saved / Claimed (Servings)",
    "Food Wasted (Servings)",
    "Daily Avg Rating",
  ];

  const dailyRows = params.points.map((pt, idx) => {
    const rowDate = new Date(monday);
    rowDate.setDate(monday.getDate() + idx);

    const surplusLeft = pt.surplusLeftServings ?? 45;
    const surplusSaved = pt.surplusSavedServings ?? 40;
    const wasted = pt.wastedServings ?? 5;
    const avgRating = Number((pt.avgRating ?? 4.1).toFixed(1));

    return [
      formatLocalYmd(rowDate),
      pt.day,
      pt.total,
      pt.eating,
      pt.skipped,
      surplusLeft,
      surplusSaved,
      wasted,
      avgRating,
    ];
  });

  const count = Math.max(1, params.points.length);
  const avgTotalStudents = Math.round(
    params.points.reduce((sum, p) => sum + p.total, 0) / count,
  );
  const sumServed = params.points.reduce((sum, p) => sum + p.eating, 0);
  const sumSkipped = params.points.reduce((sum, p) => sum + p.skipped, 0);
  const sumSurplusLeft = params.points.reduce(
    (sum, p) => sum + (p.surplusLeftServings ?? 45),
    0,
  );
  const sumSurplusSaved = params.points.reduce(
    (sum, p) => sum + (p.surplusSavedServings ?? 40),
    0,
  );
  const sumWasted = params.points.reduce(
    (sum, p) => sum + (p.wastedServings ?? 5),
    0,
  );
  const avgRatingAll = Number(
    (
      params.points.reduce((sum, p) => sum + (p.avgRating ?? 4.1), 0) / count
    ).toFixed(1),
  );

  const dailySheetData = [
    dailyHeaders,
    ...dailyRows,
    [],
    [
      "PERIOD TOTAL / AVG",
      "",
      avgTotalStudents,
      sumServed,
      sumSkipped,
      sumSurplusLeft,
      sumSurplusSaved,
      sumWasted,
      avgRatingAll,
    ],
  ];

  const wsDaily = XLSX.utils.aoa_to_sheet(dailySheetData);
  wsDaily["!cols"] = [
    { wch: 18 },
    { wch: 13 },
    { wch: 16 },
    { wch: 17 },
    { wch: 18 },
    { wch: 29 },
    { wch: 33 },
    { wch: 23 },
    { wch: 18 },
  ];

  // Sheet 2 — Stock Management
  const stockHeaders = [
    "Item Name",
    "Category",
    "Current Stock",
    "Max Capacity",
    "Unit",
    "Stock Level (%)",
    "Status",
    "Last Updated",
    "Updated By",
  ];

  let lowStockCount = 0;
  let outOfStockCount = 0;

  const stockRows = params.stockItems.map((item) => {
    const levelStatus = getStockItemStatus(item);
    if (levelStatus === "low-stock" || levelStatus === "critical") {
      lowStockCount += 1;
    } else if (levelStatus === "out-of-stock") {
      outOfStockCount += 1;
    }

    const pct = Math.max(
      0,
      Math.min(
        100,
        Math.round((item.quantity / Math.max(1, item.maxCapacity)) * 100),
      ),
    );

    return [
      item.name,
      item.category,
      item.quantity,
      item.maxCapacity,
      item.unit,
      `${pct}%`,
      formatStockStatusLabel(item),
      item.lastUpdated12h ?? "10:40 AM",
      item.updatedBy ?? "Mess Admin",
    ];
  });

  const stockSheetData = [
    stockHeaders,
    ...stockRows,
    [],
    ["SUMMARY", "", "", "", "", "", "", "", ""],
    ["Total Items Tracked", params.stockItems.length],
    ["Low Stock Count", lowStockCount],
    ["Out of Stock Count", outOfStockCount],
  ];

  const wsStock = XLSX.utils.aoa_to_sheet(stockSheetData);
  wsStock["!cols"] = [
    { wch: 22 },
    { wch: 16 },
    { wch: 15 },
    { wch: 15 },
    { wch: 10 },
    { wch: 16 },
    { wch: 15 },
    { wch: 15 },
    { wch: 20 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsDaily, "Daily Food Summary");
  XLSX.utils.book_append_sheet(wb, wsStock, "Stock Management");
  return wb;
}
