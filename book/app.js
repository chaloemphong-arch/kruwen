// ตัวควบคุมหน้าเล่มรายงานประจำเดือน (?v=book): โหลด book → วาดหน้า A4 → โหลดรูปทีละ 3 → จัดรูป → ย่อตัวอักษรหน้าที่ล้น
// เปิดจาก web/js/app.js start() · อ่านอย่างเดียว · โค้ดที่แตะ document/window อยู่ในฟังก์ชันเท่านั้น (import ใน Node ได้)
import { call, setIdentity, setTransport } from '../js/api.js';
import { mockScenario, queryParam } from '../js/liff.js';
import * as V from '../js/screens.js';
import { renderBook, photoLayout, esc } from './view.js';
import { bookMockTransport } from './mock.js';

const PT = 4 / 3; // px ต่อ pt
const MIN_PT = 8; // ย่อตัวอักษรได้ต่ำสุด
const STEP_PT = 0.5;
const MIN_PHOTO_PT = 60; // รูปเตี้ยสุด (พื้นที่เหลือน้อยมาก)
const PARALLEL = 3;
const FAIL_ASPECT = 0.75;

export const PRINT_HINT = 'ใช้ Chrome บนคอมพิวเตอร์ · กระดาษ A4 · ระยะขอบ: ไม่มี · หัวกระดาษและท้ายกระดาษ: ปิด · กราฟิกพื้นหลัง: เปิด';
const MON_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

// '2026-12' → 'ธันวาคม 2569'
export function monthLabel(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
  return m ? MON_FULL[Number(m[2]) - 1] + ' ' + (Number(m[1]) + 543) : String(ym || '');
}

// หน้าเดิม เดือนอื่น (โหมดทดลองส่ง mock ต่อ)
export function bookUrl(pathname, month, mock) {
  return pathname + '?v=book' + (month ? '&month=' + encodeURIComponent(month) : '') +
    (mock !== null && mock !== undefined ? '&mock=' + encodeURIComponent(mock || '1') : '');
}

export function statusText(done, total) { return total ? 'โหลดรูป ' + done + '/' + total : ''; }

// แถบบนจอ (ไม่พิมพ์): เลือกเดือน · ปุ่มพิมพ์ (กดได้เมื่อรูปครบ) · สถานะโหลดรูป · เวลาข้อมูล · วิธีตั้งค่าพิมพ์
export function renderBar(book, total) {
  const months = (book.months || []).slice();
  if (book.month && months.indexOf(book.month) < 0) months.push(book.month);
  const opts = months.map((m) => `<option value="${esc(m)}"${m === book.month ? ' selected' : ''}>${esc(monthLabel(m))}</option>`).join('');
  return `<div class="bk-bar"><div class="bk-bar-in">` +
    `<select class="bk-month" data-bk="month" aria-label="เดือน">${opts}</select>` +
    `<button type="button" class="bk-print" data-bk="print"${total ? ' disabled' : ''}>พิมพ์ / บันทึก PDF</button>` +
    `<span class="bk-stat" data-bk="status">${statusText(0, total)}</span>` +
    `<span class="bk-at">ข้อมูลถึงเวลา ${esc(book.generatedAt)}</span></div>` +
    `<p class="bk-hint">${PRINT_HINT}</p></div>`;
}

const S = { mock: null, total: 0, done: 0 };
const root = () => document.getElementById('app');
const $bk = (name) => root().querySelector('[data-bk="' + name + '"]');

function message(text) { root().innerHTML = V.error({ message: text }); }

export async function startBook(identity) {
  try { document.title = 'เล่มรายงานประจำเดือน'; } catch (e) { /* ไม่เป็นไร */ }
  S.mock = mockScenario(location.search);
  if (S.mock !== null) {
    setTransport(bookMockTransport(S.mock));
    setIdentity({});
  } else if (identity && identity.idToken) {
    setIdentity({ idToken: identity.idToken });
  } else {
    return message('ต้องเข้าสู่ระบบ LINE');
  }
  root().innerHTML = V.loading({ title: 'กำลังโหลดเล่มรายงาน' });
  const month = queryParam(location.search, 'month') || '';
  const res = await call('book', month ? { month } : {}, { retries: 3 });
  if (!res || !res.ok) return message((res && res.message) || 'ระบบขัดข้อง ให้ปิดหน้านี้แล้วเปิดใหม่');
  return mount(res);
}

async function mount(book) {
  const { html } = renderBook(book);
  S.total = (html.match(/<figure class="bk-fig" data-cid=/g) || []).length;
  S.done = 0;
  root().innerHTML = `<div class="bk">${renderBar(book, S.total)}${html}</div>`;
  $bk('month').addEventListener('change', (e) => location.assign(bookUrl(location.pathname, e.target.value, S.mock)));
  $bk('print').addEventListener('click', () => window.print());
  const areas = Array.from(root().querySelectorAll('.bk-photos'));
  areas.forEach((a) => a.classList.add('bk-wait')); // ยังไม่จัดรูป: ไม่กินที่ ไม่ทำให้หน้าดูล้น
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* ใช้ฟอนต์สำรอง */ }
  Array.from(root().querySelectorAll('.bk-page')).forEach((p) => { fitReps(p); fitPage(p); });
  const figs = Array.from(root().querySelectorAll('figure.bk-fig[data-cid]'));
  let next = 0;
  const worker = async () => {
    while (next < figs.length) {
      const f = figs[next++];
      try { await loadPhoto(f); } catch (e) { /* รูปนี้พัง: ข้ามไป */ }
      try { settled(f); } catch (e) { S.done = Math.max(S.done, 0); }
      if (S.done >= S.total) $bk('print').disabled = false;
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, figs.length) }, worker));
  $bk('print').disabled = false;
}

