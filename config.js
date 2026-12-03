// ค่าที่หน้าเว็บต้องรู้ (ไม่ใช่ความลับ): ใส่หลัง deploy Apps Script และสร้าง LIFF app
// เว็บชุดเดียวใช้สองชุด: สภานักเรียน (หน้าแรก) และครู (/kru/) เลือกจาก path ของ URL
export const SITES = {
  council: { API_URL: 'https://script.google.com/macros/s/AKfycbxTd58NuvRzp2L23TT23PsUyyVdP7dM2F7SuMUly0ghKuXo8-u-sYGAreGnPZinvalp/exec', LIFF_ID: '2012621753-NRryDlXr' },
  kru: { API_URL: 'https://script.google.com/macros/s/AKfycbzW_HxG4rl2XLcwN4tz3WnYRtqPJJmzKmx6MxdZSYajSe5wdNMdQBn5R7jTx1PmKus/exec', LIFF_ID: '2012621753-jpAQL81M' }
};
export function siteOf(pathname) { return /(^|\/)kru(\/|$)/.test(pathname || '') ? 'kru' : 'council'; }
export const SITE = siteOf(typeof location !== 'undefined' ? location.pathname : '/');
export const API_URL = SITES[SITE].API_URL;
export const LIFF_ID = SITES[SITE].LIFF_ID;
// คีย์ localStorage/sessionStorage: ชุดครูมี prefix 'kru.' จะได้ไม่ปนกับชุดสภา (สภาไม่เปลี่ยน)
export function storageKey(k, site = SITE) { return site === 'kru' ? 'kru.' + k : k; }
