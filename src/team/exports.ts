export type ExportColumn = { key: string; label: string };
export function exportValue(value: unknown): string | number | boolean {
  if (value == null) return "";
  if (typeof value === "number" || typeof value === "boolean") return value;
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}
export function exportMatrix(rows: Record<string, unknown>[], columns: ExportColumn[]) {
  return [columns.map(c => c.label), ...rows.map(row => columns.map(c => exportValue(row[c.key])))];
}
export async function downloadWorkbook(name: string, sheets: { title: string; rows: Record<string, unknown>[]; columns?: ExportColumn[] }[]) {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const columns = sheet.columns ?? [...new Set(sheet.rows.flatMap(row => Object.keys(row)))].map(key => ({ key, label: key }));
    const data = XLSX.utils.aoa_to_sheet(exportMatrix(sheet.rows, columns));
    XLSX.utils.book_append_sheet(book, data, sheet.title.slice(0, 31).replace(/[\\/?*\[\]:]/g, " "));
  }
  XLSX.writeFile(book, `${name}.xlsx`);
}
export async function downloadTablePdf(name: string, title: string, rows: Record<string, unknown>[], columns: ExportColumn[], subtitle = "") {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: columns.length > 6 ? "landscape" : "portrait" });
  doc.setFontSize(16); doc.text(title, 14, 18);
  doc.setFontSize(9); doc.text(subtitle, 14, 25);
  autoTable(doc, { startY: 30, head: [columns.map(c => c.label)], body: rows.map(row => columns.map(c => String(exportValue(row[c.key])))), styles: { fontSize: 8 }, theme: "grid" });
  doc.save(`${name}.pdf`);
}