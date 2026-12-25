// โหมดทดลอง ?v=sheet&mock=1: ข้อมูลสมมุติรูปร่างเดียวกับ daySheets ของหลังบ้าน (ชื่อสมมุติเท่านั้น)
const ROWS = [
  { name: 'นายสมชาย ใจดี', time: '07.30–08.30', point: 'ประตู 1', result: 'done', note: '', noteParts: [] },
  { name: 'นางวิภา มั่นคง', time: '07.30–08.30', point: 'ประตู 1', result: '', note: 'ลาป่วย', noteParts: ['ลาป่วย'] },
  { name: 'นายวิชัย รักเรียน', time: '15.50–16.40', point: 'ประตู 1', result: 'done', note: '', noteParts: [] },
  { name: 'นางสาวมานี ศรีสุข', time: '07.30–08.30', point: 'ประตู 2', result: 'done', note: 'ลงชื่อให้โดย ครูสมชาย', noteParts: ['ลงชื่อให้โดย ', 'ครูสมชาย'] },
  { name: 'นายปิติ (แทน)', time: '07.30–08.30', point: 'สามแยกคหกรรม', result: 'done', note: 'แทนครูสมศรี', noteParts: ['แทน', 'ครูสมศรี'] },
  { name: 'นางสาวชูใจ ดีงาม', time: '07.30–08.30', point: 'หน้าอาคาร 1', result: 'not', note: 'ไม่พบตัวที่จุดเวร', noteParts: ['ไม่พบตัว', 'ที่จุดเวร'] },
  { name: 'นายมานะ อดทน', time: '07.30–08.30', point: 'หน้าเสาธง', result: '', note: 'ยังไม่ได้ลงเวลาปฏิบัติหน้าที่', noteParts: ['ยังไม่ได้ลงเวลา', 'ปฏิบัติหน้าที่'] }
];
const SIGNERS = [
  { title: 'หัวหน้าเวรประจำวัน', name: 'นายสมชาย ใจดี' },
  { title: 'หัวหน้างานเวรประจำวัน', name: '' },
  { title: 'รองผู้อำนวยการกลุ่มบริหารงานกิจการนักเรียน', name: '' }
];
const DAYS = ['จันทร์', 'อังคาร', 'พุธ'].map((w, i) => ({
  date: '2026-12-1' + (4 + i), weekday: w, dateLong: 'วัน' + w + 'ที่ ' + (14 + i) + ' ธันวาคม 2569',
  title: 'แบบสรุปผลการปฏิบัติหน้าที่ครูเวรประจำวัน' + w, rows: ROWS, signers: SIGNERS
}));
export function sheetMockData() {
  return { ok: true, kind: 'daysheets', week: '2026-12-14', org: 'งานเวรประจำวัน กลุ่มบริหารงานกิจการนักเรียน โรงเรียนอุบลรัตน์พิทยาคม',
    weeks: [{ monday: '2026-12-14', label: '14–18 ธ.ค. 2569' }], generatedAt: '17:00', days: DAYS };
}
export function sheetMockTransport() { return async () => sheetMockData(); }
