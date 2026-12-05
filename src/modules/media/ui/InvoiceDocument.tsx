/**
 * React-PDF invoice document for SyloTea COD orders.
 * Server-only — rendered via renderToBuffer in src/lib/invoice-pdf.ts.
 */

import React from "react";
import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { site } from "@/shared/config/site";
import {
  formatInvoiceMoney,
  pdfSafeText,
  type InvoiceOrderData,
} from "@/modules/media/invoice-types";

const BRAND_GREEN = "#8AB44E";
const BRAND_DARK = "#1A2E08";
const GRAY_LIGHT = "#F2F7EE";
const GRAY_MID = "#8C8C8C";
const GRAY_RULE = "#D9E0D1";
const WHITE = "#FFFFFF";

const styles = StyleSheet.create({
  page: {
    fontFamily: "NotoSans",
    fontSize: 9,
    color: BRAND_DARK,
    paddingBottom: 36,
  },
  header: {
    backgroundColor: BRAND_DARK,
    paddingHorizontal: 44,
    paddingTop: 22,
    paddingBottom: 18,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  brandName: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 20,
    color: WHITE,
  },
  tagline: {
    marginTop: 4,
    fontSize: 9,
    color: BRAND_GREEN,
  },
  headerMeta: {
    marginTop: 4,
    fontSize: 7.5,
    color: "#BFD9A6",
  },
  invoiceTitle: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 22,
    color: WHITE,
    textAlign: "right",
  },
  invoiceRef: {
    marginTop: 4,
    fontSize: 10,
    color: BRAND_GREEN,
    textAlign: "right",
  },
  invoiceDate: {
    marginTop: 4,
    fontSize: 8,
    color: "#BFD9A6",
    textAlign: "right",
  },
  body: {
    paddingHorizontal: 44,
    paddingTop: 16,
  },
  twoCol: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 16,
  },
  card: {
    flex: 1,
    backgroundColor: GRAY_LIGHT,
    padding: 10,
    minHeight: 84,
  },
  cardLabel: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 7,
    color: GRAY_MID,
    marginBottom: 6,
    textTransform: "uppercase",
  },
  cardTitle: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 10,
    marginBottom: 4,
  },
  cardLine: {
    fontSize: 9,
    marginBottom: 3,
  },
  cardMuted: {
    fontSize: 8,
    color: GRAY_MID,
    marginBottom: 3,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: BRAND_GREEN,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  tableHeaderText: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 8,
    color: WHITE,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: GRAY_RULE,
  },
  rowAlt: {
    backgroundColor: GRAY_LIGHT,
  },
  colItem: { width: "56%" },
  colQty: { width: "12%" },
  colUnit: { width: "16%" },
  colAmt: { width: "16%", textAlign: "right" },
  totalsBlock: {
    marginTop: 14,
    alignItems: "flex-end",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    width: "42%",
    marginBottom: 6,
  },
  totalLabel: {
    width: "55%",
    fontSize: 9,
    color: GRAY_MID,
  },
  totalValue: {
    width: "45%",
    fontSize: 9,
    textAlign: "right",
  },
  free: {
    color: BRAND_GREEN,
  },
  totalBox: {
    marginTop: 4,
    width: "42%",
    backgroundColor: BRAND_DARK,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  totalBoxLabel: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 7.5,
    color: WHITE,
    marginBottom: 4,
  },
  totalBoxValue: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 13,
    color: BRAND_GREEN,
    textAlign: "right",
  },
  codNote: {
    marginTop: 16,
    backgroundColor: GRAY_LIGHT,
    padding: 10,
  },
  codTitle: {
    fontFamily: "NotoSans",
    fontWeight: 700,
    fontSize: 9,
    marginBottom: 4,
  },
  codBody: {
    fontSize: 8.5,
    color: GRAY_MID,
  },
  footer: {
    marginTop: 18,
    borderTopWidth: 0.6,
    borderTopColor: GRAY_RULE,
    paddingTop: 10,
    alignItems: "center",
  },
  footerText: {
    fontSize: 7.5,
    color: GRAY_MID,
    textAlign: "center",
    marginBottom: 4,
  },
});

