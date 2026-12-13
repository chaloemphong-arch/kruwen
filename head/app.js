// ตัวควบคุมหน้าหัวหน้าเวร (?v=head): กติกาเดียว แตะแถว → เลือกสถานะ
// เปิดจาก web/js/app.js start() · โค้ดที่แตะ document/window อยู่ในฟังก์ชันเท่านั้น
import { call, setIdentity, setTransport } from '../js/api.js';
import { mockScenario, queryParam } from '../js/liff.js';
import { storageKey } from '../config.js';
import { withTitle, setAddKru, setHeadWord, headWord } from '../js/names.js';
import { renderPage, renderRow, renderSheet, renderToast, renderMessage, renderCalendar, mergeNeedsKeys, defaultTab, clampTab, renderHeadCam, renderHeadPreview, needsEvidence } from './view.js';
import { openLiveCamera, capture, stop as stopCamera } from '../js/camera.js';
import { headMockTransport } from './mock.js';

const UNDO_MS = 4000; // แถบที่มีปุ่มเลิกทำ
const HINT_MS = 3000; // แถบแจ้งเหตุผลที่ปุ่มกดไม่ได้ (ยังไม่ถึงเวลา / ล็อก)
const TOAST_MS = 8000;
const REFRESH_MS = 60000;
const AUTH_KEY = storageKey('head.authReload');
const AUTH_RELOAD_GAP_MS = 120000;

// seq = รุ่นของจอ (ผลรีเฟรชที่ออกก่อนรุ่นนี้ทิ้ง) · req/appliedReq = ลำดับคำขอบันทึก/เลิกทำ (ผลที่ตอบช้ากว่าไม่ทับผลใหม่)
const H = {
  view: null, tab: null, canPreview: false, previewDate: '', filter: 'all', saving: {}, full: {}, fullFail: {},
  needsKeys: null, seq: 0, req: 0, appliedReq: 0, stale: false,
  sheetKey: null, leaveOpen: false, dates: [], today: '', calMonth: null, toast: null, toastTimer: null, pending: 0, mock: null, showLate: false
};

// โทเคน LINE หมดอายุ (หน้าเปิดค้างนาน) → โหลดหน้าใหม่ได้ครั้งเดียวต่อช่วง กันวนโหลดไม่รู้จบ
export function authReloadAllowed(last, now, gapMs = AUTH_RELOAD_GAP_MS) {
  const t = Number(last);
  if (last === null || last === undefined || last === '' || !Number.isFinite(t)) return true;
  return now - t >= gapMs || now < t;
}

// คำว่า "สาย" ในใบเช็ค: 20 พ.ย. 2569 ไม่แสดงให้ใครเลย (แอดมินด้วย) เห็นแค่เวลา · เรื่องสายไว้ในรายงานสรุปทีหลัง
export function lateVisible() { return false; }

const $ = (id) => document.getElementById(id);
const root = () => $('app');

function allRows() { return H.view ? (H.view.sessions || []).flatMap((s) => s.rows) : []; }
function rowByKey(key) { return allRows().find((r) => r.key === key) || null; }
function rowEl(key) { return Array.from(document.querySelectorAll('[data-act="row"]')).find((el) => el.dataset.key === key) || null; }
function ui() { return { filter: H.filter, needsKeys: H.needsKeys, saving: H.saving, stale: H.stale, showLate: H.showLate, tab: H.tab }; }

// ลิงก์ "เวรของฉัน" = หน้าเดิมไม่มี ?v (โหมดทดลองไปหน้า mock=my)
// ใบเช็คทดลอง (?v=head&try=1): ทุกคำขอของใบเช็คส่ง try:true
export function tryBody(on, body) { return on ? Object.assign({ try: true }, body) : body; }
function hcall(action, body, opts) { return call(action, tryBody(H.try, body), opts); }

function myDutyHref() { return location.pathname + (H.mock !== null ? '?mock=my' : ''); }

