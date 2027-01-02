// Thông báo đẩy (Web Push): khóa VAPID, lưu đăng ký và gửi thông báo tới các thiết bị đã cài ứng dụng.
import { getDatabase } from "@netlify/database";
import { generateVAPIDKeys, sendNotification } from "web-push";

let _db;
export const db = () => (_db ||= getDatabase());

let vapid = null;
// Khóa VAPID được tự sinh một lần và lưu trong cơ sở dữ liệu (không cần cấu hình thêm).
export async function getVapid() {
  if (vapid) return vapid;
  const sql = db().sql;
  let [row] = await sql`SELECT value FROM app_kv WHERE key = 'vapid'`;
  if (!row) {
    const k = generateVAPIDKeys();
    await sql`INSERT INTO app_kv (key, value) VALUES ('vapid', ${JSON.stringify(k)}) ON CONFLICT (key) DO NOTHING`;
    [row] = await sql`SELECT value FROM app_kv WHERE key = 'vapid'`;
  }
  vapid = JSON.parse(row.value);
  return vapid;
}

export async function saveSubscription(sub, ua) {
  const endpoint = String(sub?.endpoint || "");
  const p256dh = String(sub?.keys?.p256dh || ""), auth = String(sub?.keys?.auth || "");
  if (!/^https:\/\/[^\s]{10,1000}$/.test(endpoint) || !p256dh || !auth || p256dh.length > 200 || auth.length > 100) return false;
  await db().sql`INSERT INTO push_subscriptions (endpoint, p256dh, auth, user_agent) VALUES (${endpoint}, ${p256dh}, ${auth}, ${String(ua || "").slice(0, 300)})
    ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`;
  return true;
}

export async function removeSubscription(endpoint) {
  await db().sql`DELETE FROM push_subscriptions WHERE endpoint = ${String(endpoint || "")}`;
}

// Gửi tới mọi thiết bị; xóa đăng ký đã hết hạn (404/410). payload: { title, body, url, tag }
export async function sendToAll(payload, { deadline = Date.now() + 22000 } = {}) {
  const { publicKey, privateKey } = await getVapid();
  const subs = await db().sql`SELECT endpoint, p256dh, auth FROM push_subscriptions`;
  const data = JSON.stringify(payload);
  const opts = { TTL: 86400, urgency: "normal", timeout: 8000, vapidDetails: { subject: "https://camnangvieclamdanhchothanhnien.io.vn", publicKey, privateKey } };
  let ok = 0, gone = 0, i = 0;
  const worker = async () => {
    while (i < subs.length && Date.now() < deadline) {
      const s = subs[i++];
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, data, opts);
        ok++;
      } catch (e) {
        if (e?.statusCode === 404 || e?.statusCode === 410) { gone++; await removeSubscription(s.endpoint).catch(() => {}) }
        else console.error("push error", e?.statusCode, e?.message);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(30, subs.length) }, worker));
  return { total: subs.length, ok, gone };
}
