// API thông báo đẩy: lấy khóa công khai, đăng ký / hủy đăng ký thiết bị nhận thông báo.
import { getVapid, saveSubscription, removeSubscription } from "../shared/push.mjs";

const noStore = { "Cache-Control": "no-store" };

export default async (req) => {
  const { pathname } = new URL(req.url);
  try {
    if (pathname === "/api/push/key") {
      if (req.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
      return Response.json({ publicKey: (await getVapid()).publicKey }, { headers: noStore });
    }
    if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
    const body = await req.json().catch(() => null);
    if (pathname === "/api/push/subscribe") {
      const ok = await saveSubscription(body?.subscription, req.headers.get("user-agent"));
      return Response.json({ ok }, { status: ok ? 200 : 400, headers: noStore });
    }
    if (pathname === "/api/push/unsubscribe") {
      await removeSubscription(body?.endpoint);
      return Response.json({ ok: true }, { headers: noStore });
    }
  } catch (e) {
    console.error("push api", e?.message);
    return Response.json({ error: "Không thực hiện được, vui lòng thử lại." }, { status: 500, headers: noStore });
  }
  return Response.json({ error: "Không tìm thấy" }, { status: 404, headers: noStore });
};

export const config = { path: ["/api/push/key", "/api/push/subscribe", "/api/push/unsubscribe"] };