function showMessage(title, text, withLink) {
  if (CAM.on) leaveCamera();
  closeSheet(false);
  root().innerHTML = renderMessage(title, text, withLink ? { href: myDutyHref(), label: 'ไปหน้าเวรปฏิบัติหน้าที่ประจำวัน' } : null);
}

function showError(res) {
  const code = res && res.code;
  if (code === 'not_head') return showMessage('เปิดใบเช็คไม่ได้', res.message, true);
  if (code === 'not_bound') return showMessage('ยังไม่ได้เลือกชื่อ', res.message, true);
  if (code === 'auth') return showMessage('ยืนยันตัวตนไม่สำเร็จ', res.message, false);
  if (code === 'network') return showMessage('ยังโหลดไม่สำเร็จ', 'สัญญาณอินเทอร์เน็ตไม่พอ ให้ปิดหน้านี้แล้วเปิดใหม่เมื่อมีสัญญาณ', false);
  return showMessage('เกิดข้อผิดพลาด', (res && res.message) || 'ระบบขัดข้อง ให้ปิดหน้านี้แล้วเปิดใหม่', false);
}

function reloadForAuth(res) {
  let ok = false;
  try {
    ok = authReloadAllowed(sessionStorage.getItem(AUTH_KEY), Date.now());
    if (ok) sessionStorage.setItem(AUTH_KEY, String(Date.now()));
  } catch (e) {
    ok = false; // จำไม่ได้ว่าเพิ่งโหลดใหม่ → ไม่โหลดเอง (กันวน)
  }
  if (ok) return location.reload();
  showError(res);
}

function showLoading(text) {
  root().innerHTML = '<div class="pad mid center"><div class="spin" aria-hidden="true"></div><p class="loadtxt">' + text + '</p></div>';
}

// ---------- วาด ----------
function mountShell() {
  root().innerHTML = '<div id="hpage"></div><div id="hsheet" class="sheetwrap" hidden></div><div id="hcal" class="sheetwrap" hidden></div><div id="htoast" class="toastwrap" aria-live="polite"></div>';
}

function drawPage() {
  if (!$('hpage')) mountShell();
  $('hpage').innerHTML = renderPage(H.view, ui());
  syncPager(false);
}

// ---------- แท็บช่วงเวร (แตะหรือปัดซ้าย-ขวา) ----------
const pagerEl = () => $('hpager');
function panelCount() { const p = pagerEl(); return p ? p.querySelectorAll('.panel').length : 0; }

// ความสูงของ pager = ความสูงของช่วงที่เลือก (ช่วงอื่นสูงกว่าก็ไม่ดันหน้ายาว)
function syncHeight() {
  const p = pagerEl();
  if (!p || H.tab === null) return;
  const panel = p.querySelector('.panel[data-i="' + H.tab + '"]');
  if (panel) p.style.height = panel.offsetHeight + 'px';
}

// วาดหน้าใหม่แล้ว: เลื่อน pager ไปช่วงที่เลือกทันที (ไม่มีแอนิเมชัน) + ตั้งความสูง
function syncPager(smooth) {
  const p = pagerEl();
  if (!p || H.tab === null) return;
  const left = H.tab * p.clientWidth;
  // ผู้ใช้ตั้งลดการเคลื่อนไหว → เลื่อนทันทีไม่มีแอนิเมชัน
  const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (smooth && !reduce && p.scrollTo) p.scrollTo({ left, behavior: 'smooth' }); else p.scrollLeft = left;
  syncHeight();
}

