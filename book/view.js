// เล่มรายงานเวรประจำเดือน: สร้าง HTML หน้าพิมพ์ A4 จากข้อมูล book (backend/Book.js) · ฟังก์ชันล้วน ไม่แตะ DOM
// spec: docs/superpowers/specs/2026-12-06-council-monthly-book-design.md (5.3–5.6.1)

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]); }

const DASH = '–';
const DOTS = '..........................';

// แบ่ง n รูปเป็น r แถวให้ใกล้เคียงกัน แถวบนได้มากกว่า (teacher-photo-cases.html split)
function split(n, r) {
  const out = []; let i = 0;
  for (let k = 0; k < r; k++) {
    const len = Math.ceil((n - i) / (r - k));
    const row = [];
    for (let j = i; j < i + len && j < n; j++) row.push(j);
    if (row.length) out.push(row);
    i += len;
  }
  return out;
}

// จัดรูป: ลอง 1–3 แถว เลือกแบบที่รูปสูงที่สุด (สูงกว่าไม่ถึง 4 → ใช้แถวน้อยกว่า) · ทุกรูปสูง h กว้าง h*aspect
export function photoLayout(aspects, o) {
  const n = aspects.length;
  if (!n) return { rows: [], h: 0 };
  const gap = o.gap ?? 8, label = o.label ?? 16, maxH = o.maxH ?? 230;
  const fit = (row) => (o.availW - gap * (row.length - 1)) / row.reduce((a, i) => a + aspects[i], 0);
  let best = null;
  for (let r = 1; r <= Math.min(3, n); r++) {
    const rows = split(n, r);
    const h = Math.min(maxH, ...rows.map(fit), (o.budgetH - (rows.length - 1) * gap) / rows.length - label);
    if (!best || h > best.h + 4) best = { rows, h };
  }
  return best;
}

// จำนวนแถวต่อหน้าสรุป: หน้าแรก first แถว หน้าถัดไป next แถว
export function summaryChunks(rowCount, first = 26, next = 34) {
  if (rowCount <= first) return [rowCount];
  const out = [first];
  for (let left = rowCount - first; left > 0; left -= next) out.push(Math.min(next, left));
  return out;
}

const join = (...xs) => xs.map((x) => String(x || '').trim()).filter(Boolean).join(' ');
const title = (t) => `<div class="bk-ttl">${esc(t)}</div>`;
const line = (cls, t) => (String(t || '').trim() ? `<p class="${cls}">${esc(t)}</p>` : '');
const section = (t) => `<div class="bk-sech"><span class="bk-sec">${esc(t)}</span></div>`;

function foot(n, total, showTotal) {
  return `<div class="bk-foot"><span>ระบบรายงานเวรประจำวัน</span><span>หน้า ${n}${showTotal ? '/' + total : ''}</span></div>`;
}

function cellText(v) {
  if (!v || !v.need) return `<td>${DASH}</td>`;
  return `<td${v.came ? '' : ' class="bk-zero"'}>${v.came}/${v.need}</td>`;
}

function tableHead(cols) {
  const morning = cols.filter((c) => c.session === 'เช้า').length;
  const evening = cols.length - morning;
  const rs = cols.length ? ' rowspan="2"' : '';
  const groups = (morning ? `<th colspan="${morning}">เช้า</th>` : '') + (evening ? `<th colspan="${evening}">หลังเลิกเรียน</th>` : '');
  const second = cols.length ? '<tr>' + cols.map((c) => `<th class="bk-pt">${esc(c.label)}</th>`).join('') + '</tr>' : '';
  return `<thead><tr><th${rs}>วันที่</th><th${rs}>ผู้รายงาน</th>${groups}<th${rs}>ลา</th><th${rs}>หน้า</th></tr>${second}</thead>`;
}

function summaryRow(row, cols, pageOf) {
  if (row.holiday !== null && row.holiday !== undefined) {
    return `<tr class="bk-hol"><td>${esc(row.short)}</td><td colspan="${cols.length + 3}">${esc(row.holiday)}</td></tr>`;
  }
  const cells = cols.map((c) => cellText(row.cells && row.cells[c.key])).join('');
  const pg = pageOf[row.date] || '';
  return `<tr><td>${esc(row.short)}${row.trial ? '*' : ''}</td><td class="bk-rep">${esc(row.reporter || DASH)}</td>` +
    `${cells}<td>${Number(row.leave) || 0}</td><td class="bk-pg">${pg}</td></tr>`;
}

function totalsRow(book, cols) {
  const t = book.totals || {};
  const cells = cols.map((c) => {
    const v = (t.cells || {})[c.key];
    return `<td>${v && v.need ? v.came + '/' + v.need : DASH}</td>`;
  }).join('');
  return `<tr class="bk-sum"><td>รวม ${Number(t.days) || 0} วัน</td><td></td>${cells}<td>${Number(t.leave) || 0}</td><td></td></tr>`;
}

function signBlock(signers) {
  if (!signers || !signers.length) return '';
  const blocks = signers.map((s) => {
    const bar = String(s).indexOf('|');
    const role = bar >= 0 ? String(s).slice(0, bar).trim() : String(s).trim();
    const name = bar >= 0 ? String(s).slice(bar + 1).trim() : '';
    return `<div>ลงชื่อ ${DOTS}<br>(${name ? esc(name) : DOTS})<br>${esc(role)}</div>`;
  }).join('');
  return `<div class="bk-sign" style="grid-template-columns:repeat(${Math.min(signers.length, 3)},1fr)">${blocks}</div>`;
}

