// Tiny client-side PDF report builder (PDF 1.4, Helvetica + Helvetica-Bold, A4).
// No dependencies. Generates a valid .pdf Blob from a report spec and downloads it.

export interface PdfSection {
  title?: string;
  columns: { label: string; w: number }[];
  rows: (string | number)[][];
  totals?: (string | number)[];
}

export interface ReportOptions {
  app?: string;
  title: string;
  subtitle?: string;
  meta?: [string, string][];
  sections: PdfSection[];
  foot?: string;
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 40;
const CONTENT_W = PAGE_W - 2 * M;

const SPECIALS: Record<string, string> = {
  "\u20b9": "Rs.", // rupee
  "\u2013": "-",
  "\u2014": "-",
  "\u2192": ">",
  "\u2026": "...",
  "\u00d7": "x",
  "\u00b7": ".",
  "\u2022": "-",
  "\u201c": '"',
  "\u201d": '"',
  "\u2018": "'",
  "\u2019": "'",
  "\ufffd": "?",
};

function sanitize(s: unknown): string {
  let out = String(s ?? "");
  for (const [from, to] of Object.entries(SPECIALS)) {
    out = out.split(from).join(to);
  }
  return out
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/[^\x20-\x7E]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdf(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrap(text: string, size: number, maxW: number, maxLines = 3): string[] {
  const cw = size * 0.5;
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  let width = 0;
  for (const w of words) {
    const add = cur ? 1 + w.length : w.length;
    if (cur && width + add * cw > maxW) {
      lines.push(cur);
      cur = w;
      width = w.length * cw;
    } else {
      cur = cur ? `${cur} ${w}` : w;
      width += add * cw;
    }
    if (lines.length === maxLines) break;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === 0) lines.push("");
  return lines;
}

export function buildReportPdf(opts: ReportOptions): Blob {
  const app = sanitize(opts.app ?? "Foodailo Restaurant OS");
  const title = sanitize(opts.title);
  const subtitle = sanitize(opts.subtitle ?? "");
  const foot = sanitize(opts.foot ?? "");

  const pages: string[] = [];
  let cur: string[] = [];
  let cursorY = M;
  let pageCount = 0;

  const flush = () => {
    pages.push(cur.join("\n"));
    cur = [];
    cursorY = M;
  };

  const pdfY = (yTop: number) => (PAGE_H - yTop).toFixed(2);

  const text = (s: string, x: number, yTop: number, size: number, bold: boolean, color?: [number, number, number]) => {
    const c = color ?? [0.18, 0.2, 0.24];
    cur.push(`BT /F${bold ? 2 : 1} ${size} Tf ${c[0]} ${c[1]} ${c[2]} rg 1 0 0 1 ${x.toFixed(2)} ${pdfY(yTop)} Td (${escapePdf(s)}) Tj ET`);
  };

  const rect = (x: number, yTop: number, w: number, h: number, color: [number, number, number]) => {
    cur.push(`${color[0]} ${color[1]} ${color[2]} rg ${x.toFixed(2)} ${pdfY(yTop)} ${w.toFixed(2)} ${(-h).toFixed(2)} re f`);
  };

  const rule = (yTop: number, color: [number, number, number] = [0.84, 0.86, 0.9]) => {
    cur.push(`1 w ${color[0]} ${color[1]} ${color[2]} RG ${M.toFixed(2)} ${pdfY(yTop)} ${(PAGE_W - M).toFixed(2)} ${pdfY(yTop)} S`);
  };

  const pageHeader = () => {
    pageCount += 1;
    if (pageCount === 1) {
      let yy = M + 2;
      text(app, M, yy, 8.5, true, [0.93, 0.42, 0.14]);
      yy += 18;
      text(title, M, yy, 16, true);
      yy += 14;
      if (subtitle) {
        text(subtitle, M, yy, 9.5, false, [0.42, 0.45, 0.5]);
        yy += 12;
      }
      if (opts.meta && opts.meta.length) {
        const keyWpx = 120;
        for (const [k, v] of opts.meta) {
          if (yy > PAGE_H - M - 40) {
            flush();
            pageHeader();
            yy = M;
          }
          text(sanitize(k).toUpperCase(), M, yy, 8.5, true, [0.42, 0.45, 0.5]);
          wrap(sanitize(v), 8.5, CONTENT_W - keyWpx, 2).forEach((ln, i) => text(ln, M + keyWpx, yy + i * 11, 8.5, false));
          yy += 12;
        }
        rule(yy + 4);
        yy += 12;
      } else {
        rule(yy + 2);
        yy += 11;
      }
      cursorY = yy;
    } else {
      const yy = M + 4;
      text(`${app} — ${title}`, M, yy, 9, true, [0.42, 0.45, 0.5]);
      rule(yy + 12);
      cursorY = yy + 20;
    }
  };

  const ensure = (h: number) => {
    if (cursorY + h > PAGE_H - M - 28) {
      flush();
      pageHeader();
    }
  };

  const table = (section: PdfSection) => {
    const sumW = Math.max(1, section.columns.reduce((a, c) => a + c.w, 0));
    const widths = section.columns.map((c) => (c.w / sumW) * CONTENT_W);
    const xs: number[] = [];
    let cx = M;
    for (const w of widths) {
      xs.push(cx);
      cx += w;
    }

    const headerH = 16;
    ensure(headerH);
    rect(M, cursorY, CONTENT_W, headerH, [0.94, 0.95, 0.96]);
    section.columns.forEach((c, i) => {
      text(c.label.toUpperCase(), xs[i] + 5, cursorY + 4.5, 8.2, true);
    });
    cursorY += headerH;

    if (section.rows.length === 0) {
      ensure(20);
      text("No records.", M, cursorY + 4, 9, false, [0.42, 0.45, 0.5]);
      cursorY += 20;
      return;
    }

    const lineH = 11;
    for (const row of section.rows) {
      const cellLines = row.map((cell, i) => wrap(sanitize(cell), 9, widths[i] - 10, 3));
      const h = Math.max(...cellLines.map((l) => l.length)) * lineH + 9;
      ensure(h);
      cellLines.forEach((lines, i) => {
        lines.forEach((ln, j) => text(ln, xs[i] + 5, cursorY + 4 + j * lineH, 9, false));
      });
      const rowY = cursorY + h;
      rect(M, rowY - 2, CONTENT_W, 0.5, [0.93, 0.94, 0.96]);
      cursorY = rowY + 2;
    }

    if (section.totals) {
      ensure(20);
      cur.push(`1.2 w 0.4 0.42 0.46 RG ${M.toFixed(2)} ${pdfY(cursorY + 4)} ${(PAGE_W - M).toFixed(2)} ${pdfY(cursorY + 4)} S`);
      const rowY = cursorY + 8;
      section.totals.forEach((cell, i) => {
        text(sanitize(cell), xs[i] + 5, rowY + 3, 9.5, true);
      });
      cursorY = rowY + 16;
    }
  };

  pageHeader();

  for (const sec of opts.sections) {
    if (sec.title) {
      ensure(20);
      text(sanitize(sec.title).toUpperCase(), M, cursorY + 2, 10, true, [0.3, 0.09, 0.95]);
      cursorY += 16;
    }
    table(sec);
  }

  if (foot) {
    ensure(16);
    text(foot, M, cursorY + 4, 8, false, [0.6, 0.63, 0.67]);
    cursorY += 14;
  }
  flush();

  // Footers (page count known only after layout)
  const totalPages = pages.length;
  const footerY = PAGE_H - 26;
  for (let i = 0; i < pages.length; i++) {
    const f = [
      `BT /F1 8 Tf 0.6 0.63 0.67 rg 1 0 0 1 ${M.toFixed(2)} ${footerY.toFixed(2)} Td (${escapePdf(foot || app)}) Tj ET`,
      `BT /F1 8 Tf 0.6 0.63 0.67 rg 1 0 0 1 ${(PAGE_W - M - 60).toFixed(2)} ${footerY.toFixed(2)} Td (Page ${i + 1} of ${totalPages}) Tj ET`,
    ].join("\n");
    pages[i] = `${pages[i]}\n${f}`;
  }

  // ---- Assemble PDF objects (fixed layout: 1 Catalog, 2 Pages, 3 F1, 4 F2) ----
  const CATALOG = 1;
  const PAGES_OBJ = 2;
  const F1 = 3;
  const F2 = 4;
  const objects: string[] = [];

  objects[CATALOG - 1] = `<< /Type /Catalog /Pages ${PAGES_OBJ} 0 R >>`;
  const pageRefs: number[] = [];
  for (let i = 0; i < pages.length; i++) {
    const contentRef = F2 + 1 + i * 2;
    const pageRef = contentRef + 1;
    pageRefs.push(pageRef);
  }
  objects[PAGES_OBJ - 1] = `<< /Type /Pages /Kids [${pageRefs.map((r) => `${r} 0 R`).join(" ")}] /Count ${pageRefs.length} >>`;
  objects[F1 - 1] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;
  objects[F2 - 1] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`;

  for (let i = 0; i < pages.length; i++) {
    const contentRef = F2 + 1 + i * 2;
    const pageRef = contentRef + 1;
    const p = pages[i];
    objects[contentRef - 1] = `<< /Length ${p.length} >>\nstream\n${p}\nendstream`;
    objects[pageRef - 1] = `<< /Type /Page /Parent ${PAGES_OBJ} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R >> >> /Contents ${contentRef} 0 R >>`;
  }

  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefAt = out.length;
  out += `xref\n0 ${objects.length + 1}\n`;
  out += "0000000000 65535 f \n";
  for (const off of offsets) {
    out += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${CATALOG} 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;

  return new Blob([out], { type: "application/pdf" });
}

export function downloadPdf(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}