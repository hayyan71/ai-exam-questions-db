<div dir="rtl">

# سؤالات دانشگاهی با هوش مصنوعی

مجموعه‌ای از سؤالات دانشگاهی برای مطالعه و تمرین دانشجویان. سؤال‌ها با کمک هوش مصنوعی تولید شده‌اند و چند مدل هوش مصنوعی آن‌ها را ارزیابی می‌کنند.

> **توجه:** برچسب‌ها نظر مدل‌ها هستند، نه تأیید نهایی انسانی، و درستی علمی سؤال را تضمین نمی‌کنند.

## راهنمای استفاده

1. درس و سپس فصل را انتخاب کنید.
2. سؤال‌های فصل به ترتیب شماره، زیر هم نمایش داده می‌شوند.
3. هر کارت شامل شماره‌ی سؤال، برچسب‌های چهار مدل (ChatGPT، Claude، Gemini و DeepSeek) و متن سؤال است.
4. اگر برچسبی زیرخط نقطه‌چین دارد، برای دیدن توضیح روی آن کلیک کنید.

| برچسب | نمایش | معنا |
|---|---|---|
| `approved` | تأیید (سبز) | مدل ایراد اساسی پیدا نکرده است |
| `rejected` | رد (قرمز) | به نظر مدل، سؤال ایراد اساسی دارد |
| `needs_review` | نیازمند بررسی (زرد) | ابهام یا ایرادی هست که باید بررسی شود |
| `not_reviewed` | بررسی‌نشده (خاکستری) | ارزیابی ثبت نشده است |

## راه‌اندازی روی حساب Cloudflare شخصی

پیش‌نیازها: Git، حساب Cloudflare و Node.js نسخه‌ی `^22.19.0 || ^24.11.0 || >=26.0.0` همراه npm.

### ۱. دریافت کد و نصب
<div dir="ltr">

```bash
git clone https://github.com/hayyan71/ai-exam-questions-db.git
cd ai-exam-questions-db/api
npm ci
npx cf auth login
```

</div>

### ۲. ساخت دیتابیس
<div dir="ltr">

```bash
npx cf d1 create --name ai-exam-questions-db
```

</div>
شناسه‌ی (ID) دیتابیس ساخته‌شده را یادداشت کنید.

### ۳. اجرای فایل‌های SQL
ترتیب مهم است: اول `databases/schema.sql` (جدول‌ها و ایندکس‌های `subjects`، `chapters`، `questions` و `reviews`) و بعد `databases/gemini-code-1798211114680.sql` (فصل ۱۷ و ۱۵ سؤال آن).

ساده‌ترین راه در همه‌ی سیستم‌عامل‌ها: در داشبورد Cloudflare دیتابیس D1 خود را باز کنید و در بخش **Console** محتوای هر فایل را جای‌گذاری و اجرا کنید.

یا در Linux و macOS از پوشه‌ی `api`:
<div dir="ltr">

```bash
npx cf d1 query YOUR_DATABASE_ID --sql "$(sed '1s/^\xEF\xBB\xBF//' ../databases/schema.sql)"
npx cf d1 query YOUR_DATABASE_ID --sql "$(cat ../databases/gemini-code-1798211114680.sql)"
```

</div>

### ۴. تنظیم Worker
- در `api/cloudflare.config.ts` مقدار `id` دیتابیس را با شناسه‌ی خودتان عوض کنید. نام binding (`ai_exam_questions_db`) را تغییر ندهید. اگر نام دیتابیس دیگری انتخاب کرده‌اید، `name` آن را هم اصلاح کنید.
- نام Worker برابر `ai-exam-questions-api` است.
- در `api/src/index.ts`، در `ALLOWED_ORIGINS`، مقدار `https://hayyan71.github.io` را با آدرس سایت خودتان (بدون مسیر) عوض کنید.

### ۵. استقرار
<div dir="ltr">

```bash
npm run deploy
```

</div>

### ۶. اتصال سایت
در `config.js` مقدار `API_BASE` را آدرسی بگذارید که استقرار چاپ می‌کند:
<div dir="ltr">

```js
API_BASE: "https://ai-exam-questions-api.YOUR_SUBDOMAIN.workers.dev",
```

</div>

## انتشار سایت

- **GitHub Pages:** کد را در مخزن خودتان Push کنید و در Settings ← Pages گزینه‌ی Deploy from a branch، شاخه‌ی `main` و پوشه‌ی `/ (root)` را انتخاب کنید.
- **هاست شخصی:** فایل‌های `index.html`، `style.css`، `config.js` و `app.js` را آپلود کنید.
- **آزمایش محلی:** در ریشه‌ی پروژه `python -m http.server 8000` را اجرا و `http://localhost:8000` را باز کنید (به Python 3 نیاز دارد).

## دستورهای توسعه (در پوشه‌ی `api`)

| دستور | کار |
|---|---|
| `npm run dev` | اجرای محلی Worker |
| `npm run build` | ساخت پروژه |
| `npm run deploy` | استقرار |
| `npm run check` | بررسی نوع‌ها، قالب و lint |
| `npm run test` | اجرای تست‌ها |

## فناوری‌ها و ساختار

HTML، CSS و JavaScript؛ Marked، DOMPurify و KaTeX؛ Cloudflare Workers و D1؛ TypeScript، `cf`، Vite+ و Vitest.

| مسیر | نقش |
|---|---|
| `index.html`، `style.css`، `app.js` | رابط کاربری |
| `config.js` | آدرس API و نام فیلدها |
| `api/src/` | کد Worker |
| `api/test/` | تست‌ها |
| `api/cloudflare.config.ts` | تنظیمات Worker |
| `databases/` | فایل‌های SQL |

## نقش هوش مصنوعی در کد

کد این پروژه با کمک هوش مصنوعی نوشته شده است.

</div>
