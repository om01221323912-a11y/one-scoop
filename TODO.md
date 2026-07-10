# TODO - هوست Frontend + Backend

## الخطوة 1: تشغيل API server
- [ ] تجهيز متغيرات env المطلوبة لـ `artifacts/api-server` (خصوصًا: PORT, ADMIN_EMAIL/ADMIN_PASSWORD في prod، إعداد DB عبر `@workspace/db` إن لزم)
- [ ] تشغيل سيرفر الـ api-server

## الخطوة 2: تشغيل Frontend
- [ ] تجهيز متغيرات env المطلوبة لـ `artifacts/one-scoop` (خصوصًا: PORT, BASE_PATH)
- [ ] تشغيل Vite للـ one-scoop

## الخطوة 3: التأكد من الربط عبر Proxy
- [ ] فتح Frontend والتأكد أن طلبات `GET /api/products` و `GET /api/categories` ناجحة

## الخطوة 4: حل مشاكل شائعة (إن وجدت)
- [ ] لو ظهرت أخطاء env (PORT/BASE_PATH) إصلاحها
- [ ] لو ظهرت مشاكل DB أو migrations

