// หน้าจอของหน้าครูเวร: ทุกฟังก์ชันเป็นฟังก์ชันล้วน (state → HTML string) ไม่แตะ DOM
import { withTitle, firstWithTitle, headWord } from './names.js';
// หน้าตาและข้อความตามเดโม เดโมระบบครูเวร.html (V.*) ข้อมูลมาจากผล call() ของหลังบ้าน

// ฟังก์ชันที่ export แต่ไม่ใช่หน้าจอ
// kept for one release so an old cached app.js (which still calls V.header) keeps working
export const header = () => '';
export const HELPERS = ['header', 'pickSheet', 'confirmSheet', 'reportButton', 'firstName', 'placeFull', 'placeShort', 'relDay'];

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hmd = (hhmm) => esc(String(hhmm || '').replace(':', '.'));
const toMin = (hhmm) => { const p = String(hhmm || '0:0').split(':'); return Number(p[0]) * 60 + Number(p[1]); };
const kru = withTitle;
// ชื่อแรกของครู (ตัด "ครู" นำหน้า) และชื่อสถานที่ (เต็ม/สั้น) — ผู้เรียกต้อง esc เอง
export const firstName = firstWithTitle;
export const placeFull = (d) => (d && (d.title || d.point || d.code)) || '';
export const placeShort = (d) => (d && (d.short || d.point || d.code)) || '';
const kruFirst = (name) => withTitle(firstName(name));
const rng = (d) => `${hmd(d.start)}–${hmd(d.end)}`;
const TMON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const TMON_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const ymdParts = (ymd) => String(ymd).split('-').map(Number);
const dayMonth = (ymd) => { const [, m, d] = ymdParts(ymd); return d + ' ' + TMON[m - 1]; };

const ICON = {
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>',
  checkS: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  checkBig: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A96AA" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  chevL: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  chevR: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  users: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 010 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2"/></svg>',
  alert: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.2"/></svg>',
  cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  clock: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  lock: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
  wifi: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 9a14 14 0 0118 0M6.5 12.5a9 9 0 0111 0M10 16a4 4 0 014 0"/><path d="M4 4l16 16"/></svg>',
  swap: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
  flip: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9a8 8 0 0114-3l2 2M20 4v4h-4M20 15a8 8 0 01-14 3l-2-2M4 20v-4h4"/></svg>'
};

const dock = (inner) => `<div class="dock">${inner}</div>`;
const who = (name) => (kruFirst(name) ? kruFirst(name) + ' ' : 'มีคน');
const NOT_RECORDED = '<p class="ns">ยังไม่ได้บันทึกการลงเวลา</p>';
// หน้าข้อความกลางจอ: วงกลมไอคอน + หัวเรื่อง + บรรทัดข้อความ; foot เป็นลิงก์ (อยู่ใน .pad) หรือ dock (อยู่นอก .pad)
// title ถูก esc ในนี้; lines/foot เป็น HTML ที่ผู้เรียกประกอบและ esc ข้อมูลเองแล้ว
// หน้าตาเดียวกับหน้าหลังสแกน (6 ธ.ค.): พื้นเทา หัวขาว วงไอคอน + ข้อความ · การ์ดต่อท้าย · ปุ่มใน dock
// cards = การ์ดใต้หัว (HTML) · foot = dock (อยู่นอกส่วนเลื่อน) หรือการ์ดอื่น (ต่อท้าย cards)
function notice({ ring, icon, title, lines, cards, foot }) {
  const f = foot || '';
  const inDock = f.startsWith('<div class="dock"');
  return `<div class="ap"><div class="scroll"><header class="ahd nhd"><div class="ring ${ring}">${icon}</div><p class="nt bal">${esc(title)}</p>${lines || ''}</header>${cards || ''}${inDock ? '' : f}</div>${inDock ? f : ''}</div>`;
}
// หน้าแบบหัวเรื่อง + การ์ด (เลือกชื่อ / ข้อมูลที่ระบบเก็บ / รายงานเหตุการณ์)
const apPage = (title, body, foot, sub) => `<div class="ap"><div class="scroll"><header class="ahd"><p class="ttl">${title}</p>${sub || ''}</header>${body}</div>${foot || ''}</div>`;

export function loading(st = {}) {
  return `<div class="pad"><div class="mid"><div class="spin"></div><p class="loadtxt">${esc(st.title || 'กำลังโหลด')}</p></div></div>`;
}

export function welcome(st = {}) {
  // เข้าครั้งแรกทางลิงก์ในกลุ่ม: โทนเขียว + โล่ (สัญลักษณ์ระบบ หัว-ท้ายขั้นตอน · กลาง = คน+บวก) (.lgnw · 9 ธ.ค.)
  return notice({ ring: 'ok', icon: ICON2.shield, title: 'ยินดีต้อนรับ', lines: st.school ? `<p class="ns">${esc(st.school)}</p>` : '',
    foot: dock('<button class="btn pri" data-act="pickFromMy">เลือกชื่อของฉัน</button>') }).replace('<div class="ap">', '<div class="ap lgnw">');
}

export function searchResults(st = {}) {
  const q = String(st.query || '').trim();
  if (!q) return '';
  if (st.error) return `<p class="qmsg bad">${esc(st.error)}</p>`;
  if (!st.results) return '<p class="qmsg">กำลังค้นหา…</p>';
  if (!st.results.length) return '<p class="qmsg">ไม่พบชื่อนี้ แจ้งแอดมิน</p>';
  return st.results.map(nameRow).join('');
}

