// Chạy định kỳ: kiểm tra bảng tính, gửi thông báo đẩy khi có thông tin mới
// hoặc khi sắp diễn ra Phiên giao dịch việc làm (GDVL).
import { createHash } from "node:crypto";
import { fetchTab } from "../shared/sheet.mjs";
import { db, sendToAll } from "../shared/push.mjs";

const WATCH = {
  Viec_lam: { hash: "jobs", unit: "tin việc làm", icon: "💼", name: (r) => r.tieu_de, keys: ["tieu_de", "don_vi", "ngay_dang"] },
  Viec_lam_ngoai_nuoc: { hash: "abroad", unit: "đơn hàng đi làm việc ở nước ngoài", icon: "🌏", name: (r) => [r.thi_truong, r.ten_don_hang].filter(Boolean).join(" – "), keys: ["thi_truong", "ten_don_hang", "doanh_nghiep"] },
  Hoc_nghe: { hash: "training", unit: "khóa học nghề", icon: "🎓", name: (r) => r.ten_khoa, keys: ["ten_khoa", "co_so", "khai_giang"] },
  Chinh_sach: { hash: "policies", unit: "chính sách hỗ trợ", icon: "📋", name: (r) => r.tieu_de, keys: ["nhom", "tieu_de"] },
  Tai_lieu: { hash: "docs", unit: "văn bản, biểu mẫu", icon: "📄", name: (r) => r.ten, keys: ["ten", "so_hieu"] },
};
const WD = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const key = (tab, r) => createHash("sha1").update(tab + "|" + WATCH[tab].keys.map((k) => (r[k] || "").toLowerCase().replace(/\s+/g, " ").trim()).join("|")).digest("hex");
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// Giờ Việt Nam (UTC+7)
const vn = () => { const d = new Date(Date.now() + 7 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours() } };
const dayNum = (y, m, d) => Math.round(Date.UTC(y, m, d) / 864e5);

async function claim(eventKey) {
  const r = await db().sql`INSERT INTO sent_events (event_key) VALUES (${eventKey}) ON CONFLICT DO NOTHING RETURNING event_key`;
  return r.length > 0;
}

async function newItems() {
  const sql = db().sql;
  const found = [];
  for (const tab of Object.keys(WATCH)) {
    const res = await fetchTab(tab);
    if (!res || !res.rows.length) continue;
    const rows = res.rows.filter((r) => WATCH[tab].name(r));
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM seen_items WHERE tab = ${tab}`;
    const keys = [...new Set(rows.map((r) => key(tab, r)))];
    const inserted = await sql`INSERT INTO seen_items (tab, item_key) SELECT ${tab}, k FROM unnest(${keys}::text[]) AS k ON CONFLICT DO NOTHING RETURNING item_key`;
    if (n === 0) continue; // lần đầu: chỉ ghi nhận, không báo
    const fresh = new Set(inserted.map((x) => x.item_key));
    const items = rows.filter((r) => fresh.has(key(tab, r)));
    if (items.length) found.push({ tab, items });
  }
  return found;
}

function newsPayload(found) {
  const total = found.reduce((a, f) => a + f.items.length, 0);
  const main = [...found].sort((a, b) => b.items.length - a.items.length)[0];
  const w = WATCH[main.tab];
  if (found.length === 1) {
    return {
      title: `${w.icon} ${main.items.length} ${w.unit} mới`,
      body: cut(main.items.slice(0, 3).map((r) => "• " + w.name(r)).join("\n"), 230),
      url: "/#" + w.hash, tag: "new-" + w.hash,
    };
  }
  return {
    title: `🔔 Có ${total} thông tin mới trên Cẩm nang việc làm`,
    body: cut(found.map((f) => `${WATCH[f.tab].icon} ${f.items.length} ${WATCH[f.tab].unit}`).join(" · ") + "\n• " + w.name(main.items[0]), 230),
    url: "/#" + w.hash, tag: "new-info",
  };
}

async function jobFair() {
  const res = await fetchTab("Cau_hinh");
  if (!res) return null;
  const cfg = Object.fromEntries(res.rows.map((r) => [r.key, r.value || ""]));
  const now = vn(), today = dayNum(now.y, now.m, now.d);
  const dates = String(cfg.san_ngay || "").split(/[;|\n,]+/).map((s) => /^\s*(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})\s*$/.exec(s)).filter(Boolean)
    .map((m) => ({ y: +m[3], m: +m[2] - 1, d: +m[1] })).map((x) => ({ ...x, n: dayNum(x.y, x.m, x.d) })).filter((x) => x.n >= today).sort((a, b) => a.n - b.n);
  const next = dates[0];
  if (!next) return null;
  const diff = next.n - today;
  const ds = `${String(next.d).padStart(2, "0")}/${String(next.m + 1).padStart(2, "0")}/${next.y}`;
  const wd = WD[new Date(Date.UTC(next.y, next.m, next.d)).getUTCDay()];
  const name = cfg.san_ten || "Phiên giao dịch việc làm";
  const where = (cfg.san_dia_diem || "").replace(/\s*\*\s*/g, " · ").replace(/^ · /, "");
  const when = [cfg.san_gio, `${wd}, ${ds}`].filter(Boolean).join(" · ");
  const base = { url: "/#home", tag: "gdvl-" + ds };
  // Hôm nay: từ 6h sáng; ngày mai: từ 8h sáng hôm trước; lịch mới: khi phát hiện ngày mới (còn ≥ 2 ngày)
  if (diff === 0 && now.h >= 6 && now.h < 18 && (await claim(`san:${ds}:d0`)))
    return { ...base, title: `📅 HÔM NAY: ${name}`, body: cut(`${when}${where ? "\n📍 " + where : ""}`, 230) };
  if (diff === 1 && now.h >= 8 && now.h < 21 && (await claim(`san:${ds}:d1`)))
    return { ...base, title: `📅 Ngày mai: ${name}`, body: cut(`${when}${where ? "\n📍 " + where : ""}\nMang theo hồ sơ xin việc để được phỏng vấn trực tiếp.`, 230) };
  if (diff >= 2 && now.h >= 7 && now.h < 21 && (await claim(`san:${ds}:new`)))
    return { ...base, title: `📅 Lịch ${name}`, body: cut(`${when} (còn ${diff} ngày)${where ? "\n📍 " + where : ""}`, 230) };
  return null;
}

export default async () => {
  const started = Date.now();
  try {
    const [subs] = await db().sql`SELECT count(*)::int AS n FROM push_subscriptions`;
    // Chưa có ai đăng ký thì không "dùng" lượt nhắc lịch phiên GDVL
    const fair = subs.n > 0 ? await jobFair().catch((e) => (console.error("jobFair", e?.message), null)) : null;
    // Ban đêm (22h–6h) không kiểm tra tin mới: thông tin mới sẽ được gộp và báo vào sáng hôm sau.
    const h = vn().h;
    const found = h >= 6 && h < 22 ? await newItems().catch((e) => (console.error("newItems", e?.message), [])) : [];
    const deadline = started + 26000;
    if (subs.n === 0) return console.log("no subscribers", { fair: !!fair, found: found.length });
    if (fair) console.log("fair", await sendToAll(fair, { deadline }));
    if (found.length) {
      console.log("news", await sendToAll(newsPayload(found), { deadline }));
    }
  } catch (e) {
    console.error("push-check failed", e?.message);
  }
};

export const config = { schedule: "*/20 * * * *" };
