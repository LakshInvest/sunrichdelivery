export async function readStatementFile(file: File): Promise<unknown[][]> {
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose a file smaller than 20 MB.");
  if (file.name.toLowerCase().endsWith(".pdf")) {
    const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    const document = await task.promise;
    const rows: unknown[][] = [];
    try {
      for (let p = 1; p <= document.numPages; p++) {
        const page = await document.getPage(p); const content = await page.getTextContent();
        const lines = new Map<number, { x: number; text: string }[]>();
        for (const item of content.items) {
          if (!("str" in item) || !item.str.trim()) continue;
          const y = Math.round(Number(item.transform[5]) / 3) * 3;
          lines.set(y, [...(lines.get(y) ?? []), { x: Number(item.transform[4]), text: item.str.trim() }]);
        }
        for (const y of [...lines.keys()].sort((a,b) => b-a)) rows.push((lines.get(y) ?? []).sort((a,b) => a.x-b.x).map(item => item.text));
      }
    } finally { await task.destroy(); }
    if (!rows.length) throw new Error("This PDF is scanned. Download Excel or CSV from the bank.");
    return rows;
  }
  const XLSX = await import("xlsx");
  const book = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true, raw: file.name.toLowerCase().endsWith(".csv") });
  const sheet = book.Sheets[book.SheetNames[0] ?? ""];
  return sheet ? XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: "", blankrows: false }) : [];
}