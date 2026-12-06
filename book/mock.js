// โหมดทดลองเล่มรายงาน ?v=book&mock=<อะไรก็ได้>: ตอบ book (ธ.ค. 2569 / พ.ย. 2569) และ bookPhoto (SVG ขาวเทา)
// ชื่อทั้งหมดสมมติ · mock=photofail = รูป PHOTO_FAIL_ID โหลดไม่ได้ (เน็ตล้มเหลวทุกครั้ง) ให้เห็นกรอบ "โหลดรูปไม่ได้"
// checkinId ขึ้นต้น L = รูปแนวนอน, P = รูปแนวตั้ง

export const PHOTO_FAIL_ID = 'L1001';

const WD = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const WD_FULL = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MON_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

const COLS = [
  { key: 'เช้า|P1', session: 'เช้า', label: 'ประตู 1' },
  { key: 'เช้า|P2', session: 'เช้า', label: 'ประตู 2' },
  { key: 'เช้า|P3', session: 'เช้า', label: 'ตรวจอาคาร' },
  { key: 'เย็น|P1', session: 'เย็น', label: 'ประตู 1' }
];
const SHOWN = { 'เช้า|P1': 'ประตู 1', 'เช้า|P2': 'ประตู 2', 'เช้า|P3': 'ตรวจอาคาร', 'เย็น|P1': 'ประตู 1 (เย็น)' };

const LONG = 'นางสาวกัญญาณัฐพัชราภรณ์ ศรีสุวรรณวัฒนกุลวงศ์ชัย';
const PEOPLE = ['นายภูมิพัฒน์ ใจงาม', 'นางสาวพิมพ์ชนก ดอกแก้ว', 'นายกิตติพัฒน์ ทองดี', 'นางสาวณัฐธิดา แสงจันทร์', 'นายอนุชิต พรมมา',
  'นางสาวสุพิชญา บุญมี', 'นายธีรเดช คำแก้ว', 'นางสาวชนิกานต์ แก้วมณี', 'นายวรากร ศรีสุข', 'นางสาวปภาวรินท์ ทองคำ', LONG];
const REPORTERS = [
  { name: 'นายภูมิพัฒน์ ใจงาม', position: 'ประธานคณะกรรมการสภานักเรียน' },
  { name: LONG, position: 'รองประธานคณะกรรมการสภานักเรียน' },
  { name: 'นางสาวพิมพ์ชนก ดอกแก้ว', position: 'เลขานุการคณะกรรมการสภานักเรียน' }
];

// วันทดสอบความแน่น: 15 คน 5 กลุ่ม · 5 รายงานยาวสองบรรทัด · 5 รูปผสมแนวตั้งแนวนอน
function stressDay(d, n) {
  const names = PEOPLE.concat(['นายปรเมศวร์ วงศ์วิเศษสกุล', 'นางสาวอรณิชา รัตนวรรณกุลชัย', 'นายศุภกิตติ์ เจริญสุขสวัสดิ์', 'นางสาวชุติมณฑน์ พิพัฒน์ผล']);
  const labels = ['ประตู 1', 'ประตู 2', 'ตรวจอาคาร', 'ประตู 1 (เย็น)', 'โรงอาหาร'];
  const keys = ['เช้า|P1', 'เช้า|P2', 'เช้า|P3', 'เย็น|P1', 'เย็น|P4'];
  d.day.groups = labels.map((label, g) => ({ key: keys[g], label, members: [0, 1, 2].map((k) => ({ name: names[(g * 3 + k) % names.length], leave: false })) }));
  const filler = ' ซึ่งต้องแจ้งงานอาคารสถานที่ให้เร่งซ่อมแซมและตรวจสอบความเรียบร้อยอีกครั้งในช่วงเช้าของวันถัดไป';
  d.day.reports = labels.map((label, g) => '(' + label + ') สถานที่ชำรุด — พบจุดที่ต้องปรับปรุงบริเวณใกล้' + label + filler);
  d.day.photos = ['P', 'L', 'P', 'L', 'P'].map((c, i) => ({ checkinId: c + n + pad(i), label: labels[i] }));
  d.day.missingPhotos = [];
  COLS.forEach((c) => { d.cells[c.key] = { came: 3, need: 3 }; });
  d.leave = 0;
}

