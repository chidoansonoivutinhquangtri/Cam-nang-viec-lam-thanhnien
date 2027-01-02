// Đọc bảng tính Google Sheets đã "Xuất bản lên web" – dùng chung cho máy chủ (/api/*) và hàm định kỳ gửi thông báo.
export const SHEET_ID = "2PACX-1vSn0AtyF_KX4KDsx7C-fnh8vn53lk15is_kkpQUIhInZJNSQtE45JNauoE6iZXwOg";
export const SHEET_FALLBACK = "2PACX-1vRMHUAzZd13d6MrOy9pwd8q9lxTAhY1cVgJUfnA-u5FV5avEUr6IsikIYifstXTlg";
export const GIDS = {
  [SHEET_ID]: { Viec_lam: "230969603", Viec_lam_ngoai_nuoc: "1085824233", Hoc_nghe: "589453524", Chinh_sach: "143254321", Tai_lieu: "528895512", Cau_hinh: "1175634921" },
  [SHEET_FALLBACK]: { Viec_lam: "1953909577", Viec_lam_ngoai_nuoc: "1580888890", Hoc_nghe: "128755950", Chinh_sach: "1368650882", Tai_lieu: "1324130142", Cau_hinh: "888523643" },
};
export const TABS = {
  Viec_lam: { title: "VIỆC LÀM TRONG NƯỚC (mục #jobs)", req: "tieu_de" },
  Viec_lam_ngoai_nuoc: { title: "VIỆC LÀM NGOÀI NƯỚC (mục #abroad)", req: "ten_don_hang" },
  Hoc_nghe: { title: "HỌC NGHỀ (mục #training)", req: "ten_khoa" },
  Chinh_sach: { title: "CHÍNH SÁCH HỖ TRỢ (mục #policies)", req: "tieu_de" },
  Tai_lieu: { title: "VĂN BẢN, BIỂU MẪU (mục #docs)", req: "ten" },
  Cau_hinh: { title: "CẤU HÌNH / LIÊN KẾT / SÀN GIAO DỊCH VIỆC LÀM", req: "key" },
};

export function parseCSV(t) {
  const rows = []; let r = [], c = "", inq = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (inq) { if (ch == '"') { if (t[i + 1] == '"') { c += '"'; i++ } else inq = false } else c += ch }
    else if (ch == '"') inq = true;
    else if (ch == ",") { r.push(c); c = "" }
    else if (ch == "\n") { r.push(c); rows.push(r); r = []; c = "" }
    else if (ch != "\r") c += ch;
  }
  if (c || r.length) { r.push(c); rows.push(r) }
  const h = (rows.shift() || []).map((x) => x.trim().toLowerCase());
  const out = rows.filter((r) => r.some((x) => x.trim())).map((r) => Object.fromEntries(h.map((k, i) => [k, (r[i] || "").trim()])));
  out.h = h;
  return out;
}

// Đọc một tab: thử nguồn chính rồi nguồn dự phòng. Trả về { rows, src } hoặc null.
export async function fetchTab(name) {
  for (const id of [SHEET_ID, SHEET_FALLBACK]) {
    try {
      const gid = GIDS[id][name];
      const u = `https://docs.google.com/spreadsheets/d/e/${id}/pub?gid=${gid}&single=true&output=csv&_=${Date.now()}`;
      const res = await fetch(u, { signal: AbortSignal.timeout(7000), redirect: "follow" });
      if (!res.ok) continue;
      const rows = parseCSV(await res.text());
      if (!rows.h.includes(TABS[name].req)) continue;
      return { rows: rows.filter((r) => !/^(n|no|false|0|ẩn)$/i.test(r.hien_thi || "")), src: id === SHEET_ID ? "nguồn chính" : "nguồn dự phòng" };
    } catch {}
  }
  return null;
}

export const parseD = (s) => {
  s = (s || "").trim();
  let m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(s);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
