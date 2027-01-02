-- Đăng ký nhận thông báo đẩy (Web Push) từ ứng dụng đã cài lên màn hình điện thoại
CREATE TABLE push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_sent_at TIMESTAMPTZ
);

-- Cấu hình nội bộ (khóa VAPID tự sinh lần đầu)
CREATE TABLE app_kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Các mục đã thấy trên bảng tính, để nhận biết thông tin mới
CREATE TABLE seen_items (
  tab TEXT NOT NULL,
  item_key TEXT NOT NULL,
  first_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tab, item_key)
);

-- Các thông báo đã gửi (nhắc lịch phiên GDVL...), tránh gửi trùng
CREATE TABLE sent_events (
  event_key TEXT PRIMARY KEY,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
