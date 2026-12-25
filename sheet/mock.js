// โหมดทดลอง ?v=sheet&mock=1: ข้อมูลสมมุติรูปร่างเดียวกับ daySheets ของหลังบ้าน (ชื่อสมมุติเท่านั้น)
const ROWS = [
  { name: 'ครูสมชาย ใจดี', point: 'ประตู 1 (เช้า)', result: 'done', note: '' },
  { name: 'ครูวิภา มั่นคง', point: 'ประตู 1 (เช้า)', result: '', note: 'ลาป่วย' },
  { name: 'ครูวิชัย รักเรียน', point: 'ประตู 1 (หลังเลิกเรียน)', result: 'done', note: '' },
  { name: 'ครูมานี ศรีสุข', point: 'ประตู 2 (เช้า)', result: 'done', note: 'ลงชื่อให้โดย ครูสมชาย' },
  { name: 'ครูปิติ (แทน)', point: 'สามแยกคหกรรม', result: 'done', note: 'แทนครูสมศรี' },
  { name: 'ครูชูใจ ดีงาม', point: 'หน้าอาคาร 1', result: 'not', note: 'ไม่พบตัวที่จุดเวร' },
  { name: 'ครูมานะ อดทน', point: 'หน้าเสาธง', result: '', note: 'ยังไม่ได้ลงเวลาปฏิบัติหน้าที่' }
];
const SIGNERS = [
  { title: 'หัวหน้าเวรประจำวัน', name: 'ครูสมชาย ใจดี' },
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