async function loadPhoto(fig) {
  let r = null;
  try { r = await call('bookPhoto', { checkinId: fig.dataset.cid }, { retries: 2 }); } catch (e) { r = null; }
  if (r && r.ok && r.base64) {
    const img = new Image();
    img.alt = fig.dataset.label || '';
    const ok = await new Promise((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = 'data:' + (r.mime || 'image/jpeg') + ';base64,' + r.base64;
    });
    if (ok && img.naturalWidth && img.naturalHeight) {
      fig.dataset.aspect = String(img.naturalWidth / img.naturalHeight);
      fig.insertBefore(img, fig.firstChild);
      return;
    }
  }
  const box = document.createElement('div');
  box.className = 'bk-fail';
  box.textContent = 'โหลดรูปไม่ได้';
  fig.dataset.aspect = String(FAIL_ASPECT);
  fig.insertBefore(box, fig.firstChild);
}

function settled(fig) {
  S.done++;
  $bk('status').textContent = statusText(S.done, S.total);
  const area = fig.closest('.bk-photos');
  if (area && ready(area)) {
    area.classList.remove('bk-wait');
    layoutDay(area);
    fitPage(area.closest('.bk-page'));
  }
  if (S.done >= S.total) $bk('print').disabled = false;
}

const figsOf = (area) => Array.from(area.querySelectorAll('figure.bk-fig'));
const ready = (area) => figsOf(area).every((f) => f.dataset.aspect);

// จัดรูปของวันเป็นแถว (photoLayout) ให้พอดีพื้นที่ว่างของหน้า: ทุกรูปสูง h กว้าง h × สัดส่วน
function layoutDay(area) {
  const box = area.parentElement; // .bk-pharea
  const miss = box.querySelector('.bk-miss');
  const missH = miss ? miss.getBoundingClientRect().height + parseFloat(getComputedStyle(miss).marginTop || '0') : 0;
  const figs = figsOf(area);
  const aspects = figs.map((f) => Number(f.dataset.aspect) || FAIL_ASPECT);
  const lay = photoLayout(aspects, { availW: box.clientWidth, budgetH: box.clientHeight - missH, gap: 8 * PT, label: 16 * PT, maxH: 230 * PT });
  const h = Math.max(lay.h, MIN_PHOTO_PT * PT);
  area.textContent = '';
  lay.rows.forEach((row) => {
    const div = document.createElement('div');
    div.className = 'bk-prow';
    row.forEach((i) => {
      const f = figs[i], w = h * aspects[i], media = f.firstElementChild;
      if (media && media.tagName !== 'FIGCAPTION') { media.style.width = w + 'px'; media.style.height = h + 'px'; }
      f.style.width = w + 'px';
      div.appendChild(f);
    });
    area.appendChild(div);
  });
}

function shrink(el) {
  const pt = Math.round(parseFloat(getComputedStyle(el).fontSize) * 0.75 * 2) / 2;
  if (!(pt > MIN_PT)) return false;
  el.style.fontSize = Math.max(MIN_PT, pt - STEP_PT) + 'pt';
  return true;
}

function overflows(page) {
  if (page.scrollHeight > page.clientHeight + 1) return true;
  const area = page.querySelector('.bk-photos:not(.bk-wait)');
  if (!area) return false;
  const box = area.parentElement, miss = box.querySelector('.bk-miss');
  return area.offsetHeight + (miss ? miss.offsetHeight : 0) > box.clientHeight + 1;
}

// หน้าล้น: ย่อ .bk-fit ทีละ 0.5pt (ไม่ต่ำกว่า 8pt) แล้วจัดรูปใหม่ตามพื้นที่ที่ได้คืน
function fitPage(page) {
  if (!page) return;
  for (let i = 0; i < 40 && overflows(page); i++) {
    const fits = Array.from(page.querySelectorAll('.bk-fit'));
    if (!fits.map(shrink).some(Boolean)) break;
    const area = page.querySelector('.bk-photos:not(.bk-wait)');
    if (area) layoutDay(area);
  }
}

// ชื่อผู้รายงานยาวในตารางสรุป: อยู่บรรทัดเดียวเสมอ ถ้าล้นช่องหรือดันตารางเกินหน้า ย่อทีละ 0.5pt
function fitReps(page) {
  const table = page.querySelector('.bk-t');
  if (!table) return;
  const cells = Array.from(table.querySelectorAll('td.bk-rep'));
  const wrap = table.parentElement, cs = getComputedStyle(wrap);
  const roomW = wrap.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
  for (let i = 0; i < 40 && cells.length; i++) {
    let targets = cells.filter((c) => c.scrollWidth > c.clientWidth + 1);
    if (!targets.length && table.offsetWidth > roomW + 1) {
      const widest = Math.max(...cells.map((c) => c.scrollWidth));
      targets = cells.filter((c) => c.scrollWidth >= widest - 1);
    }
    if (!targets.length || !targets.map(shrink).some(Boolean)) break;
  }
}
