// ตัวควบคุมหน้าแบบสรุปรายวัน (?v=sheet): โหลด daySheets → วาดหน้า A4 วันละหน้า → พิมพ์ · อ่านอย่างเดียว
import { call, setIdentity, setTransport } from '../js/api.js';
import { mockScenario, queryParam } from '../js/liff.js';
import * as V from '../js/screens.js';
import { renderSheets, renderBar } from './view.js';
import { sheetMockTransport } from './mock.js';

export function sheetUrl(pathname, week, mock) {
  return pathname + '?v=sheet' + (week ? '&week=' + encodeURIComponent(week) : '') +
    (mock !== null && mock !== undefined ? '&mock=' + encodeURIComponent(mock || '1') : '');
}

const root = () => document.getElementById('app');

export async function startSheet(identity) {
  try { document.title = 'แบบสรุปผลการปฏิบัติหน้าที่ครูเวรประจำวัน'; } catch (e) { /* ไม่เป็นไร */ }
  const mock = mockScenario(location.search);
  if (mock !== null) { setTransport(sheetMockTransport()); setIdentity({}); }
  else if (identity && identity.idToken) setIdentity({ idToken: identity.idToken });
  else { root().innerHTML = V.error({ message: 'ต้องเข้าสู่ระบบ LINE' }); return; }
  root().innerHTML = V.loading({ title: 'กำลังโหลดแบบสรุป' });
  const week = queryParam(location.search, 'week') || '';
  const res = await call('daySheets', week ? { week } : {}, { retries: 3 });
  if (!res || !res.ok) { root().innerHTML = V.error({ message: (res && res.message) || 'ระบบขัดข้อง ให้ปิดหน้านี้แล้วเปิดใหม่' }); return; }
  root().innerHTML = `<div class="bk ds">${renderBar(res)}${renderSheets(res)}</div>`;
  root().querySelector('[data-ds="week"]').addEventListener('change', (e) => location.assign(sheetUrl(location.pathname, e.target.value, mock)));
  root().querySelector('[data-ds="print"]').addEventListener('click', () => window.print());
}
