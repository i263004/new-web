import type { GradingMode } from '../types';

export interface ReportData {
  generatedAt: string;
  semesterName: string;
  mode: GradingMode;
  gradingNote: string;
  rows: { name: string; credits: string; input: string; grade: string; points: string; quality: string }[];
  totalCredits: number;
  qualityPoints: number;
  sgpa: number | null;
  projectedCgpa: number | null;
  prevCgpa: number | null;
  prevCredits: number;
  semesters: { name: string; credits: number; sgpa: number | null }[];
  overallCgpa: number | null;
  overallCredits: number;
}

const f2 = (n: number | null) => (n === null ? '—' : n.toFixed(2));
const FILE = 'FAST-GPA-PRO-report.pdf';
const DISCLAIMER =
  'Unofficial estimate. Grade boundaries differ between courses — verify against your course outline. This tool is not affiliated with FAST-NUCES.';

export async function exportPdf(r: ReportData): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  let y = 0;

  const header = () => {
    doc.setFillColor(10, 16, 48);
    doc.rect(0, 0, W, 70, 'F');
    doc.setFillColor(96, 165, 250);
    doc.rect(0, 70, W, 3, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('FAST GPA PRO', M, 38);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Academic performance report', M, 55);
    doc.text(r.generatedAt, W - M, 38, { align: 'right' });
    doc.setTextColor(20, 24, 50);
    y = 100;
  };
  const space = (h: number) => { if (y + h > H - 60) { doc.addPage(); header(); } };
  const heading = (t: string) => {
    space(30);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(37, 99, 235);
    doc.text(t, M, y); y += 8;
    doc.setDrawColor(200, 210, 240); doc.line(M, y, W - M, y); y += 18;
    doc.setTextColor(20, 24, 50);
  };

  header();

  // Summary tiles
  heading(`${r.semesterName || 'Current semester'} — summary`);
  const tiles: [string, string][] = [
    ['SGPA', f2(r.sgpa)], ['Credit hours', String(r.totalCredits)],
    ['Quality points', r.qualityPoints.toFixed(2)], ['Projected CGPA', f2(r.projectedCgpa)],
  ];
  const tw = (W - 2 * M - 3 * 10) / 4;
  tiles.forEach(([label, value], i) => {
    const x = M + i * (tw + 10);
    doc.setFillColor(238, 242, 255); doc.roundedRect(x, y, tw, 56, 6, 6, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90, 100, 140);
    doc.text(label, x + 10, y + 18);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(20, 24, 50);
    doc.text(value, x + 10, y + 42);
  });
  y += 76;

  // Courses
  heading('Courses');
  const cols = [M, M + 200, M + 265, M + 335, M + 400, M + 465];
  const head = ['Subject', 'Credits', r.mode === 'absolute' ? 'Marks' : 'Input', 'Grade', 'Points', 'Quality'];
  const rowHeader = () => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(90, 100, 140);
    head.forEach((h, i) => doc.text(h, cols[i], y));
    y += 6; doc.setDrawColor(200, 210, 240); doc.line(M, y, W - M, y); y += 14;
  };
  rowHeader();
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(20, 24, 50);
  if (!r.rows.length) { doc.text('No complete subjects entered.', M, y); y += 18; }
  r.rows.forEach((row) => {
    if (y + 18 > H - 60) { doc.addPage(); header(); rowHeader(); doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(20, 24, 50); }
    const name = doc.splitTextToSize(row.name, 185)[0] as string;
    [name, row.credits, row.input, row.grade, row.points, row.quality].forEach((v, i) => doc.text(v, cols[i], y));
    y += 18;
  });
  y += 6;

  // Cumulative
  heading('Cumulative standing');
  doc.setFontSize(10);
  const lines = [
    `Previous CGPA: ${f2(r.prevCgpa)}  |  Previous credit hours: ${r.prevCredits}`,
    `Overall CGPA (saved semesters): ${f2(r.overallCgpa)}  |  Completed credit hours: ${r.overallCredits}`,
    'CGPA = (Σ quality points) ÷ (Σ credit hours); semester GPAs are never averaged directly.',
  ];
  lines.forEach((l) => { space(18); doc.text(l, M, y); y += 16; });

  if (r.semesters.length) {
    y += 8; heading('Saved semesters');
    r.semesters.forEach((s) => {
      space(18);
      doc.text(s.name, M, y); doc.text(`${s.credits} cr`, M + 250, y); doc.text(`SGPA ${f2(s.sgpa)}`, M + 330, y);
      y += 16;
    });
  }

  // Grading note + disclaimer on the last page
  space(70); y += 10;
  doc.setFontSize(8.5); doc.setTextColor(90, 100, 140);
  doc.splitTextToSize(`Grading: ${r.gradingNote}`, W - 2 * M).forEach((l: string) => { doc.text(l, M, y); y += 11; });
  y += 4;
  doc.splitTextToSize(DISCLAIMER, W - 2 * M).forEach((l: string) => { doc.text(l, M, y); y += 11; });

  doc.save(FILE);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export function printReport(r: ReportData): void {
  const rows = r.rows.length
    ? r.rows.map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.credits)}</td><td>${esc(x.input)}</td><td>${esc(x.grade)}</td><td>${esc(x.points)}</td><td>${esc(x.quality)}</td></tr>`).join('')
    : '<tr><td colspan="6">No complete subjects entered.</td></tr>';
  const sems = r.semesters.map((s) => `<tr><td>${esc(s.name)}</td><td>${s.credits}</td><td>${f2(s.sgpa)}</td></tr>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>FAST GPA PRO report</title><style>
    body{font-family:Arial,Helvetica,sans-serif;color:#141832;margin:32px}
    h1{margin:0;color:#2563eb}h2{margin:24px 0 8px;font-size:15px;color:#2563eb;border-bottom:1px solid #c8d2f0;padding-bottom:4px}
    .meta{color:#5a648c;font-size:12px;margin-bottom:12px}
    .tiles{display:flex;gap:10px}.tile{flex:1;background:#eef2ff;border-radius:8px;padding:10px}
    .tile b{display:block;font-size:22px}.tile span{font-size:11px;color:#5a648c}
    table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e2e8f8}
    th{font-size:11px;color:#5a648c;text-transform:uppercase}.note{font-size:11px;color:#5a648c;margin-top:20px}
  </style></head><body>
    <h1>FAST GPA PRO</h1><div class="meta">Academic performance report · ${esc(r.generatedAt)}</div>
    <h2>${esc(r.semesterName || 'Current semester')} — summary</h2>
    <div class="tiles">
      <div class="tile"><span>SGPA</span><b>${f2(r.sgpa)}</b></div>
      <div class="tile"><span>Credit hours</span><b>${r.totalCredits}</b></div>
      <div class="tile"><span>Quality points</span><b>${r.qualityPoints.toFixed(2)}</b></div>
      <div class="tile"><span>Projected CGPA</span><b>${f2(r.projectedCgpa)}</b></div>
    </div>
    <h2>Courses</h2>
    <table><thead><tr><th>Subject</th><th>Credits</th><th>${r.mode === 'absolute' ? 'Marks' : 'Input'}</th><th>Grade</th><th>Points</th><th>Quality</th></tr></thead><tbody>${rows}</tbody></table>
    <h2>Cumulative standing</h2>
    <p>Previous CGPA: ${f2(r.prevCgpa)} · Previous credit hours: ${r.prevCredits}<br>
    Overall CGPA (saved semesters): ${f2(r.overallCgpa)} · Completed credit hours: ${r.overallCredits}</p>
    ${sems ? `<h2>Saved semesters</h2><table><thead><tr><th>Semester</th><th>Credits</th><th>SGPA</th></tr></thead><tbody>${sems}</tbody></table>` : ''}
    <p class="note">Grading: ${esc(r.gradingNote)}</p><p class="note">${esc(DISCLAIMER)}</p>
  </body></html>`;

  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) { frame.remove(); throw new Error('Printing is not available in this browser.'); }
  doc.open(); doc.write(html); doc.close();
  const cleanup = () => frame.remove();
  win.onafterprint = cleanup;
  window.setTimeout(() => { win.focus(); win.print(); }, 200);
  window.setTimeout(cleanup, 120000);
}
