// แบบสรุปผลการปฏิบัติหน้าที่ครูเวรประจำวัน: วาด HTML หน้าละ 1 วัน (A4) · ฟังก์ชันล้วน ทดสอบใน Node ได้
export function esc(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const TH_DIGITS = '๐๑๒๓๔๕๖๗๘๙';
export function thaiNum(s) { return String(s).replace(/[0-9]/g, (d) => TH_DIGITS[Number(d)]); }

const TICK = '✓';
const DOTS = '..................................';

// ข้อความเป็นท่อน: ตัดบรรทัดได้เฉพาะระหว่างท่อน (ชื่อคนไม่ถูกแยก)
function units(parts) {
  return parts.map((p) => `<span class="ds-u">${esc(p.trim())}</span>${/\s$/.test(p) ? ' ' : ''}`).join('<wbr>');
}

function row(r, i) {
  return `<tr><td class="ds-c">${thaiNum(i + 1)}</td><td class="ds-nm">${esc(r.name)}</td><td class="ds-c ds-nm">${esc(r.time)}</td><td class="ds-c">${esc(r.point)}</td>` +
    `<td class="ds-c ds-tk">${r.result === 'done' ? TICK : ''}</td><td class="ds-c ds-tk">${r.result === 'not' ? TICK : ''}</td>` +
    `<td class="ds-note">${r.noteParts ? units(r.noteParts) : esc(r.note)}</td></tr>`;
}

function signer(s) {
  return `<div class="ds-sig"><div>ลงชื่อ ${DOTS}</div><div class="ds-nm">(${s.name ? esc(s.name) : DOTS})</div><div>${units(String(s.title).split(/(?=กลุ่ม)/))}</div></div>`;
}

export function renderDay(day, org) {
  return `<section class="ds-page"><div class="ds-in">` +
    `<h1 class="ds-ttl">${esc(day.title)}</h1>` +
    `<p class="ds-org">${esc(org)}</p>` +
    `<p class="ds-date">${esc(thaiNum(day.dateLong))}</p>` +
    `<table class="ds-t"><colgroup><col class="w1"><col class="w2"><col class="w3"><col class="w4"><col class="w5"><col class="w6"><col class="w7"></colgroup>` +
    `<thead><tr><th rowspan="2">ลำดับที่</th><th rowspan="2">ชื่อ - สกุล</th><th rowspan="2">เวลา</th><th rowspan="2">จุดเวร</th><th colspan="2">ผลการปฏิบัติ</th><th rowspan="2">หมายเหตุ</th></tr>` +
    `<tr><th>ปฏิบัติ</th><th>ไม่ปฏิบัติ</th></tr></thead>` +
    `<tbody>${day.rows.map(row).join('')}</tbody></table>` +
    `<div class="ds-sigs">${(day.signers || []).map(signer).join('')}</div>` +
    `</div></section>`;
}

export function renderSheets(res) {
  if (!res.days || !res.days.length) return '<p class="ds-empty">สัปดาห์นี้ยังไม่มีวันเวรที่ผ่านมา</p>';
  return res.days.map((d) => renderDay(d, res.org)).join('');
}

export const PRINT_HINT = 'ใช้ Chrome บนคอมพิวเตอร์ · กระดาษ A4 · ระยะขอบ: ไม่มี · หัวกระดาษและท้ายกระดาษ: ปิด';

export function renderBar(res) {
  const opts = (res.weeks || []).map((w) => `<option value="${esc(w.monday)}"${w.monday === res.week ? ' selected' : ''}>สัปดาห์ ${esc(w.label)}</option>`).join('');
  return `<div class="bk-bar"><div class="bk-bar-in">` +
    `<select data-ds="week" aria-label="สัปดาห์">${opts}</select>` +
    `<button type="button" class="bk-print" data-ds="print"${res.days && res.days.length ? '' : ' disabled'}>พิมพ์ / บันทึก PDF</button>` +
    `<span class="bk-stat">${(res.days || []).length} วัน</span>` +
    `<span class="bk-at">ข้อมูลถึงเวลา ${esc(res.generatedAt)}</span></div>` +
    `<p class="bk-hint">${PRINT_HINT}</p></div>`;
}
