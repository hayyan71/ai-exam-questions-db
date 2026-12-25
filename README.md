# بانک سؤالات امتحانی

## اتصال به Worker
در `config.js` مقدار `API_BASE`، مسیرها و نام فیلدها را تنظیم کنید. قرارداد فرضی فعلی:

| درخواست | هر ردیف پاسخ |
|---|---|
| `GET /subjects` | `id, name` |
| `GET /chapters?subject_id=` | `id, name` |
| `GET /questions?chapter_id=` | `id, number, body, reviews: [{model, status, note}]` |

پاسخ می‌تواند آرایه، `{results: []}` یا `{data: []}` باشد. ترتیب ردیف‌ها را Worker تعیین می‌کند.
مقادیر `status`: `approved`، `rejected`، `needs_review`، `not_reviewed`.

Worker باید هدر CORS بفرستد (بدون مسیر مخزن):

    Access-Control-Allow-Origin: https://USERNAME.github.io

## انتشار
1. محتوای این پوشه را در ریشه‌ی مخزن GitHub قرار دهید.
2. Settings ← Pages ← Deploy from a branch ← `main` / `(root)`.

## اجرای محلی
`python3 -m http.server` و سپس `http://localhost:8000` (این origin هم باید در CORS مجاز باشد).
