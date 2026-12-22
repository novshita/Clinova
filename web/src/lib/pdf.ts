import { medicineById } from "./medicines";
import type { Doctor, Prescription, Visit } from "./types";

/** Client-side prescription PDF with a QR code that opens the verify page. English only: jsPDF's built-in fonts have no Devanagari. */
export async function downloadRxPdf(rx: Prescription, visit: Visit, doctor: Doctor | undefined) {
  const [{ jsPDF }, QRCode] = await Promise.all([import("jspdf"), import("qrcode").then((m) => m.default)]);
  const url = `${window.location.origin}/rx/${rx.id}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 240 });

  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const left = 18;
  let y = 22;
  pdf.setFont("helvetica", "bold").setFontSize(20).text("Clinova", left, y);
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(160, 80, 0);
  pdf.text("DEMO ONLY. Synthetic data. Not a medical prescription.", left, (y += 6));
  pdf.setTextColor(0).setFontSize(11);
  y += 10;
  pdf.text(`${doctor?.name ?? "Doctor"}${doctor ? `  |  ${doctor.specialty}` : ""}`, left, y);
  pdf.text(`Patient: ${visit.patientName}`, left, (y += 6));
  pdf.text(`Date: ${new Date(rx.issuedAt ?? rx.createdAt).toLocaleDateString("en-IN")}   Version: ${rx.version}`, left, (y += 6));
  if (visit.allergies) pdf.text(`Allergies: ${visit.allergies}`, left, (y += 6));
  y += 6;
  pdf.setDrawColor(180).line(left, y, 192, y);
  y += 9;

  pdf.setFont("helvetica", "bold").setFontSize(13).text("Rx", left, y);
  pdf.setFont("helvetica", "normal").setFontSize(11);
  rx.items.forEach((item, i) => {
    const lines = pdf.splitTextToSize(`${i + 1}. ${item.plain?.en ?? medicineById(item.medicineId)?.name ?? item.medicineId}`, 170);
    y += 8;
    pdf.text(lines, left, y);
    y += (lines.length - 1) * 5;
  });
  if (visit.followUpDate) pdf.text(`Follow-up: ${visit.followUpDate}`, left, (y += 14));

  pdf.addImage(qr, "PNG", 150, 245, 40, 40);
  pdf.setFontSize(8).setTextColor(100).text("Scan to verify (demo, same browser)", 140, 289);
  pdf.save(`prescription-${visit.patientName.replace(/\s+/g, "-").toLowerCase()}-v${rx.version}.pdf`);
}