// mode: 'scan' (สแกนครั้งแรก) | 'my' (จากเวรของฉัน) | 'rename' (หลังลงเวร) | 'change' (เปลี่ยนชื่อก่อนลงเวรครั้งแรก)
export function pick(st) {
  const mode = st.mode, changing = mode === 'rename' || mode === 'change';
  const cands = mode === 'scan' ? (st.candidates || []) : [];
  const sug = cands.length ? `<div class="grp"><div class="sub pt">รายชื่อเวรจุดนี้</div>${cands.map(nameRow).join('')}</div>` : '';
  // ไม่มีชื่อในรายชื่อจุดนี้ (เช่น มาแทนเพื่อน): ค้นหาชื่อตัวเอง ผูกเสร็จแล้วระบบสแกนต่อและถามว่ามาแทนใครเอง
  const label = changing ? 'ค้นหาชื่อหรือนามสกุล'
    : cands.length ? 'ไม่มีชื่อในจุดนี้ เช่น มาแทนเพื่อน<br>ค้นหาชื่อของตัวเอง' : 'ค้นหาชื่อของตัวเอง';
  const search = `<div class="grp"><label class="sub" for="q">${label}</label>
  <div class="sbox"><input class="search" id="q" placeholder="เช่น สมชาย หรือ ใจดี" value="${esc(st.query)}" autocomplete="off"></div>
  <div id="qres">${searchResults(st)}</div></div>`;
  const pdpaLink = '<button class="sublink" data-act="pdpa">ข้อมูลที่ระบบเก็บ</button>';
  if (changing) return apPage('เปลี่ยนชื่อ', sug + search, dock('<button class="btn sec" data-act="cancelPick">ยกเลิก</button>'));
  // ครั้งแรก (แบบ 3 · 6 ธ.ค.): ไอคอนคน+บวก วงเขียว + บอกว่าเป็นการผูกชื่อกับระบบ + ป้ายเขียว "ทำครั้งเดียว"
  // มีรายชื่อจุดให้แตะ → "แตะชื่อ" · มาจากลิงก์ (ไม่มีรายชื่อ ต้องพิมพ์ค้นก่อน) → "ค้นหาชื่อ"
  const how = cands.length ? 'แตะชื่อของคุณ' : 'ค้นหาชื่อของคุณ';
  return `<div class="ap lgnp"><div class="scroll"><header class="ahd fhd"><div class="ring">${ICON2.userPlus}</div><p class="ttl">เข้าใช้งานครั้งแรก</p>
  <p class="s">${how} เพื่อผูกชื่อกับระบบ</p><span class="once">ทำครั้งเดียว</span></header>${sug}${search}${pdpaLink}</div></div>`;
}

// ข้อความไทยยาว: ตัดบรรทัดได้เฉพาะระหว่างวลี ไม่ให้คำขาดกลาง (เช่น "รูปที่ / ถ่าย")
const nw = (...parts) => parts.map((x) => `<span class="nw">${x}</span>`).join(' ');

const CONFIRM_BTNS = '<button class="btn pri" data-act="confirmYes">ใช่ นี่คือฉัน</button><button class="btn sec" data-act="backPick">ไม่ใช่ เลือกใหม่</button>';

export function confirm(st) {
  const name = esc(kru(st.teacher.name));
  // เข้าใช้ครั้งแรก (scan/my · 9 ธ.ค. แบบ ข): จัดแบบหน้าเข้าสู่ระบบ โทนเขียว LINE (ไอคอนระบบเอง ไม่ใช้โลโก้ LINE) · หน้านี้หน้าเดียว (.lgn)
  if (st.mode !== 'rename' && st.mode !== 'change') {
    const item = (icon, text) => `<li><span class="li">${icon}</span>${text}</li>`;
    return `<div class="ap lgn"><div class="scroll"><header class="lgn-top"><div class="lgn-app">${ICON2.shield}</div>
  <p class="lgn-an">ระบบรายงานเวรประจำวัน</p><p class="lgn-as">เข้าใช้งานครั้งแรก</p></header>
  <div class="lgn-me"><span class="lgn-av">${ICON2.user}</span><div class="lgn-nm"><small>ยืนยันชื่อ</small><b class="bal">${name}</b></div><span class="lgn-chk">${ICON2.check}</span></div>
  <div class="lgn-perm"><p>ระบบเก็บเพื่อทำรายงานเวรเท่านั้น</p>
  <ul>${item(ICON2.user, 'ชื่อ และบัญชี LINE')}${item(ICON.clock, 'เวลาปฏิบัติหน้าที่')}${item(ICON.cam, 'รูปที่ถ่ายที่จุดเวร')}</ul>
  <button class="inlink" data-act="pdpa">อ่านทั้งหมด</button></div></div>
  ${dock(CONFIRM_BTNS)}</div>`;
  }
  // เปลี่ยนชื่อ (rename/change): หน้าเดิม วงเทา
  const note = st.mode === 'rename' ? '<p class="gp">รายการลงเวลาวันนี้จะย้ายไปชื่อนี้</p>' : '';
  return `<div class="ap"><div class="scroll"><header class="ahd nhd"><div class="ring info">${ICON.users}</div><p class="ns">ยืนยันชื่อ</p><p class="cn bal">${name}</p></header>
  ${note ? `<div class="grp">${note}</div>` : ''}</div>
  ${dock(CONFIRM_BTNS)}</div>`;
}

export function pdpa() {
  return apPage('ข้อมูลที่ระบบเก็บ', `<div class="grp"><p class="gp">${nw('ระบบเก็บชื่อ', 'เวลาปฏิบัติหน้าที่', 'รหัสผู้ใช้ LINE', 'พิกัด (ถ้าอนุญาต)', 'และรูปที่ถ่าย', '(รูปอาจมีหน้าครูหรือนักเรียน)', 'เพื่อทำรายงานเวรเท่านั้น')}</p>
  <p class="gp">${nw('ระบบอ่านแชท', 'ดูรายชื่อเพื่อน', 'หรือส่งข้อความหาคุณไม่ได้')}</p><p class="gp strong">${nw('เก็บ 1 ปีการศึกษา')}</p></div>`,
    dock('<button class="btn sec" data-act="pdpaBack">กลับ</button>'));
}

