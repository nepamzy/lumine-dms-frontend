import { jsPDF } from "jspdf";
import regularUrl from "../assets/fonts/pdf/asap-regular.ttf?url";
import boldUrl from "../assets/fonts/pdf/asap-bold.ttf?url";
import priceUrl from "../assets/fonts/pdf/asap-price.ttf?url";
import displayUrl from "../assets/fonts/pdf/sansita.ttf?url";
import { COW_PATH, COW_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from "../components/ui/brandPaths";
import { day, dayTime } from "./dates";
import { prettyName, sizeLabel } from "./flavours";
import { naira } from "./naira";
import { groupOrderItems, lineFromOrderItem, packsText } from "./pricing";

const NAVY = [10, 35, 87];
const GREY = [84, 98, 128];
const LINE = [205, 219, 238];
const PALE = [238, 244, 252];
const GOLD = [255, 196, 46];
const GREEN = [76, 201, 123];
const WHITE = [255, 255, 255];

const LEFT = 16;
const RIGHT = 194;
const BOTTOM = 268; // the footer starts under this

const FONTS = [
  ["Asap", "normal", regularUrl],
  ["Asap", "bold", boldUrl],
  ["Price", "normal", priceUrl],
  ["Sansita", "normal", displayUrl],
];

async function toBase64(url) {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

let fontFiles; // fetched once, then reused for every PDF in this visit
async function newPage() {
  fontFiles ??= Promise.all(FONTS.map(([, , url]) => toBase64(url)));
  let files;
  try {
    files = await fontFiles;
  } catch (err) {
    fontFiles = undefined; // let the next try fetch them again
    throw err;
  }
  const doc = new jsPDF({ compress: true }); // small enough to send on WhatsApp
  FONTS.forEach(([family, style], i) => {
    const file = `${family}-${style}.ttf`;
    doc.addFileToVFS(file, files[i]);
    doc.addFont(file, family, style);
  });
  return doc;
}

// The logo is drawn from the same outlines the site uses, so there is only one
// logo to look after.
let logoPng;
function logo() {
  logoPng ??= new Promise((resolve, reject) => {
    const [, , cowW, cowH] = COW_VIEWBOX.split(" ").map(Number);
    const [wx, wy, wordW, wordH] = WORDMARK_VIEWBOX.split(" ").map(Number);
    const cow = 74 / cowW;
    const word = 62 / wordH;
    const width = 128 + wordW * word;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 3}" height="300" viewBox="0 0 ${width} 100"><circle cx="50" cy="50" r="45.5" fill="#fff" stroke="#0A2357" stroke-width="8"/><g fill="#0A2357" fill-rule="evenodd"><path transform="translate(${50 - (cowW * cow) / 2} ${50 - (cowH * cow) / 2}) scale(${cow})" d="${COW_PATH}"/><path transform="translate(124 ${50 - 31}) scale(${word}) translate(${-wx} ${-wy})" d="${WORDMARK_PATH}"/></g></svg>`;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * 3;
      canvas.height = 300;
      canvas.getContext("2d").drawImage(img, 0, 0);
      resolve({ data: canvas.toDataURL("image/png"), ratio: width / 100 });
    };
    img.onerror = reject;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  return logoPng;
}

function write(doc, text, x, y, { font = "Asap", style = "normal", size = 10.5, color = NAVY, ...rest } = {}) {
  doc.setFont(font, style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
  doc.text(text, x, y, rest);
}

function rule(doc, y) {
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.line(LEFT, y, RIGHT, y);
}

// Starts another page when there isn't room for what comes next.
function room(doc, y, needed) {
  if (y + needed <= BOTTOM) return y;
  doc.addPage();
  return 24;
}

async function header(doc, title, order) {
  const mark = await logo();
  doc.addImage(mark.data, "PNG", LEFT, 13, 15 * mark.ratio, 15);
  write(doc, title, RIGHT, 20.5, { font: "Sansita", size: 24, align: "right" });
  write(doc, order.order_number, RIGHT, 27, { style: "bold", size: 11, align: "right" });
  rule(doc, 34);
}

// Short facts side by side: who, when, how. Returns where the next part starts.
function facts(doc, columns, y) {
  const width = (RIGHT - LEFT) / columns.length;
  let lowest = y;
  columns.forEach(([label, ...lines], i) => {
    const x = LEFT + i * width;
    write(doc, label, x, y, { size: 9.5, color: GREY });
    let at = y + 5.5;
    lines.filter(Boolean).forEach((line, n) => {
      const style = n === 0 ? "bold" : "normal";
      doc.setFont("Asap", style);
      doc.setFontSize(10.5);
      doc.splitTextToSize(String(line), width - 5).forEach((part) => {
        write(doc, part, x, at, { style });
        at += 5;
      });
    });
    lowest = Math.max(lowest, at);
  });
  return lowest;
}

// The navy panel from the order page: one amount, and how far along the order is.
function panel(doc, y, { label, amount, note, percent }) {
  doc.setFillColor(...NAVY);
  doc.roundedRect(LEFT, y, RIGHT - LEFT, 39, 3.5, 3.5, "F");
  write(doc, label, LEFT + 7, y + 10, { size: 11, color: WHITE });
  write(doc, amount, LEFT + 7, y + 22.5, { font: "Price", size: 31, color: WHITE });
  write(doc, note, RIGHT - 7, y + 22, { size: 11, color: WHITE, align: "right" });
  const full = RIGHT - LEFT - 14;
  doc.setFillColor(58, 80, 126);
  doc.roundedRect(LEFT + 7, y + 29, full, 3, 1.5, 1.5, "F");
  const done = Math.min(1, Math.max(0, percent / 100)) * full;
  if (done > 0) {
    doc.setFillColor(...(percent >= 100 ? GREEN : GOLD));
    doc.roundedRect(LEFT + 7, y + 29, Math.max(3, done), 3, 1.5, 1.5, "F");
  }
  return y + 39;
}

function itemsTable(doc, order, startY) {
  let y = room(doc, startY, 26);
  write(doc, "What's in the order", LEFT, y, { font: "Sansita", size: 14 });
  y += 5;
  doc.setFillColor(...PALE);
  doc.roundedRect(LEFT, y, RIGHT - LEFT, 8, 1.5, 1.5, "F");
  const head = { size: 9.5, color: GREY };
  write(doc, "Yoghurt", LEFT + 3, y + 5.3, head);
  write(doc, "How many", 84, y + 5.3, head);
  write(doc, "Price a pack", 160, y + 5.3, { ...head, align: "right" });
  write(doc, "Amount", RIGHT - 3, y + 5.3, { ...head, align: "right" });
  y += 8;
  for (const item of groupOrderItems(order.items)) {
    const line = lineFromOrderItem(item);
    y = room(doc, y, 9);
    write(doc, `${prettyName(item.product_name)} ${sizeLabel(item.variant_size)}`, LEFT + 3, y + 6, { style: "bold" });
    write(doc, `${packsText(line.packs)}, ${item.quantity} bottles`, 84, y + 6);
    write(doc, naira(line.packPrice), 160, y + 6, { align: "right" });
    write(doc, naira(line.total), RIGHT - 3, y + 6, { style: "bold", align: "right" });
    y += 9;
    rule(doc, y);
  }
  return y;
}

function totals(doc, rows, startY) {
  let y = room(doc, startY, rows.length * 7 + 4) + 8;
  rows.forEach(([label, value, strong]) => {
    write(doc, label, 160, y, { align: "right", style: strong ? "bold" : "normal", color: strong ? NAVY : GREY });
    write(doc, value, RIGHT - 3, y, { align: "right", style: "bold", size: strong ? 12 : 10.5 });
    y += 7;
  });
  return y;
}

function footer(doc, copy) {
  const pages = doc.getNumberOfPages();
  for (let n = 1; n <= pages; n += 1) {
    doc.setPage(n);
    rule(doc, 274);
    write(doc, "Bonchris Industry Nig. Ltd", LEFT, 280, { style: "bold", size: 9.5 });
    write(doc, "Eq, 15 Bida Road by Abeokuta Street, Kaduna North, Kaduna", LEFT, 284.8, { size: 9, color: GREY });
    write(doc, "+234 703 110 2978, bonchrissupport@gmail.com", LEFT, 289.2, { size: 9, color: GREY });
    write(doc, `${copy}, made ${dayTime(new Date())}`, RIGHT, 284.8, { size: 9, color: GREY, align: "right" });
    if (pages > 1) write(doc, `Page ${n} of ${pages}`, RIGHT, 289.2, { size: 9, color: GREY, align: "right" });
  }
}

const buyer = (label, order) => [label, order.customer_name || "Not given", order.customer_phone, order.customer_email];
function statusText({ status, stage }) {
  if (status === "cancelled") return "Cancelled";
  if (stage.received.buyer) return "Received";
  if (stage.transport) return "On the way";
  if (stage.production) return "In production";
  return "Order placed";
}
const percentText = (percent) => `${Math.floor(percent + 1e-9)}%`;

// A receipt for one confirmed payment. The paid and left amounts are as they
// stood right after that payment, not today's.
export async function downloadPaymentReceipt(order, payment, { generatedFor = "Customer copy" } = {}) {
  if (payment.status !== "successful") return; // never a receipt for money that isn't confirmed
  const total = Number(order.total_amount);
  const paid = order.payment.payments
    .filter((p) => p.status === "successful" && new Date(p.recorded_at) <= new Date(payment.recorded_at))
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const left = Math.max(0, total - paid);
  const percent = total > 0 ? Math.min(100, (paid / total) * 100) : 100;

  const doc = await newPage();
  await header(doc, "Receipt", order);
  let y = facts(
    doc,
    [
      buyer("Paid by", order),
      ["Paid on", dayTime(payment.recorded_at), `Ordered ${day(order.created_at)}`],
      payment.paystack_reference ? ["Paid through", "Paystack", payment.paystack_reference] : ["Paid through", "Recorded by Lumine"],
    ],
    43
  );
  y = panel(doc, y + 3, {
    label: "Payment received",
    amount: naira(payment.amount),
    note: left > 0 ? `${percentText(percent)} of the order paid` : "Paid in full",
    percent: left > 0 ? percent : 100,
  });
  y = itemsTable(doc, order, y + 13);
  totals(
    doc,
    [
      ["Order total", naira(total)],
      ["Paid so far", naira(paid)],
      ["Left to pay", naira(left), true],
    ],
    y
  );
  footer(doc, generatedFor);
  doc.save(`Receipt-${order.order_number}-${new Date(payment.recorded_at).toISOString().slice(0, 10)}.pdf`);
}

// The whole order: every item, every payment, and what is left.
export async function downloadOrderReceipt(order, { generatedFor = "Customer copy" } = {}) {
  const total = Number(order.total_amount);
  const paid = order.payment.totalPaid;
  const left = Math.max(0, total - paid);
  const cancelled = order.status === "cancelled";
  const payments = order.payment.payments.filter((p) => p.status === "successful");

  const doc = await newPage();
  await header(doc, "Invoice", order);
  let y = facts(doc, [buyer("Invoice for", order), ["Ordered on", dayTime(order.created_at)], ["Order status", statusText(order)]], 43);
  y = panel(doc, y + 3, {
    label: cancelled ? "This order was cancelled" : left > 0 ? "Left to pay" : "Paid in full",
    amount: naira(cancelled || left > 0 ? left : paid),
    note: cancelled ? "Nothing more to pay" : `${percentText(order.payment.percent)} paid`,
    percent: order.payment.percent,
  });
  y = itemsTable(doc, order, y + 13);
  y = totals(
    doc,
    [
      ["Order total", naira(total)],
      ["Paid so far", naira(paid)],
      ...(cancelled ? [] : [["Left to pay", naira(left), true]]),
    ],
    y
  );
  if (payments.length > 0) {
    y = room(doc, y + 5, 20);
    write(doc, "Payments", LEFT, y, { font: "Sansita", size: 14 });
    y += 3;
    for (const p of payments) {
      y = room(doc, y, 9);
      write(doc, dayTime(p.recorded_at), LEFT + 3, y + 6);
      write(doc, p.paystack_reference ? "Paystack" : "Recorded by Lumine", 84, y + 6, { color: GREY });
      write(doc, naira(p.amount), RIGHT - 3, y + 6, { style: "bold", align: "right" });
      y += 9;
      rule(doc, y);
    }
  }
  footer(doc, generatedFor);
  doc.save(`Invoice-${order.order_number}.pdf`);
}