const pad = (n) => (n < 10 ? '0' : '') + n;
const parts = (date) => date.split('-').map(Number);
const weekday = (date) => { const [y, m, d] = parts(date); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
const short = (date) => { const [, m, d] = parts(date); return WD[weekday(date)] + ' ' + d + ' ' + MON[m - 1]; };
const long = (date) => { const [y, m, d] = parts(date); return 'วัน' + WD_FULL[weekday(date)] + 'ที่ ' + d + ' ' + MON_FULL[m - 1] + ' ' + (y + 543); };

// photos: 'P'/'L' ต่อจุดที่มีรูป (ตามลำดับคอลัมน์) · '' = จุดนั้นไม่มีรูป
function liveDay(date, n, opt) {
  const shapes = opt.shapes || [];
  const groups = [], cells = {}, photos = [], missing = [];
  let leave = 0;
  COLS.forEach((c, i) => {
    const members = [0, 1, 2].slice(0, i === 2 ? 3 : 2).map((k) => {
      const name = PEOPLE[(n * 3 + i * 2 + k) % PEOPLE.length];
      const onLeave = opt.leave === i * 10 + k;
      if (onLeave) leave++;
      return { name, leave: onLeave };
    });
    const came = members.filter((m) => !m.leave).length - (opt.zero === i ? members.length : 0);
    cells[c.key] = { came: Math.max(0, came), need: members.length };
    groups.push({ key: c.key, label: SHOWN[c.key], members });
    if (shapes[i]) photos.push({ checkinId: shapes[i] + n + pad(i), label: SHOWN[c.key] });
    else missing.push(SHOWN[c.key]);
  });
  const rep = REPORTERS[n % REPORTERS.length];
  return {
    cells, leave,
    day: {
      date, dateLong: long(date), trial: !!opt.trial,
      reporter: { name: rep.name, position: rep.position, time: '07:30 – 08:15 น.' },
      groups, reports: opt.reports || [],
      photos: opt.trial ? [] : photos.concat(opt.extra || []), missingPhotos: opt.trial ? [] : missing
    }
  };
}

const TRIAL = {
  rangeShort: '1 – 9 ธ.ค. 2569',
  note: 'หมายเหตุ วันที่ดังกล่าวอยู่ในระยะทดลองใช้ระบบรายงานเวรประจำวัน (1 – 9 ธันวาคม 2569) การบันทึกการปฏิบัติหน้าที่ในระยะนี้ใช้การสแกนลงเวลาและการตรวจสอบรายชื่อโดยครูที่ปรึกษาสภานักเรียน จึงไม่มีภาพถ่ายประกอบการรายงาน ทั้งนี้ การรายงานพร้อมภาพถ่ายเริ่มใช้ตั้งแต่วันที่ 11 ธันวาคม 2569 เป็นต้นไป'
};

// วันในเดือน: holiday = ชื่อวันหยุด · ไม่มีในรายการ = ไม่ใช่วันเวร
function plan(month) {
  if (month === '2026-11') {
    const out = {};
    for (let d = 18; d <= 30; d++) {
      const date = '2026-11-' + pad(d);
      if (weekday(date) >= 1 && weekday(date) <= 5) out[date] = { trial: true };
    }
    return { trial: { rangeShort: '18 – 30 พ.ย. 2569', note: TRIAL.note.replace('1 – 9 ธันวาคม 2569', '18 พฤศจิกายน – 9 ธันวาคม 2569') }, days: out };
  }
  return {
    trial: TRIAL,
    days: {
      '2026-12-01': { trial: true }, '2026-12-02': { trial: true, leave: 1 }, '2026-12-03': { trial: true }, '2026-12-04': { trial: true },
      '2026-12-07': { holiday: 'วันหยุดชดเชยวันคล้ายวันพระบรมราชสมภพ รัชกาลที่ 9' },
      '2026-12-08': { trial: true }, '2026-12-09': { trial: true, zero: 2 },
      '2026-12-10': { holiday: 'วันรัฐธรรมนูญ' },
      '2026-12-11': { shapes: ['P', 'L', 'P', 'L'], extra: [{ checkinId: 'P1199', label: 'ประตู 1 (เพิ่ม)' }],
        reports: ['(ประตู 2) สถานที่ชำรุด — ไฟทางเดินหน้าอาคาร 3 ไม่ติด', '(ตรวจอาคาร) ความสะอาด — ขยะล้นถังหน้าโรงอาหาร'] },
      '2026-12-14': { shapes: ['', '', '', ''], leave: 10 },
      '2026-12-15': { shapes: ['L', 'L', 'L', ''] },
      '2026-12-16': { shapes: ['P', 'P', '', ''], reports: ['(ประตู 1) อื่น ๆ — ผู้ปกครองจอดรถขวางทางเข้า'] },
      '2026-12-17': { shapes: ['L', 'P', 'L', 'P'], zero: 3 },
      '2026-12-18': { stress: true }
    }
  };
}

export function mockBook(month) {
  const m = month === '2026-11' ? '2026-11' : '2026-12';
  const p = plan(m);
  const rows = [], days = [];
  const totals = { days: 0, cells: {}, leave: 0 };
  COLS.forEach((c) => { totals.cells[c.key] = { came: 0, need: 0 }; });
  Object.keys(p.days).sort().forEach((date, n) => {
    const o = p.days[date];
    if (o.holiday) {
      const cells = {};
      COLS.forEach((c) => { cells[c.key] = { came: 0, need: 0 }; });
      rows.push({ date, short: short(date), trial: false, holiday: o.holiday, reporter: '', cells, leave: 0 });
      return;
    }
    const d = liveDay(date, n, o);
    if (o.stress) stressDay(d, n);
    rows.push({ date, short: short(date), trial: !!o.trial, holiday: null, reporter: d.day.reporter.name, cells: d.cells, leave: d.leave });
    days.push(d.day);
    totals.days++;
    totals.leave += d.leave;
    COLS.forEach((c) => { totals.cells[c.key].came += d.cells[c.key].came; totals.cells[c.key].need += d.cells[c.key].need; });
  });
  const [y, mm] = parts(m + '-01');
  return {
    ok: true, kind: 'book', month: m, monthThai: MON_FULL[mm - 1] + ' ' + (y + 543), months: ['2026-11', '2026-12'],
    org: 'คณะกรรมการสภานักเรียน', school: 'โรงเรียนตัวอย่างวิทยา', term: 'ภาคเรียนที่ 2 ปีการศึกษา 2569',
    area: 'บริเวณประตู 1 ประตู 2 และอาคารเรียน',
    signers: ['ประธานคณะกรรมการสภานักเรียน', 'ครูที่ปรึกษาสภานักเรียน|นางสาวสมใจ ตัวอย่าง'],
    generatedAt: '10:15',
    summaryTitle: 'สรุปรายงานเวรประจำวัน', monthPrefix: 'เดือน', summarySection: 'รายการวันเวร',
    trial: p.trial, columns: COLS.slice(), rows, totals, days
  };
}

// รูปจำลอง SVG (ASCII ล้วน ขาวเทา) แนวตั้ง 360×480 หรือแนวนอน 480×360 ตามตัวแรกของ checkinId
export function mockPhoto(checkinId) {
  const land = String(checkinId).charAt(0) === 'L';
  const w = land ? 480 : 360, h = land ? 360 : 480;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><rect width="100%" height="100%" fill="#C8C8C8"/>' +
    '<rect x="30%" y="28%" width="40%" height="44%" rx="10" fill="#777"/><text x="50%" y="90%" font-size="' + (w / 12) +
    '" text-anchor="middle" fill="#111" font-family="sans-serif">' + String(checkinId).replace(/[^A-Za-z0-9]/g, '') + '</text></svg>';
  return { ok: true, kind: 'photo', base64: btoa(svg), mime: 'image/svg+xml' };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function bookMockTransport(scenario) {
  return async (body) => {
    if (body.action === 'book') { await sleep(400); return mockBook(body.month); }
    if (body.action === 'bookPhoto') {
      await sleep(250 + Math.floor(Math.random() * 400));
      if (scenario === 'photofail' && body.checkinId === PHOTO_FAIL_ID) throw new Error('mock network');
      return mockPhoto(body.checkinId);
    }
    return { ok: false, code: 'bad_action', message: 'ไม่รู้จักคำสั่งนี้ ให้รีเฟรชหน้าแล้วลองอีกครั้ง' };
  };
}
