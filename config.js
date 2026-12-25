// تنها فایلی که برای اتصال به Worker باید تنظیم شود.
// مسیرها و نام فیلدها فرضی‌اند؛ آن‌ها را با API واقعی تطبیق دهید.
window.CONFIG = {
  API_BASE: "https://ai-exam-questions-api.hayyan71.workers.dev", // مثلا https://my-worker.example.workers.dev
  endpoints: {
    subjects: () => "/subjects",
    chapters: (subjectId) => `/chapters?subject_id=${encodeURIComponent(subjectId)}`,
    questions: (chapterId) => `/questions?chapter_id=${encodeURIComponent(chapterId)}`,
  },
  fields: {
    id: "id",
    subjectName: "name",
    chapterName: "name",
    number: "number",
    body: "body",
    reviews: "reviews", // آرایه‌ی [{model, status, note}]
  },
};