// เลือกช่วง i: ปรับแท็บ (aria-selected/tabIndex) แล้วเลื่อน pager · smooth=false = มาจากการปัด ไม่ต้องเลื่อนซ้ำ
function selectTab(i, smooth) {
  const n = panelCount();
  if (!n || !Number.isInteger(i)) return;
  i = Math.max(0, Math.min(n - 1, i));
  H.tab = i;
  document.querySelectorAll('.stab').forEach((b) => {
    const on = Number(b.dataset.i) === i;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  if (smooth) { syncPager(true); window.scrollTo(0, 0); } else syncHeight();
}

let swipeTimer = null;
function onPagerScroll(e) {
  const p = pagerEl();
  if (!p || e.target !== p) return;
  clearTimeout(swipeTimer);
  swipeTimer = setTimeout(() => {
    const q = pagerEl();
    if (!q || !q.clientWidth) return;
    const i = Math.round(q.scrollLeft / q.clientWidth);
    if (i !== H.tab) selectTab(i, false);
  }, 60);
}

// แทนเฉพาะแถวนั้น ไม่วาดทั้งหน้า (คงตำแหน่งเลื่อนและโฟกัส)
function drawRow(key) {
  const row = rowByKey(key), el = rowEl(key);
  if (!row || !el) return;
  const focused = document.activeElement === el;
  const tmp = document.createElement('div');
  tmp.innerHTML = renderRow(row, ui());
  const fresh = tmp.firstElementChild;
  el.replaceWith(fresh);
  syncHeight();
  if (focused) fresh.focus({ preventScroll: true });
}

// ---------- รูป ----------
function dataUrl(r) { return r && r.ok && /^image\//.test(String(r.mime)) && r.base64 ? 'data:' + r.mime + ';base64,' + r.base64 : ''; }

// รูปในแผ่น: แถว notfound ที่มีรูปหลักฐานโหลดรูปหลักฐาน (which:'evidence') แทนรูปตอนสแกน · คีย์แคชแยกกัน
export function sheetPhotoKey(row) {
  if (row && row.evidence && row.evidence.checkinId) return { id: row.evidence.checkinId, cache: 'e:' + row.evidence.checkinId, which: 'evidence' };
  if (row && row.photo && row.photo.checkinId) return { id: row.photo.checkinId, cache: row.photo.checkinId, which: '' };
  return null;
}

// ล้างแคชรูปหลักฐานของแถวที่ไม่มีหลักฐานแล้ว (เช่น คืนค่า/เลิกทำ) · กันรูปเก่าโผล่เมื่อ ✗ ครั้งใหม่
export function pruneEvidenceCache(full, fail, view) {
  const keep = {};
  ((view && view.sessions) || []).forEach((s) => (s.rows || []).forEach((r) => {
    if (r && r.evidence && r.evidence.checkinId) keep['e:' + r.evidence.checkinId] = true;
  }));
  [full, fail].forEach((m) => Object.keys(m).forEach((k) => { if (k.slice(0, 2) === 'e:' && !keep[k]) delete m[k]; }));
}

async function loadFull(row) {
  const k = sheetPhotoKey(row);
  if (!k) return;
  const id = k.cache;
  if (H.full[id]) return;
  const body = { checkinId: k.id, size: 'full' };
  if (k.which) body.which = k.which;
  const url = dataUrl(await hcall('headPhoto', body, { retries: 1 }));
  if (!url) {
    H.fullFail[id] = true;
    if (H.sheetKey === row.key) drawSheet(false);
    return;
  }
  H.full[id] = url;
  if (H.sheetKey === row.key) drawSheet(false);
}

// ---------- ปฏิทินเลือกวัน ----------
function drawCal() {
  const box = $('hcal');
  if (!box || !H.view || !H.calMonth) return;
  box.innerHTML = renderCalendar(H.calMonth, H.dates, H.today || (H.view.isToday ? H.view.date : ''), H.view.date);
  box.hidden = false;
}

function openCal() {
  if (!H.view || H.sheetKey) return;
  H.calMonth = String(H.view.date).slice(0, 7);
  document.body.style.overflow = 'hidden';
  drawCal();
  const first = $('hcal').querySelector('.d.sel') || $('hcal').querySelector('.shclose');
  if (first) first.focus({ preventScroll: true });
}

function closeCal(refocus = true) {
  H.calMonth = null;
  document.body.style.overflow = '';
  const box = $('hcal');
  if (box) { box.hidden = true; box.innerHTML = ''; }
  if (refocus) { const el = document.querySelector('.dl[data-act="cal"]'); if (el) el.focus({ preventScroll: true }); }
}

// ---------- แผ่นเลือกสถานะ ----------
function drawSheet(focus) {
  const row = rowByKey(H.sheetKey);
  if (!row) return closeSheet(false);
  const box = $('hsheet');
  const k = sheetPhotoKey(row);
  const id = k ? k.cache : null;
  box.innerHTML = renderSheet(row, { full: id ? H.full[id] : '', failed: id ? !!H.fullFail[id] : false, leaveOpen: H.leaveOpen });
  box.hidden = false;
  if (focus) {
    const first = box.querySelector('.rnd[data-act="opt"],.rnd[data-act="leaveOpen"]') || box.querySelector('.shclose');
    if (first) first.focus();
  }
}

function openSheet(key) {
  const row = rowByKey(key);
  if (!row || H.saving[key]) return;
  H.sheetKey = key;
  H.leaveOpen = false;
  const pk = sheetPhotoKey(row);
  if (pk) delete H.fullFail[pk.cache]; // เปิดใหม่ = ลองโหลดรูปอีกครั้ง
  document.body.style.overflow = 'hidden';
  drawSheet(true);
  if (pk) loadFull(row);
}

function closeSheet(refocus = true) {
  const key = H.sheetKey;
  H.sheetKey = null;
  document.body.style.overflow = '';
  const box = $('hsheet');
  if (box) { box.hidden = true; box.innerHTML = ''; }
  if (refocus && key) { const el = rowEl(key); if (el) el.focus({ preventScroll: true }); }
}

// ---------- แถบแจ้งผล + เลิกทำ ----------
// undo = { token, key, prev }: ปุ่มเลิกทำ (prev = ป้ายของแถวก่อนเลือก ใช้ขึ้นทันทีตอนแตะเลิกทำ)
// sticky = ค้างไว้จนกว่าผลบันทึกจะมา (ยังไม่มีปุ่มเลิกทำ ยังไม่นับเวลา)
// kind: 'time' | 'lock' = แจ้งเหตุผลที่กดไม่ได้ (ไอคอน + ขึ้นสั้นกว่า)
function showToast(text, undo, sticky, kind) {
  clearTimeout(H.toastTimer);
  H.toast = text ? { text, undo: !!(undo && undo.token), undoInfo: undo && undo.token ? undo : null, kind: kind || '' } : null;
  const box = $('htoast');
  if (box) box.innerHTML = renderToast(H.toast);
  if (H.toast && !sticky) H.toastTimer = setTimeout(() => showToast(null), H.toast.undo ? UNDO_MS : kind ? HINT_MS : TOAST_MS);
}

// fromServer = รีเฟรชจากหลังบ้าน (ไม่ใช่ผลการบันทึกของหัวหน้าเวรเอง): ตัวกรองต้องดูเพิ่มแถวที่เพิ่งต้องดู
function applyView(view, fromServer) {
  H.seq++;
  H.view = view;
  pruneEvidenceCache(H.full, H.fullFail, view);
  if (fromServer && H.filter === 'needs') H.needsKeys = mergeNeedsKeys(H.needsKeys, view);
  if (H.sheetKey && !rowByKey(H.sheetKey)) closeSheet(false);
  H.tab = H.tab === null ? defaultTab(view) : clampTab(H.tab, view);
  drawPage();
}

// เลือกสถานะ: ปิดแผ่นทันที แถวขึ้นป้ายที่จะได้ (option.next จากหลังบ้าน) + "กำลังบันทึก…" ทันที
// สำเร็จ = ใช้ view จากหลังบ้าน แล้วแถบแจ้งผลได้ปุ่มเลิกทำ · ไม่สำเร็จ = แถวกลับเป็นเดิม (หรือ view ที่หลังบ้านส่งมา)
// ไม่ลองซ้ำเอง (กันเขียนซ้อน) · แถวที่กำลังบันทึกแตะเปิดไม่ได้ (openSheet)
// leaveType: ประเภทลาของปุ่มที่แตะ (มีเมื่อ Settings leave_types มีค่า เช่น ลากิจ/ลาป่วย/กิจกรรม)
async function choose(action, leaveType = '') {
  const row = rowByKey(H.sheetKey);
  if (!row || !action) return;
  const opt = (row.options || []).find((o) => o.action === action && (o.leaveType || '') === leaveType);
  if (opt && opt.disabled && !opt.current && opt.hint) return showToast(opt.hint, null, false, opt.hintKind);
  if (!opt || opt.disabled) return;
  if (needsEvidence(row, action)) return startEvidence(row, opt, leaveType);
  return commit(row, opt, action, leaveType, null);
}

async function commit(row, opt, action, leaveType, photo) {
  closeSheet();
  showToast(withTitle(row.name) + ': ' + (action === 'head' && opt.next && opt.next.text ? String(opt.next.text).replace(/^✓\s*/, '') : action === 'head' ? headWord() + 'เช็ค' : opt.label), null, true);
  const res = await save(row.key, opt.next, 'headSet', {
    date: H.view.date, dutyCode: row.dutyCode, teacherId: row.teacherId, setAction: action, leaveType, expectSig: row.sig, ...(photo ? { photo } : {})
  });
  if (!res) return;
  showToast(res.ok ? res.toast : res.message, res.ok ? { token: res.undoToken, key: row.key, prev: row.pill } : null);
  if (res.code === 'locked') refresh(true);
}

// ---------- กล้องหลักฐาน (✗ ที่แถวที่สแกนแล้ว) ----------
// เปิดกล้องสด: ล้มเหลว (ไม่มีกล้อง/ไม่ได้สิทธิ์/ error) = { ok:false, message } ไม่บันทึกอะไร · open ฉีดเข้ามาเพื่อเทสต์
export async function openEvidenceCamera(video, open = openLiveCamera) {
  try {
    const stream = await open(video, 'environment');
    return stream ? { ok: true } : { ok: false, message: 'เปิดกล้องไม่ได้' };
  } catch (e) {
    return { ok: false, message: 'เปิดกล้องไม่ได้' };
  }
}

const CAM = { on: false, row: null, opt: null, leaveType: '', img: '', sending: false };
const camBox = () => $('hcam');

function leaveCamera(msg) {
  stopCamera();
  CAM.on = false; CAM.row = null; CAM.opt = null; CAM.img = ''; CAM.sending = false;
  const box = camBox();
  if (box) box.remove();
  if (!H.sheetKey && !H.calMonth) document.body.style.overflow = '';
  if (msg) showToast(msg);
}

async function liveView() {
  const box = camBox();
  if (!box) return;
  CAM.img = '';
  box.innerHTML = renderHeadCam();
  const r = await openEvidenceCamera($('hvideo'));
  if (!CAM.on || camBox() !== box) { stopCamera(); return; } // ยกเลิกระหว่างรอกล้อง
  if (!r.ok) leaveCamera(r.message);
}

function startEvidence(row, opt, leaveType) {
  closeSheet(false);
  showToast(null);
  CAM.on = true; CAM.row = row; CAM.opt = opt; CAM.leaveType = leaveType;
  const box = document.createElement('div');
  box.id = 'hcam';
  box.className = 'camlayer';
  root().appendChild(box);
  document.body.style.overflow = 'hidden';
  return liveView();
}

function shoot() {
  const video = $('hvideo');
  const b64 = video ? capture(video) : null;
  if (!b64) return; // ยังไม่มีเฟรมแรก: ไม่ทำอะไร (เหมือนแอปครู)
  stopCamera(); // ได้รูปแล้ว ปิดกล้องทันที (ถ่ายใหม่ = เปิดใหม่)
  CAM.img = 'data:image/jpeg;base64,' + b64;
  camBox().innerHTML = renderHeadPreview(CAM.img, false);
}

async function useEvidence() {
  if (!CAM.on || !CAM.img || CAM.sending) return;
  const { row, opt, leaveType } = CAM;
  const base64 = CAM.img.split(',')[1];
  leaveCamera(); // ปิดชั้นกล้อง แถวขึ้นป้าย "กำลังบันทึก…" ตามกติกาเดิม
  await commit(row, opt, 'notfound', leaveType, { base64 });
}

// หน้าถูกซ่อน/ปิดระหว่างถ่าย → ปิดกล้องและชั้นกล้อง (ไม่บันทึก)
function onHidden() { if (CAM.on && !CAM.img) leaveCamera(); } // หน้าพรีวิว (กล้องปิดแล้ว) เก็บไว้ ไม่ให้รูปหาย

// บันทึก/เลิกทำหนึ่งครั้ง: แถว key ขึ้นป้าย next ระหว่างรอ · คืน res หรือ null เมื่อออกจากหน้า (auth/not_head/not_bound)
// H.saving ทับแถวไว้จนผลมา: รีเฟรชไม่วิ่งระหว่างนี้ (pending) และ drawPage/drawRow จากผลอื่นก็ยังวาดป้ายที่กำลังบันทึก
async function save(key, next, action, body) {
  H.seq++;
  const req = ++H.req;
  H.saving[key] = { next: next || null };
  H.pending++;
  drawRow(key);
  const res = await hcall(action, body, { retries: 0 });
  H.pending--;
  delete H.saving[key];
  if (res.code === 'auth') { reloadForAuth(res); return null; }
  if (res.code === 'not_head' || res.code === 'not_bound') { showError(res); return null; }
  if (!takeView(req, res.view)) drawRow(key);
  return res;
}

// ผลบันทึก/เลิกทำ: ใช้ view เฉพาะเมื่อคำขอนี้ใหม่กว่าผลที่ใช้ไปแล้ว · ผลเก่าที่มาช้าไม่ทับ (ขอข้อมูลล่าสุดแทนเมื่อว่าง)
function takeView(req, view) {
  if (!view) return false;
  if (req > H.appliedReq) {
    H.appliedReq = req;
    applyView(view);
    return true;
  }
  if (H.pending === 0) refresh(true);
  return false;
}

// เลิกทำ: แถวขึ้นป้ายก่อนเลือกทันที + "กำลังบันทึก…" แล้วใช้ view จากหลังบ้าน · ไม่สำเร็จ = แถวกลับเป็นป้ายปัจจุบัน + แจ้ง
async function undo() {
  const u = H.toast && H.toast.undoInfo;
  if (!u || H.saving[u.key]) return;
  showToast(null);
  const res = await save(u.key, u.prev, 'headUndo', { undoToken: u.token });
  if (res) showToast(res.ok ? res.toast : res.message);
}

function setStale(on) {
  if (H.stale === on) return;
  H.stale = on;
  if (H.view) drawPage();
}

// รีเฟรชเงียบ ๆ เมื่อเปิดหน้าอยู่ ไม่มีแผ่นเปิด และไม่มีงานบันทึกค้าง
async function refresh(force) {
  const idle = () => !H.sheetKey && !H.calMonth && !CAM.on && H.pending === 0;
  if (!force && (document.visibilityState !== 'visible' || !idle())) return;
  // ผลรีเฟรชที่ออกไปก่อนการบันทึก/เลิกทำ/วาดใหม่ ทิ้งไป (กันข้อมูลเก่าทับผลที่ใหม่กว่า)
  const seq = H.seq;
  const res = await hcall('headView', H.previewDate ? { date: H.previewDate } : {}, { retries: 0 });
  if (res.code === 'auth') return reloadForAuth(res);
  if (res.code === 'network') return setStale(true);
  if (!res.ok) return;
  if (idle() && seq === H.seq) { H.stale = false; applyView(res, true); } else setStale(false);
}

// ---------- ปุ่มทั้งหมด ----------
const ACTIONS = {
  row: (d) => openSheet(d.key),
  close: () => closeSheet(),
  opt: (d) => choose(d.a, d.t || ''),
  // วงลาที่มีประเภทลา: แตะ = เปิด/ปิดรายการประเภท
  leaveOpen: () => { H.leaveOpen = !H.leaveOpen; drawSheet(false); },
  // วงที่กดไม่ได้แต่มีเหตุผล: ขึ้นแถบแจ้ง (ช่องที่ไม่มีตัวเลือกในแผ่นที่ล็อก ใช้ข้อความล็อกของตัวเลือกอื่น)
  hint: (d) => {
    const row = rowByKey(H.sheetKey);
    if (!row) return;
    const os = row.options || [];
    const o = os.find((x) => x.slot === d.s && x.hint) || os.find((x) => x.hintKind === 'lock' && x.hint);
    if (o) showToast(o.hint, null, false, o.hintKind);
  },
  // แตะ "เฉพาะที่ต้องดู" = ตรึงชุดแถวที่ต้องดูตอนนี้ไว้ (แตะซ้ำเพื่อคำนวณใหม่) · "ทั้งหมด" = เลิกตรึง
  filter: (d) => {
    H.filter = d.f === 'needs' ? 'needs' : 'all';
    H.needsKeys = H.filter === 'needs' ? allRows().filter((r) => r.needs).map((r) => r.key) : null;
    drawPage();
  },
  tab: (d) => selectTab(Number(d.i), true),
  undo: () => undo(),
  clearall: () => clearAll(),
  tryreset: () => tryReset(),
  // ลูกศร ‹ › เลื่อนวัน (วันที่มาจาก view.nav ของหลังบ้าน) · กลับวันนี้ = ไม่ส่งวันที่
  day: (d) => goDate(d.d),
  // แตะวันที่ = ปฏิทินวันเวร (กดได้เฉพาะวันในรายการ) · เลือกวัน = ปิดแล้วไปวันนั้น
  cal: () => openCal(),
  calMonth: (d) => { H.calMonth = d.m; drawCal(); },
  calDay: (d) => { closeCal(false); goDate(d.d); },
  calClose: () => closeCal(),
  hcShot: () => shoot(),
  hcCancel: () => leaveCamera(),
  hcRetake: () => { if (CAM.on) liveView(); },
  hcUse: () => useEvidence()
};

async function goDate(date) {
  if (H.pending > 0 || !H.view || (date && date === H.view.date)) return;
  const res = await hcall('headView', date ? { date } : {}, { retries: 1 });
  if (!res.ok) return showToast(res.message || 'เปิดไม่สำเร็จ ลองอีกครั้ง');
  H.previewDate = res.isToday ? '' : res.date; H.tab = null; H.filter = 'all'; H.needsKeys = null; H.stale = false;
  closeSheet(false);
  applyView(res, false);
  window.scrollTo(0, 0);
}

// แอดมิน (เมื่อเปิด allow_clear_all): ล้างสถานะทุกคนของวันนั้นครั้งเดียว · ไม่มีเลิกทำ จึงถามยืนยันก่อน
async function clearAll() {
  if (H.pending > 0 || !H.view) return;
  if (!window.confirm('ล้างสถานะทุกคน ให้กลับเป็นยังไม่สแกน?\nทำแล้วเลิกทำไม่ได้')) return;
  H.seq++;
  const req = ++H.req;
  H.pending++;
  showToast('กำลังล้างสถานะ…', null, true);
  const res = await hcall('headClearAll', { date: H.view.date, pointId: '' }, { retries: 0 });
  H.pending--;
  if (res.code === 'auth') return reloadForAuth(res);
  takeView(req, res.view);
  showToast(res.ok ? res.toast : res.message);
}

// แอดมิน: ล้างสถานะทดลองของทุกคน (รายชื่อคนเข้าร่วมยังอยู่) · ไม่มีเลิกทำ จึงถามยืนยันก่อน
async function tryReset() {
  if (H.pending > 0 || !H.view) return;
  if (!window.confirm('ล้างสถานะทดลองของทุกคน?')) return;
  H.seq++;
  const req = ++H.req;
  H.pending++;
  showToast('กำลังล้างสถานะ…', null, true);
  const res = await hcall('headClearAll', { date: H.view.date }, { retries: 0 });
  H.pending--;
  if (res.code === 'auth') return reloadForAuth(res);
  takeView(req, res.view);
  showToast(res.ok ? res.toast : res.message);
}

function bindEvents() {
  root().addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = ACTIONS[el.dataset.act];
    if (fn) fn(el.dataset);
  });
  // scroll ไม่ลอยขึ้น (bubble) จึงดักตอนจับ · pager ถูกวาดใหม่ได้ จึงผูกที่ root
  root().addEventListener('scroll', onPagerScroll, { capture: true, passive: true });
  root().addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && CAM.on) return leaveCamera();
    if (e.key === 'Escape' && H.calMonth) return closeCal();
    if (e.key === 'Escape' && H.sheetKey) return closeSheet();
    const st = e.target.closest && e.target.closest('.stab');
    if (st && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const i = Math.max(0, Math.min(panelCount() - 1, Number(st.dataset.i) + (e.key === 'ArrowRight' ? 1 : -1)));
      selectTab(i, true);
      const nb = document.querySelector('.stab[data-i="' + i + '"]');
      if (nb) nb.focus({ preventScroll: true });
      return;
    }
    const el = e.target.closest && e.target.closest('[data-act="row"]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openSheet(el.dataset.key); }
  });
}