export function InvoiceDocument({ order }: { order: InvoiceOrderData }) {
  const dateStr = (() => {
    try {
      // PDF is static — always Bangladesh business time, labeled.
      return `${new Intl.DateTimeFormat("en-BD", {
        dateStyle: "medium",
        timeZone: "Asia/Dhaka",
      }).format(order.placedAt)} (BD time)`;
    } catch {
      return String(order.placedAt);
    }
  })();

  return (
    <Document
      title={`Invoice ${order.orderRef}`}
      author={site.name}
      subject={`COD invoice for ${order.orderRef}`}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brandName}>{site.name}</Text>
            <Text style={styles.tagline}>{site.tagline}</Text>
            <Text style={styles.headerMeta}>
              {site.contact.phone[0]}  |  {site.contact.email[0]}
            </Text>
            <Text style={styles.headerMeta}>{site.url}</Text>
          </View>
          <View>
            <Text style={styles.invoiceTitle}>INVOICE</Text>
            <Text style={styles.invoiceRef}>{order.orderRef}</Text>
            <Text style={styles.invoiceDate}>{dateStr}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.twoCol}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Bill To</Text>
              <Text style={styles.cardTitle}>{pdfSafeText(order.customerName)}</Text>
              <Text style={styles.cardLine}>{pdfSafeText(order.customerPhone)}</Text>
              {order.customerEmail ? (
                <Text style={styles.cardMuted}>{pdfSafeText(order.customerEmail)}</Text>
              ) : null}
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Deliver To</Text>
              <Text style={styles.cardTitle}>
                {pdfSafeText(`${order.upazila}, ${order.district}`)}
              </Text>
              <Text style={styles.cardLine}>
                {pdfSafeText(`${order.division}, Bangladesh`)}
              </Text>
              <Text style={styles.cardMuted}>{pdfSafeText(order.address)}</Text>
              {order.orderNote ? (
                <Text style={styles.cardMuted}>
                  Note: {pdfSafeText(order.orderNote)}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.colItem]}>ITEM</Text>
            <Text style={[styles.tableHeaderText, styles.colQty]}>QTY</Text>
            <Text style={[styles.tableHeaderText, styles.colUnit]}>UNIT PRICE</Text>
            <Text style={[styles.tableHeaderText, styles.colAmt]}>AMOUNT</Text>
          </View>

          {order.lines.map((line, i) => {
            const label = `${line.name} - ${line.variantLabel}`;
            const clipped = label.length > 55 ? `${label.slice(0, 53)}..` : label;
            const amount = line.price * line.qty;
            return (
              <View
                key={`${line.name}-${line.variantLabel}-${i}`}
                style={i % 2 === 1 ? [styles.row, styles.rowAlt] : styles.row}
              >
                <Text style={styles.colItem}>{pdfSafeText(clipped)}</Text>
                <Text style={styles.colQty}>{String(line.qty)}</Text>
                <Text style={styles.colUnit}>{formatInvoiceMoney(line.price)}</Text>
                <Text style={styles.colAmt}>{formatInvoiceMoney(amount)}</Text>
              </View>
            );
          })}

          <View style={styles.totalsBlock}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{formatInvoiceMoney(order.subtotal)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Delivery charge</Text>
              <Text
                style={
                  order.deliveryCharge === 0
                    ? [styles.totalValue, styles.free]
                    : styles.totalValue
                }
              >
                {order.deliveryCharge === 0
                  ? "FREE"
                  : formatInvoiceMoney(order.deliveryCharge)}
              </Text>
            </View>
            <View style={styles.totalBox}>
              <Text style={styles.totalBoxLabel}>TOTAL DUE ON DELIVERY</Text>
              <Text style={styles.totalBoxValue}>{formatInvoiceMoney(order.total)}</Text>
            </View>
          </View>

          <View style={styles.codNote}>
            <Text style={styles.codTitle}>Payment method: Cash on Delivery (COD)</Text>
            <Text style={styles.codBody}>
              We will call you to confirm your order and delivery details.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Thank you for ordering from {site.name}!  |  {site.url}  |  {site.contact.phone[0]}
            </Text>
            <Text style={styles.footerText}>{site.contact.address.bd}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
