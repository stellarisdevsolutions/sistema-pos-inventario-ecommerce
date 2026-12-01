"use server";

import { adminActionError } from "@/lib/admin-action-error";
import { productName } from "@/lib/product-name";
import {
  supplierReceiptsQuery,
  type SupplierReceipts,
} from "@/db/operations/purchase-report";
import { purchaseReceivedAt, purchaseReceiptTime } from "@/db/operations/reporting";
import { summarizePurchaseReturnAmounts } from "@/lib/purchase-return-math";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import {
  BUSINESS_TIME_ZONE,
  addBusinessDays,
  businessDate,
  businessDayStart,
  formatBusinessDate,
  formatBusinessTime,
} from "@/lib/business-date";
import { requireRole } from "@/lib/auth/session";

export interface PurchaseReportDailyItem {
  date: string;
  dayLabel: string;
  formattedDate: string;
  purchasesCount: number;
  grossPurchases: number;
  creditedReturns: number;
  netInvestment: number;
  unitsReceived: number;
  unitsReturned: number;
}

export interface PurchaseReportSupplierItem {
  supplierId: number;
  supplierName: string;
  receiptsCount: number;
  unitsReceived: number;
  grossAmount: number;
  returnsCount: number;
  unitsReturned: number;
  returnedMerchandiseAmount: number;
  creditedAmount: number;
  penaltyAmount: number;
  netAmount: number;
  sharePercent: number;
}

export interface PurchaseReportProductItem {
  productId: number;
  productName: string;
  sku: string | null;
  categoryName: string;
  unitsReceived: number;
  unitsReturned: number;
  netUnits: number;
  grossAmount: number;
  returnedAmount: number;
  netAmount: number;
  averageUnitCost: number;
}

export interface PurchaseReportReturnLine {
  id: number;
  productName: string;
  quantity: number;
  originalUnitCost: number;
  lineAmount: number;
}

export interface PurchaseReportReturnItem {
  id: number;
  date: string;
  time: string;
  purchaseNumber: string;
  supplierId: number;
  supplierName: string;
  userName: string;
  reason: string;
  creditNoteReference: string | null;
  unitsReturned: number;
  expectedAmount: number;
  creditedAmount: number;
  penaltyAmount: number;
  items: PurchaseReportReturnLine[];
}

export interface PurchaseReportOrderItem {
  id: number;
  purchaseNumber: string;
  invoiceNumber: string | null;
  receivedDate: string;
  receivedTime: string;
  supplierId: number;
  supplierName: string;
  userName: string;
  paymentMethod: "cash" | "card" | "transfer" | "qr" | "other";
  units: number;
  totalAmount: number;
  notes: string | null;
}

export interface PurchaseReportData {
  startDate: string;
  endDate: string;
  periodLabel: string;
  summary: {
    grossPurchasesAmount: number;
    returnedMerchandiseAmount: number;
    creditedAmount: number;
    supplierPenalties: number;
    netMerchandiseInvestment: number;
    netInvestment: number;
    purchasesCount: number;
    returnsCount: number;
    unitsReceived: number;
    unitsReturned: number;
    netUnits: number;
    suppliersCount: number;
    averagePurchase: number;
  };
  payments: {
    cashAmount: number;
    cashCount: number;
    qrAmount: number;
    qrCount: number;
    transferAmount: number;
    transferCount: number;
    cardAmount: number;
    cardCount: number;
    otherAmount: number;
    otherCount: number;
  };
  dailyTrend: PurchaseReportDailyItem[];
  suppliers: PurchaseReportSupplierItem[];
  products: PurchaseReportProductItem[];
  returns: PurchaseReportReturnItem[];
  purchases: PurchaseReportOrderItem[];
}

function buildDailyMap(startOfDay: Date, endOfDay: Date): Map<string, PurchaseReportDailyItem> {
  const dailyMap = new Map<string, PurchaseReportDailyItem>();
  for (let curr = startOfDay; curr < endOfDay; curr = addBusinessDays(curr, 1)) {
    const dayKey = businessDate(curr);
    const dayLabel = curr.toLocaleDateString("es-BO", {
      weekday: "short",
      timeZone: BUSINESS_TIME_ZONE,
    });
    const formattedDate = curr.toLocaleDateString("es-BO", {
      day: "2-digit",
      month: "short",
      timeZone: BUSINESS_TIME_ZONE,
    });

    dailyMap.set(dayKey, {
      date: dayKey,
      dayLabel: dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1),
      formattedDate,
      purchasesCount: 0,
      grossPurchases: 0,
      creditedReturns: 0,
      netInvestment: 0,
      unitsReceived: 0,
      unitsReturned: 0,
    });
  }
  return dailyMap;
}