export async function startHead(identity) {
  try { document.title = 'สถานะเวร'; } catch (e) { /* ไม่เป็นไร */ }
  bindEvents();
  try {
    let rt = null;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => syncPager(false), 100); });
  } catch (e) { /* ไม่เป็นไร */ }
  H.mock = mockScenario(location.search);
  H.try = queryParam(location.search, 'try') === '1';
  if (H.mock !== null) {
    setTransport(headMockTransport(H.mock || 'morning'));
    setIdentity({});
  } else if (identity && identity.idToken) {
    setIdentity({ idToken: identity.idToken });
  } else {
    return showMessage('ต้องเปิดจากแอป LINE', 'ใบเช็คต้องเปิดจากแอป LINE ให้ปิดหน้านี้แล้วเปิดลิงก์จาก LINE อีกครั้ง', false);
  }
  showLoading('กำลังเปิดใบเช็ค');
  const onRetry = (n) => showLoading('ยังโหลดไม่สำเร็จ กำลังลองใหม่ (ครั้งที่ ' + n + ')');
  // ใบเช็คทดลอง: คนเข้าร่วมไม่ใช่หัวหน้าเวร จึงไม่ถาม headHome (ไม่มีปฏิทิน/ดูล่วงหน้า)
  const home = H.try ? { ok: true, nameAddKru: true, headWord: '' } : await call('headHome', {}, { onRetry, retries: 5 });
  if (!home.ok) return showError(home);
  H.showLate = lateVisible(home);
  H.canPreview = !!home.isAdmin;
  H.dates = home.dates || [];
  H.today = home.today || '';
  setAddKru(home.nameAddKru);
  setHeadWord(home.headWord);
  // หัวหน้าเวร/รองฯ ที่ไม่ใช่วันของตัวเอง: หลังบ้านบอกวันเวรของตัวเองถัดไป (ลงลาล่วงหน้าได้)
  const first = home.firstDate && home.firstDate !== home.today ? { date: home.firstDate } : {};
  let view = await hcall('headView', first, { onRetry, retries: 5 });
  if (!view.ok) return showError(view);
  // วันนี้ไม่มีเวร (เช่น เสาร์อาทิตย์ หรือก่อนวันเริ่มใช้จริง) → แอดมินเห็นวันเวรถัดไปทันที
  if (H.canPreview && !(view.sessions || []).length && view.nav && view.nav.next) {
    const date = view.nav.next;
    const next = await hcall('headView', { date }, { onRetry, retries: 2 });
    if (next.ok && (next.sessions || []).length) { view = next; H.previewDate = date; }
  }
  mountShell();
  applyView(view);
  setInterval(() => refresh(false), REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') onHidden(); else refresh(false); });
  window.addEventListener('pagehide', onHidden);
}