export function taken(st) {
  return notice({ ring: 'warn', icon: ICON.lock, title: 'ชื่อนี้ผูกกับ LINE อื่นแล้ว',
    lines: `<p class="nl">${esc(kru(st.name))}</p><p class="ns">ถ้านี่คือชื่อของคุณ ให้แจ้งแอดมิน</p>`,
    foot: dock('<button class="btn pri" data-act="backPick">เลือกชื่ออื่น</button>') });
}

// แสดงคำว่า "สาย" ให้ครูเห็นหรือไม่ (ผู้ใช้ 17 พ.ย. 2569: ตอนนี้แสดงแค่เวลา ระบบยังบันทึกสายเหมือนเดิม เปิดใหม่ได้ที่นี่ที่เดียว)
export const SHOW_LATE = false;
const lateMark = (late, html) => (SHOW_LATE && late ? html : '');

// ---- หน้าหลังสแกน (หน้าตรวจรูป / แผ่นเลือกชื่อ / สำเร็จ / สแกนซ้ำ) หน้าตาเดียวกับหน้าเวรปฏิบัติหน้าที่ ----
const IC = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON2 = {
  checkT: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  shield: IC('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-4.5"/>'),
  user: IC('<circle cx="12" cy="8" r="4"/><path d="M4 21c.7-4.2 3.9-6.5 8-6.5s7.3 2.3 8 6.5"/>'),
  userPlus: IC('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M19 8v6M16 11h6"/>'),
  users: IC('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 010 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>'),
  alert: IC('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.2"/>'),
  list: IC('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M8.5 12l2 2 4-4.5"/>'),
  cam: IC('<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.8"/>'),
  rot: IC('<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  cal: IC('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>')
};
const fmtT = (t) => hmd(t);
const miniRow = (name) => `<div class="fr mini">${ICON2.checkT}<span class="nmx">${esc(kru(name))}</span></div>`;
const rowB = (act, icon, label, dot) => `<button class="rowbtn" data-act="${act}">${icon}<span>${label}</span>${dot ? '<i class="dot" aria-label="ยังไม่ได้ทำ"></i>' : ''}<span class="chev">›</span></button>`;
// st: {actionsOpen, photoDot}
const actCard = (st) => (st.actionsOpen
  ? `<div class="grp">${st.photoDot ? rowB('photo', ICON2.cam, 'ถ่ายรูปรายงาน', true) : ''}${rowB('proxy', ICON2.users, 'ลงเวลาให้...')}${rowB('report', ICON2.alert, 'รายงานเหตุการณ์')}</div>` : '');
// ลงเวลาที่จุดทดลอง (รหัส TRY…) = ปุ่มใบเช็คพาไปของทดลอง
const isTryDuty = (d) => String((d && d.code) || '').indexOf('TRY') === 0;
const navCard = (d) => `<div class="grp">${rowB('team', ICON2.list, isTryDuty(d) ? 'ใบเช็คเวรวันนี้ (ทดลอง)' : 'ใบเช็คเวรวันนี้')}${rowB('my', ICON2.cal, 'ดูเวรปฏิบัติหน้าที่ประจำวัน')}</div>`;
const signedCard = (st) => {
  const signed = st.signed || [], skipped = st.skipped || [];
  if (!signed.length) return '';
  return `<div class="grp"><div class="sub">ลงเวลาให้แล้ว<span class="cnt">${signed.length} คน</span></div>${signed.map(miniRow).join('')}${skipped.length ? `<p class="skip">${esc(skipped.map(kru).join(', '))} เช็คแล้ว ไม่ได้ลงซ้ำ</p>` : ''}</div>`;
};
// แถวชื่อครูที่กดเลือกได้ (หน้าเลือกชื่อ)
const nameRow = (t) => `<button class="rowbtn" data-act="pickName" data-id="${esc(t.teacher_id)}" data-name="${esc(t.name)}"><span>${esc(kru(t.name))}</span><span class="chev">›</span></button>`;
const myNav = () => `<div class="grp">${rowB('my', ICON2.cal, 'ดูเวรปฏิบัติหน้าที่ประจำวัน')}</div>`;
const renameLink = (st) => (st.canRename ? '<button class="sublink" data-act="rename">เลือกชื่อผิด? เปลี่ยนชื่อ</button>' : '');

// แผ่นล่าง: sheet = {kind:'pick'|'confirm', ...} | null
export function pickSheet(sh) {
  const friends = sh.friends || [], checked = sh.checked || [], draft = sh.draft || [];
  let list;
  if (sh.loading) list = '<p class="sheetmsg">กำลังโหลดรายชื่อ</p>';
  else if (sh.error) list = `<p class="sheetmsg err">${esc(sh.error)}</p>`;
  else if (!friends.length) list = '<p class="sheetmsg">ทุกคนในเวรนี้เช็คแล้ว</p>';
  else {
    const open = friends.map((t) => `<button class="fr" data-act="pickToggle" data-id="${esc(t.teacher_id)}" aria-pressed="${draft.includes(t.teacher_id)}"><span class="cir">${ICON2.check}</span><span class="nmx">${esc(kru(t.name))}</span><span class="rt"></span></button>`).join('');
    const done = checked.length ? `<div class="sep"></div>${checked.map((t) => `<div class="fr done"><span class="cir">${ICON2.check}</span><span class="nmx">${esc(kru(t.name))}</span><span class="rt">เช็คแล้ว</span></div>`).join('')}` : '';
    list = open + done;
  }
  const off = sh.requireOne && !draft.length ? ' disabled' : '';
  const dead = sh.error || (!sh.loading && !friends.length);
  const act = dead ? '<button class="btn pri" data-act="sheetClose">ปิด</button>' : `<button class="btn pri" data-act="pickDone"${off}>เสร็จ</button>`;
  return `<div class="shade" data-act="sheetClose"></div><div class="bs" role="dialog" aria-modal="true"><div class="grab"></div><p class="q">เพิ่มชื่อ</p><p class="qs">เลือกคนที่อยู่ในรูปนี้</p>
  <div class="list">${list}</div><div class="acts">${act}</div></div>`;
}
export function confirmSheet(sh) {
  const names = sh.names || [];
  return `<div class="shade" data-act="sheetClose"></div><div class="bs" role="dialog" aria-modal="true"><div class="grab"></div><p class="q">ลงชื่อให้ ${names.length} คนนี้?</p><p class="qs">ทุกคนต้องอยู่ในรูปนี้</p>
  <div class="who"><img class="thumb" src="${esc(sh.img)}" alt="รูปที่ถ่าย"><ul>${names.map((n) => `<li>${ICON2.checkT}${esc(kru(n))}</li>`).join('')}</ul></div>
  <div class="acts"><button class="btn pri" data-act="groupConfirm">ยืนยัน ส่งรูป</button><button class="btn sec" data-act="sheetClose">กลับไปแก้</button></div></div>`;
}
const sheetHtml = (sh) => (sh ? (sh.kind === 'pick' ? pickSheet(sh) : sh.kind === 'confirm' ? confirmSheet(sh) : '') : '');

// st: {c (ผล checked_in/menu), actionsOpen, photoOpen, canRename, noPhoto:{reason,retrying?}|null, photoSent, teacherName, renamed, signed, skipped, sheet}
export function success(st) {
  const c = st.c, d = c.duty, np = st.noPhoto;
  const photoFirst = !!(np && st.photoOpen && c.photoRequired && !c.hasPhoto);
  const sent = st.photoSent || c.hasPhoto;
  const pill = sent ? '<span class="ph">ส่งรูปแล้ว</span>' : (c.photoRequired ? '<span class="ph warn">ยังไม่มีรูปถ่ายรายงาน</span>' : '');
  const sub = (cls, text) => `<p class="${cls}">${text}</p>`;
  return `<div class="ap"><div class="scroll"><header class="ahd okhd"><div class="ring">${ICON2.checkT}</div><p class="lb">ลงเวลาปฏิบัติหน้าที่แล้ว</p>
   <p class="tt">${fmtT(c.time)}</p><p class="pl bal">${esc(placeFull(d))}</p><p class="rg">${rng(d)}</p>
   ${c.asSubstituteFor ? sub('rg', `มาแทน ${esc(kru(c.asSubstituteFor.name))}`) : ''}${st.renamed && st.teacherName ? sub('rg', `เปลี่ยนเป็น ${esc(kru(st.teacherName))} แล้ว`) : ''}
   ${pill}${np && np.retrying && st.photoOpen ? sub('rg', 'กำลังลองส่งรูปใหม่') : ''}</header>
   ${signedCard(st)}${actCard({ actionsOpen: st.actionsOpen, photoDot: photoFirst })}${navCard(d)}${renameLink(st)}</div>${sheetHtml(st.sheet)}</div>`;
}

// st: {c, actionsOpen, photoOpen, canRename, viaProxy:{name,time}|null, photoSent, error, signed, skipped, sheet}
export function menu(st) {
  const c = st.c, d = c.duty;
  const head = st.viaProxy
    ? `<p class="lb">นับว่ามาแล้ว ${fmtT(st.viaProxy.time)}</p><p class="ml">${esc(who(st.viaProxy.name))}ลงชื่อให้คุณแล้ว</p><p class="ml sm">ไม่ต้องทำอะไรเพิ่ม</p>`
    : `<p class="lb">ลงเวลาปฏิบัติหน้าที่แล้ว</p><p class="ml">${fmtT(c.time)} · ${esc(placeShort(d))}</p>`;
  const photoDot = !!(c.photoRequired && !c.hasPhoto && !st.photoSent && st.photoOpen);
  return `<div class="ap"><div class="scroll"><header class="ahd mhd"><div class="ring">${ICON2.checkT}</div><div>${head}</div></header>
   ${st.error ? `<div class="err">${esc(st.error)}</div>` : ''}
   ${st.viaProxy ? '' : signedCard(st) + actCard({ actionsOpen: st.actionsOpen, photoDot })}${navCard(d)}${renameLink(st)}</div>${sheetHtml(st.sheet)}</div>`;
}

const camBar = (left) => `<div class="cambar">${left}<button class="shutter" data-act="shoot" aria-label="ถ่ายรูป"></button>
  <button class="flipbtn" data-act="flip" aria-label="สลับกล้องหน้า/หลัง">${ICON.flip}<span>สลับกล้อง</span></button></div>`;
const viewfinder = (tip) => `<div class="vf"><video id="video" playsinline muted autoplay></video><div class="tip">${esc(tip)}</div></div>`;

// กล้องหลังสแกน st: {c, mode:'live'|'ask'} (ask = โหมดสุ่ม แสดงหน้าขอรูปก่อนเปิดกล้อง)
export function scanCam(st) {
  const c = st.c;
  const done = `ลงเวลาปฏิบัติหน้าที่แล้ว ${esc(c.time)}${lateMark(c.late, ' (สาย)')}`;
  if (st.mode === 'ask') {
    return notice({ ring: 'info', icon: ICON.cam, title: 'วันนี้ขอรูปปฏิบัติงาน 1 รูป', lines: `<p class="nl ok">${done}</p>`,
      foot: dock('<button class="btn pri" data-act="camScan">ถ่ายรูปปฏิบัติงาน</button><button class="txt" data-act="skipPhoto">ไม่สะดวกตอนนี้</button>') });
  }
  return `<div class="camv"><div class="camstrip"><p class="camok">${done}</p><p class="camplace bal">${esc(placeFull(c.duty))}</p></div>${viewfinder('ถ่ายรูปปฏิบัติงาน')}
  ${camBar('<button class="l" data-act="skipPhoto">ข้ามไปก่อน</button>')}</div>`;
}

// ลิงก์เดียว (?v=now): ถ่ายรูปก่อน ยังไม่บันทึกเวลา ไม่มีปุ่มข้าม (ยกเลิก = ออก ไม่บันทึก) st: {duty}
export function linkCam(st) {
  return `<div class="camv"><div class="camstrip"><p class="camok">ถ่ายรูปแล้วกดส่ง เพื่อลงเวลา</p><p class="camplace bal">${esc(placeFull(st.duty))}</p></div>${viewfinder('ถ่ายรูปปฏิบัติงาน')}
  ${camBar('<button class="l" data-act="my">ยกเลิก</button>')}</div>`;
}

// กล้องทั่วไป (ลงชื่อเพิ่ม / รูปประกอบรายงาน) st: {tip}
export function cam(st) {
  return `<div class="camv">${viewfinder(st.tip)}${camBar('<button class="l" data-act="camCancel">ยกเลิก</button>')}</div>`;
}

// st: {img (data URL), purpose:'scan'|'proxy'|'report', sending, error, group:[{teacher_id,name}], c, sheet}
export function preview(st) {
  const isReport = st.purpose === 'report', isScan = st.purpose === 'scan';
  const group = st.group || [];
  const place = isScan && st.c && st.c.duty ? `<p class="s">${esc(placeShort(st.c.duty))} · ${fmtT(st.c.time)} น.</p>`
    : st.purpose === 'link' && st.duty ? `<p class="s">${esc(placeShort(st.duty))} · ยังไม่ได้ลงเวลา</p>` : '';
  const chosen = group.length ? `<div class="grp"><div class="sub">ลงชื่อให้ด้วย<button class="ed" data-act="addName">แก้</button></div>${group.map((t) => miniRow(t.name)).join('')}</div>` : '';
  const add = isScan ? `<button class="btn sec" data-act="addName">${ICON2.userPlus}เพิ่มชื่อ${group.length ? ` <span class="n">· ${group.length} คน</span>` : ''}</button>` : '';
  const acts = st.sending
    ? '<div class="pbar"><i></i></div><p class="small muted center">กำลังส่งรูป</p>'
    : `<button class="btn pri" data-act="sendPhoto">${isReport ? 'ใช้รูปนี้' : 'ส่งรูป'}</button>${add}<button class="txt" data-act="retake">ถ่ายใหม่</button>`;
  return `<div class="ap"><div class="scroll"><header class="ahd"><p class="ttl">ตรวจรูปก่อนส่ง</p>${place}</header>
   <div class="pcard"><img class="pvimg2" src="${esc(st.img)}" alt="รูปที่ถ่าย">${st.sending ? '' : `<button class="rot" data-act="rotateShot" aria-label="หมุนรูป">${ICON2.rot}</button>`}</div>${chosen}</div>
   <div class="dock">${st.error ? `<div class="err">${esc(st.error)}</div>` : ''}${acts}</div>${sheetHtml(st.sheet)}</div>`;
}

// st: {r (proxied)}
export function proxied(st) {
  const r = st.r;
  return notice({ ring: 'ok', icon: ICON.checkBig, title: `${who(r.by && r.by.name)}ลงชื่อให้คุณแล้ว`,
    lines: `<p class="nl num">${esc(r.time)}</p><p class="nl ok">นับว่ามาแล้ว</p><p class="ns">ไม่ต้องทำอะไรเพิ่ม</p>`,
    foot: dock('<button class="btn pri" data-act="toMenu">ไปที่เมนู</button>') });
}

// st: {r (stood_by_other)}
export function covered(st) {
  const r = st.r;
  return notice({ ring: 'info', icon: ICON.swap, title: `${who(r.byName)}มาแทนคุณแล้ว`,
    lines: `<p class="nl num">${esc(r.time)}</p><p class="ns">วันนี้คุณไม่ต้องลงเวลาที่จุดนี้</p><p class="ns">ถ้าไม่ได้ตกลงกันไว้ แจ้ง${esc(headWord())}</p>`,
    foot: myNav() });
}

// st: {r (on_leave)}
export function onLeave() {
  return notice({ ring: 'leave', icon: ICON.clock, title: 'วันนี้คุณถูกบันทึกลา', lines: `<p class="ns">กรุณาติดต่อ${esc(headWord())}</p>`, foot: myNav() });
}

const myDutyElse = (d) => d ? `<p class="ns">เวรของคุณวันนี้: ${esc(placeShort(d))} · ${rng(d)}</p>` : '';

// st: {r (ask_substitute)}
export function subask(st) {
  const opts = st.r.options || [];
  const label = (o) => esc(kru(o.name)) + (o.onLeave ? ' (ลา)' : '');
  const one = opts.length === 1;
  const md = st.r.myDuty;
  const mine = md ? `<div class="grp"><div class="sub">เวรของคุณวันนี้</div><p class="gp"><b>${esc(placeShort(md))}</b> · ${rng(md)}</p></div>` : '';
  const list = one ? '' : `<div class="grp"><div class="sub">คุณมาแทนใคร</div>${opts.map((o) => `<button class="rowbtn" data-act="subFor" data-id="${esc(o.teacher_id)}">${ICON2.users}<span>มาแทน ${label(o)}</span><span class="chev">›</span></button>`).join('')}</div>`;
  return notice({ ring: 'info', icon: ICON.swap, title: 'ชื่อคุณไม่อยู่ในเวรจุดนี้วันนี้',
    lines: one ? `<p class="nl">คุณมาแทน ${esc(kru(opts[0].name))} ใช่ไหม</p>` : '<p class="ns">เลือกชื่อคนที่คุณมาแทน</p>',
    cards: list + mine,
    foot: dock((one ? `<button class="btn pri" data-act="subFor" data-id="${esc(opts[0].teacher_id)}">ใช่ มาแทน ${esc(kru(opts[0].name))}</button>` : '') + '<button class="btn sec" data-act="notSub">ไม่ใช่ สแกนผิดจุด</button>') });
}

// st: {r: {myDuty}} (จาก wrong_point หรือกด "ไม่ใช่ สแกนผิดจุด")
export function wrongPoint(st) {
  const d = st.r.myDuty;
  return notice({ ring: 'info', icon: ICON.swap, title: d ? 'สแกนผิดจุด' : 'วันนี้คุณไม่มีเวร',
    lines: (d ? `<p class="ns">เวรของคุณวันนี้</p><p class="nl bal">${esc(placeFull(d))}</p><p class="nl num">${rng(d)}</p>` : '') + NOT_RECORDED,
    foot: myNav() });
}

const MY_STATUS = { self: 'ลงเวลาปฏิบัติหน้าที่แล้ว', proxy: 'เพื่อนลงชื่อให้', head: '', leave: 'ลา', absent: 'ขาด', missing: 'ไม่ได้ลงเวลา', helped: 'ไปแทนที่จุดอื่นแล้ว' };

// st: {r (outside), nowMin (เวลาเซิร์ฟเวอร์เป็นนาที)}
export function outside(st) {
  const r = st.r, d = r.myDuty;
  const list = r.dutiesAtPoint || [];
  const mine = !!d && list.some((x) => x.code === d.code);
  const place = d ? `<p class="nl bal">${esc(placeFull(d))}</p>` : '';
  let title, lines;
  if (r.reason === 'holiday') {
    title = 'วันนี้ไม่มีเวร';
    lines = '<p class="ns">วันหยุด ไม่ต้องลงเวลา</p>';
  } else if (r.reason === 'before' && mine) {
    const left = toMin(d.start) - Number(st.nowMin);
    title = 'ยังไม่ถึงเวลาเวรของคุณ';
    lines = `${place}<p class="ns">เริ่ม ${hmd(d.start)} น.${left > 0 ? ` · <b>อีก ${left} นาที</b>` : ''}</p>${NOT_RECORDED}`;
  } else if (r.reason === 'after' && mine) {
    const status = r.myTime ? ['ok', `✓ ลงเวลาปฏิบัติหน้าที่แล้ว ${esc(r.myTime)}`]
      : r.myStatus in MY_STATUS ? [['head', 'proxy', 'helped'].includes(r.myStatus) ? 'ok' : r.myStatus === 'leave' ? 'leavec' : 'miss',
        r.myStatus === 'head' ? esc(r.myCheckLabel || headWord() + 'เช็ค') + 'ให้' : MY_STATUS[r.myStatus]] : null;
    title = 'เวรของคุณวันนี้จบแล้ว';
    lines = `${place}<p class="ns">จบ ${hmd(d.end)} น.</p>${status ? `<p class="nl ${status[0]}">${status[1]}</p>` : ''}`;
  } else {
    title = 'ตอนนี้ไม่ใช่เวลาเวรของจุดนี้';
    lines = list.map((x) => `<p class="nl num">${rng(x)}</p>`).join('') + (d && !mine ? myDutyElse(d) : '') + NOT_RECORDED;
  }
  return notice({ ring: 'info', icon: ICON.clock, title, lines, foot: myNav() });
}

// st: {attempt}
export function fail(st) {
  return notice({ ring: 'err', icon: ICON.wifi, title: st.load ? 'ยังโหลดไม่สำเร็จ' : 'ยังบันทึกไม่สำเร็จ',
    lines: `<p class="ns">ลองไปแล้ว ${Number(st.attempt) || 0} ครั้ง</p>${st.load ? '' : `<p class="ns">ถ้ายังไม่ได้ ให้แจ้ง${esc(headWord())} ไม่นับเป็นขาด</p>`}`,
    foot: dock('<button class="btn pri" data-act="retryNow">ลองอีกครั้งตอนนี้</button>') });
}

// เปิดลิงก์นอกแอป LINE · st: {href}
export function openInLine(st = {}) {
  return notice({ ring: 'info', icon: ICON.users, title: 'เปิดใน LINE เพื่อใช้งาน',
    foot: dock(`<a class="btn pri" href="${esc(st.href || '')}">เปิดใน LINE</a><button class="btn sec" data-act="lineLogin">เข้าสู่ระบบ LINE ในหน้านี้</button>`) });
}

// st: {message, back (true = กลับหน้าแรก, 'my' = กลับหน้าเวรปฏิบัติหน้าที่), retry}
export function error(st) {
  return notice({ ring: 'err', icon: ICON.alert, title: 'ทำรายการไม่สำเร็จ', lines: `<p class="ns">${esc(st.message || 'ระบบขัดข้อง ลองอีกครั้ง')}</p>`,
    foot: st.retry ? dock('<button class="btn pri" data-act="rescan">ลองอีกครั้ง</button>') : st.back ? dock(`<button class="btn sec" data-act="${st.back === 'my' ? 'my' : 'toHome'}">กลับ</button>`) : '' });
}

export function reportButton(st) {
  const n = (st.selected || []).length;
  return { label: n ? `ส่งรายงาน ${n} เรื่อง` : 'ส่งรายงาน', disabled: !n && !String(st.note || '').trim() };
}

// st: {categories, selected, note, photo:{kind:'scan'|'new', img}|null, error, sending}
export function report(st) {
  const b = reportButton(st);
  const p = st.photo;
  const photo = p
    ? `<div class="repphoto">${p.img ? `<img class="thumbs" src="${esc(p.img)}" alt="รูปประกอบ">` : ''}
       <div><p class="small">${p.kind === 'scan' ? 'ใช้รูปตอนสแกน' : 'ใช้รูปที่ถ่ายใหม่'}</p>
       <div class="row2"><button class="btn sec sm" data-act="repPhotoRemove">เอาออก</button><button class="btn sec sm" data-act="repPhotoNew">ถ่ายใหม่</button></div></div></div>`
    : rowB('repPhotoNew', ICON2.cam, 'ถ่ายรูปประกอบ');
  const sel = st.selected || [];
  return apPage('รายงานเหตุการณ์', `<div class="grp"><div class="sub">เรื่องที่พบ</div>
  <div class="chips2">${(st.categories || []).map((x, i) => `<button class="chip" data-act="cat" data-i="${i}" aria-pressed="${sel.includes(x)}">${sel.includes(x) ? '✓ ' : ''}${esc(x)}</button>`).join('')}</div></div>
  <div class="grp"><label class="sub" for="note">รายละเอียด</label>
  <div class="sbox"><textarea class="repnote" id="note" placeholder="เช่น นักเรียน ม.2 มาสาย 5 คน">${esc(st.note)}</textarea></div></div>
  <div class="grp">${photo}</div>${st.error ? `<div class="err">${esc(st.error)}</div>` : ''}`,
    dock(`<button class="btn pri" id="sendReport" data-act="sendReport"${b.disabled || st.sending ? ' disabled' : ''}>${st.sending ? 'กำลังส่ง' : b.label}</button><button class="btn sec" data-act="toHome">ยกเลิก</button>`));
}

// st: {cats, note, time}
export function reportDone(st) {
  const cats = (st.cats || []).join(' · ');
  return notice({ ring: 'ok', icon: ICON.checkBig, title: 'ส่งรายงานแล้ว',
    lines: `${st.time ? `<p class="ns num">${esc(st.time)}</p>` : ''}${cats ? `<p class="nl bal">${esc(cats)}</p>` : ''}${st.note ? `<p class="ns">${esc(st.note)}</p>` : ''}`,
    foot: dock('<button class="btn sec" data-act="toHome">กลับ</button>') });
}

const shiftMonth = (ym, n) => { const [y, m] = ymdParts(ym); const t = y * 12 + (m - 1) + n; const mm = t % 12 + 1; return Math.floor(t / 12) + '-' + (mm < 10 ? '0' : '') + mm; };

// ป้ายสถานะของแถวในรายการเวร: [ข้อความ, คลาสสี] · หน้าครูไม่มีคำว่า สาย/ขาด (หลังบ้านยังเก็บไว้ให้แอดมิน/ผู้บริหาร)
const DAY_STATUS = {
  'มา': ['มา', 'ok'], 'สาย': ['มา', 'ok'], 'ไปแทน': ['ไปแทน', 'ok'], 'ไปแทนที่อื่น': ['ไปแทน', 'ok'],
  'ลา': ['ลา', 'muted'], 'มีคนมาแทน': ['มีคนแทน', 'muted'], 'ขาด': ['ยังไม่ได้เช็ค', 'muted'],
  'ยังไม่ถึง': ['ยังไม่ถึง', 'muted'], 'รอลงเวร': ['รอลงเวลา', 'muted']
};
const DAY_NOTE = ['ไปแทน', 'ไปแทนที่อื่น', 'ลา', 'มีคนมาแทน']; // หมายเหตุที่แสดงต่อท้ายเวลา (ไม่แสดง เพื่อนลงชื่อให้ / หัวหน้าเวรเช็คให้)

// ระยะห่างจากวันนี้ถึงวันเวร นับวันตามปฏิทิน · ไม่รู้วันนี้ = null
export function relDay(today, ymd) {
  if (!today || !ymd) return null;
  const utc = (x) => { const [y, m, d] = ymdParts(x); return Date.UTC(y, m - 1, d); };
  const n = Math.round((utc(ymd) - utc(today)) / 86400000);
  if (!Number.isFinite(n) || n < 0) return null;
  if (n === 0) return { text: 'วันนี้', strong: true };
  if (n === 1) return { text: 'พรุ่งนี้', strong: true };
  return { text: 'อีก ' + n + ' วัน', strong: false };
}

const DOW_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const dowOf = (ymd) => { const [y, m, d] = ymdParts(ymd); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };

// การ์ดบน: สถานะของเวรวันนี้ [ข้อความ, คลาส]
const todayStatus = (d) => {
  const note = d.note ? ' · ' + d.note : '';
  switch (d.status) {
    case 'รอลงเวร': return ['รอลงเวลา', 'wait'];
    case 'มา': case 'สาย': case 'ไปแทน': return ['✓ ลงเวลาปฏิบัติหน้าที่แล้ว', 'ok'];
    case 'ไปแทนที่อื่น': return ['✓ ไป' + d.note, 'ok']; // note = 'แทนครู ข ที่ประตู 2'
    case 'ลา': case 'มีคนมาแทน': return [d.status + note, 'muted'];
    case 'ขาด': return ['ยังไม่ได้เช็ค', 'muted'];
    default: return [d.status || '', 'muted'];
  }
};

// วันที่ใหญ่ในการ์ดบน: วันเต็ม / เลขวัน / เดือนย่อ
const bigDate = (ymd, today) => {
  const [, m, d] = ymdParts(ymd);
  return `<div class="big${today ? ' today' : ''}"><span class="w">${DOW[dowOf(ymd)]}</span><span class="n">${d}</span><span class="m">${TMON[m - 1]}</span></div>`;
};

// st: {r (my), month 'YYYY-MM', currentMonth 'YYYY-MM', today 'YYYY-MM-DD' (ไม่มีก็ได้)}
const sheetBtn = (tryMode) => `<button class="sheetbtn" data-act="team">${ICON.list}<span>ใบเช็คเวรวันนี้${tryMode ? ' (ทดลอง)' : ''}</span><span class="chev">›</span></button>`;

export function my(st) {
  const r = st.r, next = r.next, todays = r.today || [];
  const month = st.month, canNext = st.currentMonth && month < st.currentMonth;
  const [yy_, mm_] = ymdParts(month + '-01');
  const monthFull = TMON_FULL[mm_ - 1] + ' ' + (yy_ + 543);
  const header = `<header class="myhd"><small>เวรปฏิบัติหน้าที่ประจำวัน</small><b>${esc(kru(r.teacher.name))}</b>
    <div class="mpill"><button class="arrow" data-act="myMonth" data-m="${shiftMonth(month, -1)}" aria-label="เดือนก่อน">${ICON.chevL}</button><span class="ml">${ICON.cal}${monthFull}</span><button class="arrow" data-act="myMonth" data-m="${shiftMonth(month, 1)}" aria-label="เดือนถัดไป"${canNext ? '' : ' disabled'}>${ICON.chevR}</button></div></header>`;

  const timeP = (t) => (t ? `<p class="tm">${esc(t)}</p>` : '');
  let top;
  if (todays.length === 1) {
    const d = todays[0], [text, cls] = todayStatus(d);
    top = `<div class="grp topc"><div class="sub">เวรวันนี้</div><div class="nextd">${bigDate(d.date, true)}<div><p class="nx">${esc(d.place)}</p>${timeP(d.time)}<p class="tst ${cls}">${esc(text)}</p></div></div>${sheetBtn(r.tryMode)}</div>`;
  } else if (todays.length > 1) {
    const lines = todays.map((d) => {
      const [text, cls] = todayStatus(d);
      return `<div class="ln"><div><p class="nx">${esc(d.place)}</p>${timeP(d.time)}</div><p class="tst ${cls}">${esc(text)}</p></div>`;
    }).join('');
    top = `<div class="grp topc"><div class="sub">เวรวันนี้</div><div class="nextd two">${bigDate(todays[0].date, true)}<div>${lines}</div></div>${sheetBtn(r.tryMode)}</div>`;
  } else if (next) {
    const rel = relDay(st.today, next.date);
    const relHtml = rel ? `<span class="rel${rel.strong ? ' strong' : ''}">${rel.strong ? '<i class="dot"></i>' : ''}${rel.text}</span>` : '';
    top = `<div class="grp topc"><div class="sub">เวรครั้งถัดไป${relHtml}</div><div class="nextd">${bigDate(next.date, false)}<div><p class="nx">${esc(next.place || placeShort(next.duty))}</p>${timeP(next.time)}</div></div></div>`;
  } else {
    top = '<div class="grp topc"><div class="sub">เวรครั้งถัดไป</div><p class="none">ยังไม่มีเวรที่กำหนด</p></div>';
  }

  const dayRow = (d) => {
    const [text, cls] = DAY_STATUS[d.status] || [d.status, 'muted'];
    const sub = [d.time, DAY_NOTE.includes(d.status) ? d.note : ''].filter(Boolean).map(esc).join(' · ');
    const [, m, dd] = ymdParts(d.date);
    const date = r.showWeekday
      ? `<span class="w wd${dowOf(d.date)}">${DOW_SHORT[dowOf(d.date)]}</span><span class="n">${dd}</span>`
      : `<span class="n">${dd}</span><span class="m">${TMON[m - 1]}</span>`;
    return `<div class="nrow${st.today && d.date === st.today ? ' today' : ''}"><span class="dd">${date}</span><span class="nm"><b>${esc(d.place || d.label || d.duty_code)}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="dst ${cls}">${esc(text)}</span></div>`;
  };
  // การ์ดบนแสดงเวรครั้งถัดไปแล้ว = ไม่แสดงเวรนั้นซ้ำในรายการ (ผู้ใช้ 6 ธ.ค.)
  const shownNext = !todays.length && next ? next : null;
  const sameAsNext = (d) => shownNext && d.date === shownNext.date && d.status !== 'ไปแทน'
    && String(d.duty_code) === String((shownNext.duty && shownNext.duty.code) || d.duty_code);
  // การ์ดบนเป็นเวรวันนี้ = ไม่แสดงเวรวันนี้ซ้ำในรายการเช่นกัน (ผู้ใช้ 6 ธ.ค.)
  const inToday = (d) => todays.some((t) => t.date === d.date && String(t.duty_code) === String(d.duty_code));
  const days = r.days.filter((d) => !sameAsNext(d) && !inToday(d));
  const rows = days.length ? days.map(dayRow).join('') : `<p class="none">${r.days.length ? 'ไม่มีวันเวรอื่นในเดือนนี้' : 'เดือนนี้ไม่มีวันเวร'}</p>`;
  const headLink = r.canHead ? `<button class="link" data-act="toHead">${esc(r.headLinkLabel || 'เปิดใบเช็คหัวหน้าเวร')}</button>` : '';
  const bookLink = r.canBook ? '<button class="link" data-act="toBook">พิมพ์เล่มรายงานประจำเดือน</button>' : '';
  const tryLink = r.canTry ? `<button class="link" data-act="toTry">${esc(r.tryLinkLabel || 'เปิดใบเช็คทดลอง')}</button>` : '';
  const nameChange = r.canSelfChange ? '<button class="sublink" data-act="pickChange">เลือกชื่อผิด? เปลี่ยนชื่อ</button>' : '';
  return `<div class="myd">${header}<div class="mybody">${top}<div class="grp list"><div class="sub">รายการเวร</div>${rows}</div>${tryLink}${bookLink}${headLink}${nameChange}</div></div>`;
}

export { renderTeam as team } from './team.js';