function summaryPage(book, cols, rows, i, count, pageOf, total) {
  const last = i === count - 1;
  const head = i === 0
    ? title(book.summaryTitle) + line('bk-h1', join(book.org, book.school)) +
      line('bk-h2', [(book.monthPrefix || '') + (book.monthThai || ''), book.term].filter((x) => String(x || '').trim()).join(' · ')) +
      section(book.summarySection)
    : title(join(book.summaryTitle, '(ต่อ)'));
  const body = rows.map((r) => summaryRow(r, cols, pageOf)).join('') + (last ? totalsRow(book, cols) : '');
  let tail = '';
  if (last) {
    tail = '<div class="bk-fn">ตัวเลขในช่องจุด = มาปฏิบัติหน้าที่ / ผู้มีเวร (ช่องพื้นเทาตัวหนา = จุดนั้นไม่มีผู้ปฏิบัติหน้าที่) · ลา = จำนวนผู้ลาของวัน' +
      (book.trial ? `<br>* ระยะทดลองใช้ระบบ (${esc(book.trial.rangeShort)}) บันทึกด้วยการสแกนลงเวลาและการตรวจสอบรายชื่อ ไม่มีภาพถ่ายประกอบ` : '') +
      '</div>' + signBlock(book.signers);
  } else {
    tail = '<div class="bk-more">มีต่อหน้าถัดไป →</div>';
  }
  return `<section class="bk-page"><div class="bk-in bk-sum-pg">${head}<table class="bk-t">${tableHead(cols)}<tbody>${body}</tbody></table>${tail}` +
    `${foot(i + 1, total, count > 1)}</div></section>`;
}

function kv(label, value) { return `<b>${esc(label)}</b><span>${value}</span>`; }

function members(groups) {
  if (!groups || !groups.length) return `<span>${DASH}</span>`;
  let n = 0;
  const g = groups.map((grp) => `<div><span class="bk-p">${esc(grp.label)}</span>` +
    (grp.members || []).map((m) => `<br>${++n}. ${esc(m.name)}${m.leave ? ' <span class="bk-lv">(ลา)</span>' : ''}`).join('') + '</div>').join('');
  return `<div class="bk-grp">${g}</div>`;
}

function photoArea(book, d, i) {
  if (d.trial) return `<div class="bk-note">${esc(book.trial ? book.trial.note : '')}</div>`;
  if (!d.photos || !d.photos.length) return '<div class="bk-none">ไม่มีภาพถ่ายของวันนี้</div>';
  const figs = d.photos.map((p) => `<figure class="bk-fig" data-cid="${esc(p.checkinId)}" data-label="${esc(p.label)}">` +
    `<figcaption>${esc(p.label)}</figcaption></figure>`).join('');
  const miss = d.missingPhotos && d.missingPhotos.length
    ? `<div class="bk-miss">ไม่มีภาพ: ${d.missingPhotos.map(esc).join(' · ')}</div>` : '';
  return `<div class="bk-photos" data-day="${i}">${figs}</div>${miss}`;
}

function dayPage(book, d, i, n, total, showTotal) {
  const r = d.reporter;
  const info = `<div class="bk-kv bk-fit">` +
    kv('ชื่อ - นามสกุล :', esc(r && r.name ? r.name : DASH)) +
    kv('ตำแหน่ง :', esc(r && r.position ? r.position : DASH)) +
    kv('เวลาปฏิบัติหน้าที่ :', esc(r && r.time ? r.time : DASH)) +
    `<b>ผู้ปฏิบัติหน้าที่เวร :</b>${members(d.groups)}</div>`;
  const reports = d.reports && d.reports.length
    ? '<ol class="bk-list">' + d.reports.map((x) => `<li>${esc(x)}</li>`).join('') + '</ol>'
    : 'เหตุการณ์ปกติ';
  return `<section class="bk-page"><div class="bk-in bk-day-pg">` +
    title('รายงานเวรประจำวัน') + line('bk-h1', join(book.org, book.school)) + line('bk-h2', book.term) + line('bk-h2', book.area) +
    `<p class="bk-date">${esc(d.dateLong)}${d.trial ? '<span class="bk-tag">ระยะทดลองใช้ระบบ</span>' : ''}</p>` +
    section('ข้อมูลผู้รายงาน') + info +
    section('รายงานการปฏิบัติหน้าที่ / เหตุการณ์สำคัญ / ปัญหาและข้อเสนอแนะ') + `<div class="bk-body bk-fit">${reports}</div>` +
    section('ภาพถ่ายการปฏิบัติงาน') + `<div class="bk-pharea">${photoArea(book, d, i)}</div>` +
    foot(n, total, showTotal) + '</div></section>';
}

// ทั้งเล่ม: หน้าสรุป (1 หน้าขึ้นไป) แล้วหน้ารายวันละหน้า · วัน i อยู่หน้า summaryPages + i + 1
export function renderBook(book) {
  const cols = book.columns || [], rows = book.rows || [], days = book.days || [];
  const chunks = summaryChunks(rows.length);
  const summaryPages = chunks.length, totalPages = summaryPages + days.length;
  const pageOf = {};
  days.forEach((d, i) => { pageOf[d.date] = summaryPages + i + 1; });
  const showTotal = summaryPages > 1;
  let html = '', at = 0;
  chunks.forEach((len, i) => {
    html += summaryPage(book, cols, rows.slice(at, at + len), i, summaryPages, pageOf, totalPages);
    at += len;
  });
  days.forEach((d, i) => { html += dayPage(book, d, i, summaryPages + i + 1, totalPages, showTotal); });
  return { html, summaryPages, totalPages };
}