function emptySupplierRow(supplierId: number, supplierName: string): PurchaseReportSupplierItem {
  return {
    supplierId,
    supplierName,
    receiptsCount: 0,
    unitsReceived: 0,
    grossAmount: 0,
    returnsCount: 0,
    unitsReturned: 0,
    returnedMerchandiseAmount: 0,
    creditedAmount: 0,
    penaltyAmount: 0,
    netAmount: 0,
    sharePercent: 0,
  };
}

/**
 * Reporte consolidado de compras recibidas y devoluciones a proveedores para un rango de fechas.
 */
export async function getPurchaseReportAction(
  startDateStr: string,
  endDateStr: string
): Promise<{ success: boolean; data?: PurchaseReportData; error?: string }> {
  try {
    await requireRole(["admin", "manager"]);

    const startOfDay = businessDayStart(startDateStr);
    const endOfDay = addBusinessDays(businessDayStart(endDateStr), 1);

    if (startOfDay >= endOfDay || endOfDay > addBusinessDays(startOfDay, 1826)) {
      return { success: false, error: "Selecciona un rango de entre 1 día y 5 años." };
    }

    const [receiptsResult, matchingPurchaseRefs, periodReturns] = await Promise.all([
      db.execute<SupplierReceipts>(supplierReceiptsQuery(startOfDay, endOfDay)),
      db
        .select({
          id: schema.purchases.id,
          receivedAt: purchaseReceivedAt,
        })
        .from(schema.purchases)
        .where(
          and(
            eq(schema.purchases.status, "received"),
            sql`${purchaseReceiptTime} >= ${startOfDay.toISOString()}::timestamp`,
            sql`${purchaseReceiptTime} < ${endOfDay.toISOString()}::timestamp`
          )
        ),
      db.query.purchaseReturns.findMany({
        where: and(
          gte(schema.purchaseReturns.createdAt, startOfDay),
          lt(schema.purchaseReturns.createdAt, endOfDay)
        ),
        with: {
          user: { columns: { name: true } },
          purchase: {
            columns: { purchaseNumber: true, supplierId: true },
            with: { supplier: { columns: { id: true, name: true } } },
          },
          items: {
            with: {
              purchaseItem: {
                with: {
                  product: {
                    with: {
                      category: { columns: { name: true } },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: [desc(schema.purchaseReturns.createdAt), desc(schema.purchaseReturns.id)],
      }),
    ]);

    const receivedAtByPurchaseId = new Map<number, Date>(
      matchingPurchaseRefs.map((ref) => [ref.id, new Date(ref.receivedAt)])
    );

    const receivedPurchases =
      matchingPurchaseRefs.length > 0
        ? await db.query.purchases.findMany({
            where: inArray(
              schema.purchases.id,
              matchingPurchaseRefs.map((ref) => ref.id)
            ),
            with: {
              supplier: { columns: { id: true, name: true } },
              user: { columns: { name: true } },
              items: {
                with: {
                  product: {
                    with: {
                      category: { columns: { name: true } },
                    },
                  },
                },
              },
            },
          })
        : [];

    receivedPurchases.sort((a, b) => {
      const timeDiff =
        (receivedAtByPurchaseId.get(b.id)?.getTime() ?? b.createdAt.getTime()) -
        (receivedAtByPurchaseId.get(a.id)?.getTime() ?? a.createdAt.getTime());
      return timeDiff !== 0 ? timeDiff : b.id - a.id;
    });

    const dailyMap = buildDailyMap(startOfDay, endOfDay);
    const supplierMap = new Map<number, PurchaseReportSupplierItem>();
    const productMap = new Map<number, PurchaseReportProductItem>();

    for (const row of receiptsResult.rows) {
      const amount = Number(row.amount) || 0;
      supplierMap.set(row.supplierId, {
        ...emptySupplierRow(row.supplierId, row.supplier),
        receiptsCount: row.receipts,
        unitsReceived: Number(row.units) || 0,
        grossAmount: amount,
        netAmount: amount,
      });
    }

    let grossPurchasesAmount = 0;
    let unitsReceived = 0;
    let cashAmount = 0;
    let cashCount = 0;
    let qrAmount = 0;
    let qrCount = 0;
    let transferAmount = 0;
    let transferCount = 0;
    let cardAmount = 0;
    let cardCount = 0;
    let otherAmount = 0;
    let otherCount = 0;

    const purchasesList: PurchaseReportOrderItem[] = [];

    for (const p of receivedPurchases) {
      const receivedAt = receivedAtByPurchaseId.get(p.id) ?? p.createdAt;
      const totalAmount = Number(p.totalAmount) || 0;
      const orderUnits = p.items.reduce((sum, it) => sum + (it.quantity || 0), 0);

      grossPurchasesAmount += totalAmount;
      unitsReceived += orderUnits;

      const method = p.paymentMethod ?? "other";
      if (method === "cash") {
        cashAmount += totalAmount;
        cashCount += 1;
      } else if (method === "qr") {
        qrAmount += totalAmount;
        qrCount += 1;
      } else if (method === "transfer") {
        transferAmount += totalAmount;
        transferCount += 1;
      } else if (method === "card") {
        cardAmount += totalAmount;
        cardCount += 1;
      } else {
        otherAmount += totalAmount;
        otherCount += 1;
      }

      const dayRecord = dailyMap.get(businessDate(receivedAt));
      if (dayRecord) {
        dayRecord.purchasesCount += 1;
        dayRecord.grossPurchases += totalAmount;
        dayRecord.netInvestment += totalAmount;
        dayRecord.unitsReceived += orderUnits;
      }

      for (const item of p.items) {
        const lineSubtotal =
          Number(item.subtotal) || item.quantity * (Number(item.unitCost) || 0);
        const existingProduct = productMap.get(item.productId) ?? {
          productId: item.productId,
          productName: item.product ? productName(item.product) : "Producto",
          sku: item.product?.sku ?? null,
          categoryName: item.product?.category?.name ?? "General",
          unitsReceived: 0,
          unitsReturned: 0,
          netUnits: 0,
          grossAmount: 0,
          returnedAmount: 0,
          netAmount: 0,
          averageUnitCost: 0,
        };

        existingProduct.unitsReceived += item.quantity;
        existingProduct.grossAmount += lineSubtotal;
        productMap.set(item.productId, existingProduct);
      }

      purchasesList.push({
        id: p.id,
        purchaseNumber: p.purchaseNumber,
        invoiceNumber: p.invoiceNumber ?? null,
        receivedDate: formatBusinessDate(receivedAt),
        receivedTime: formatBusinessTime(receivedAt),
        supplierId: p.supplierId,
        supplierName: p.supplier?.name ?? "Proveedor",
        userName: p.user?.name ?? "Operador",
        paymentMethod: method,
        units: orderUnits,
        totalAmount,
        notes: p.notes ?? null,
      });
    }

    let returnedMerchandiseAmount = 0;
    let creditedAmount = 0;
    let supplierPenalties = 0;
    let unitsReturned = 0;

    const returnsList: PurchaseReportReturnItem[] = [];

    for (const r of periodReturns) {
      const amounts = summarizePurchaseReturnAmounts(r.items, r.creditedAmount);
      const returnUnits = r.items.reduce((sum, item) => sum + item.quantity, 0);

      returnedMerchandiseAmount += amounts.expectedAmount;
      creditedAmount += amounts.creditedAmount;
      supplierPenalties += amounts.penaltyAmount;
      unitsReturned += returnUnits;

      const supId = r.purchase.supplier?.id ?? r.purchase.supplierId;
      const supName = r.purchase.supplier?.name ?? "Proveedor";
      const supplierRow = supplierMap.get(supId) ?? emptySupplierRow(supId, supName);
      supplierRow.returnsCount += 1;
      supplierRow.unitsReturned += returnUnits;
      supplierRow.returnedMerchandiseAmount += amounts.expectedAmount;
      supplierRow.creditedAmount += amounts.creditedAmount;
      supplierRow.penaltyAmount += amounts.penaltyAmount;
      supplierRow.netAmount = Number(
        (supplierRow.grossAmount - supplierRow.creditedAmount).toFixed(2)
      );
      supplierMap.set(supId, supplierRow);

      const dayRecord = dailyMap.get(businessDate(r.createdAt));
      if (dayRecord) {
        dayRecord.creditedReturns += amounts.creditedAmount;
        dayRecord.netInvestment -= amounts.creditedAmount;
        dayRecord.unitsReturned += returnUnits;
      }

      const formattedReturnItems: PurchaseReportReturnLine[] = r.items.map((item) => {
        const unitCost = Number(item.originalUnitCost) || 0;
        const lineAmount = Number((item.quantity * unitCost).toFixed(2));
        const prod = item.purchaseItem.product;
        const prodId = prod.id;
        const prodRow = productMap.get(prodId) ?? {
          productId: prodId,
          productName: productName(prod),
          sku: prod.sku ?? null,
          categoryName: prod.category?.name ?? "General",
          unitsReceived: 0,
          unitsReturned: 0,
          netUnits: 0,
          grossAmount: 0,
          returnedAmount: 0,
          netAmount: 0,
          averageUnitCost: 0,
        };
        prodRow.unitsReturned += item.quantity;
        prodRow.returnedAmount += lineAmount;
        productMap.set(prodId, prodRow);

        return {
          id: item.id,
          productName: prodRow.productName,
          quantity: item.quantity,
          originalUnitCost: unitCost,
          lineAmount,
        };
      });

      returnsList.push({
        id: r.id,
        date: formatBusinessDate(r.createdAt),
        time: formatBusinessTime(r.createdAt),
        purchaseNumber: r.purchase.purchaseNumber,
        supplierId: supId,
        supplierName: supName,
        userName: r.user?.name ?? "Operador",
        reason: r.reason,
        creditNoteReference: r.creditNoteReference ?? null,
        unitsReturned: returnUnits,
        expectedAmount: amounts.expectedAmount,
        creditedAmount: amounts.creditedAmount,
        penaltyAmount: amounts.penaltyAmount,
        items: formattedReturnItems,
      });
    }

    const suppliers = Array.from(supplierMap.values())
      .map((s) => ({
        ...s,
        grossAmount: Number(s.grossAmount.toFixed(2)),
        returnedMerchandiseAmount: Number(s.returnedMerchandiseAmount.toFixed(2)),
        creditedAmount: Number(s.creditedAmount.toFixed(2)),
        penaltyAmount: Number(s.penaltyAmount.toFixed(2)),
        netAmount: Number((s.grossAmount - s.creditedAmount).toFixed(2)),
        sharePercent:
          grossPurchasesAmount > 0 ? (s.grossAmount / grossPurchasesAmount) * 100 : 0,
      }))
      .sort(
        (a, b) =>
          b.grossAmount - a.grossAmount ||
          b.creditedAmount - a.creditedAmount ||
          a.supplierName.localeCompare(b.supplierName, "es-BO")
      );

    const products = Array.from(productMap.values())
      .map((p) => {
        const netUnits = p.unitsReceived - p.unitsReturned;
        const grossAmount = Number(p.grossAmount.toFixed(2));
        const returnedAmount = Number(p.returnedAmount.toFixed(2));
        return {
          ...p,
          netUnits,
          grossAmount,
          returnedAmount,
          netAmount: Number((grossAmount - returnedAmount).toFixed(2)),
          averageUnitCost: p.unitsReceived > 0 ? grossAmount / p.unitsReceived : 0,
        };
      })
      .sort((a, b) => b.netAmount - a.netAmount || b.grossAmount - a.grossAmount);

    const dailyTrend = Array.from(dailyMap.values()).map((d) => ({
      ...d,
      grossPurchases: Number(d.grossPurchases.toFixed(2)),
      creditedReturns: Number(d.creditedReturns.toFixed(2)),
      netInvestment: Number(d.netInvestment.toFixed(2)),
    }));

    const grossRounded = Number(grossPurchasesAmount.toFixed(2));
    const returnedRounded = Number(returnedMerchandiseAmount.toFixed(2));
    const creditedRounded = Number(creditedAmount.toFixed(2));
    const penaltiesRounded = Number(supplierPenalties.toFixed(2));
    const purchasesCount = receivedPurchases.length;

    return {
      success: true,
      data: {
        startDate: startDateStr,
        endDate: endDateStr,
        periodLabel: `${startDateStr} al ${endDateStr}`,
        summary: {
          grossPurchasesAmount: grossRounded,
          returnedMerchandiseAmount: returnedRounded,
          creditedAmount: creditedRounded,
          supplierPenalties: penaltiesRounded,
          netMerchandiseInvestment: Number((grossRounded - returnedRounded).toFixed(2)),
          netInvestment: Number((grossRounded - creditedRounded).toFixed(2)),
          purchasesCount,
          returnsCount: periodReturns.length,
          unitsReceived,
          unitsReturned,
          netUnits: unitsReceived - unitsReturned,
          suppliersCount: suppliers.length,
          averagePurchase: purchasesCount > 0 ? grossRounded / purchasesCount : 0,
        },
        payments: {
          cashAmount: Number(cashAmount.toFixed(2)),
          cashCount,
          qrAmount: Number(qrAmount.toFixed(2)),
          qrCount,
          transferAmount: Number(transferAmount.toFixed(2)),
          transferCount,
          cardAmount: Number(cardAmount.toFixed(2)),
          cardCount,
          otherAmount: Number(otherAmount.toFixed(2)),
          otherCount,
        },
        dailyTrend,
        suppliers,
        products,
        returns: returnsList,
        purchases: purchasesList,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: adminActionError(error, "Error al calcular el reporte de compras y devoluciones."),
    };
  }
}
