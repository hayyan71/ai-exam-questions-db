import { env } from "cloudflare:workers";

const ALLOWED_ORIGINS = new Set([
	"https://hayyan71.github.io",
	"http://localhost:8000",
	"http://localhost:5173",
]);

function json(data: unknown, status = 200, origin: string | null = null) {
	const headers = new Headers({
		"Content-Type": "application/json; charset=utf-8",
		"Cache-Control": "no-store",
	});

	if (origin && ALLOWED_ORIGINS.has(origin)) {
		headers.set("Access-Control-Allow-Origin", origin);
		headers.set("Vary", "Origin");
	}

	return new Response(JSON.stringify(data), { status, headers });
}

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);
		const origin = request.headers.get("Origin");

		if (request.method === "OPTIONS") {
			if (!origin || !ALLOWED_ORIGINS.has(origin)) {
				return new Response(null, { status: 403 });
			}

			return new Response(null, {
				status: 204,
				headers: {
					"Access-Control-Allow-Origin": origin,
					"Access-Control-Allow-Methods": "GET, OPTIONS",
					"Access-Control-Allow-Headers": "Content-Type",
					"Access-Control-Max-Age": "86400",
					Vary: "Origin",
				},
			});
		}

		if (request.method !== "GET") {
			return json({ error: "Method not allowed" }, 405, origin);
		}

		try {
			if (url.pathname === "/subjects") {
				const result = await env.ai_exam_questions_db
					.prepare("SELECT id, name FROM subjects ORDER BY id")
					.all();

				return json(result.results, 200, origin);
			}

			if (url.pathname === "/chapters") {
				const subjectId = Number(url.searchParams.get("subject_id"));

				if (!Number.isSafeInteger(subjectId) || subjectId <= 0) {
					return json({ error: "Invalid subject_id" }, 400, origin);
				}

				const result = await env.ai_exam_questions_db
					.prepare(
						`SELECT id, number, name
						 FROM chapters
						 WHERE subject_id = ?
						 ORDER BY number,id`,
					)
					.bind(subjectId)
					.all();

				return json(result.results, 200, origin);
			}

			if (url.pathname === "/questions") {
				const chapterId = Number(url.searchParams.get("chapter_id"));

				if (!Number.isSafeInteger(chapterId) || chapterId <= 0) {
					return json({ error: "Invalid chapter_id" }, 400, origin);
				}

				const result = await env.ai_exam_questions_db
					.prepare(
						`SELECT
							q.id,
							q.number,
							q.body,
							r.model,
							r.status,
							r.note
						FROM questions q
						LEFT JOIN reviews r ON r.question_id = q.id
						WHERE q.chapter_id = ?
						ORDER BY q.number, q.id`,
					)
					.bind(chapterId)
					.all<{
						id: number;
						number: number | null;
						body: string;
						model: string | null;
						status: string | null;
						note: string | null;
					}>();

				const questions = new Map<
					number,
					{
						id: number;
						number: number | null;
						body: string;
						reviews: Array<{
							model: string;
							status: string;
							note: string | null;
						}>;
					}
				>();

				for (const row of result.results) {
					let question = questions.get(row.id);

					if (!question) {
						question = {
							id: row.id,
							number: row.number,
							body: row.body,
							reviews: [],
						};
						questions.set(row.id, question);
					}

					if (row.model !== null && row.status !== null) {
						question.reviews.push({
							model: row.model,
							status: row.status,
							note: row.note,
						});
					}
				}

				return json([...questions.values()], 200, origin);
			}

			return json({ error: "Not found" }, 404, origin);
		} catch (error) {
			console.error("API error:", error);
			return json({ error: "Internal server error" }, 500, origin);
		}
	},
} satisfies ExportedHandler;
