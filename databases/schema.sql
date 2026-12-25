PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chapters (
    id INTEGER PRIMARY KEY,
    subject_id INTEGER NOT NULL REFERENCES subjects(id),
    number INTEGER NOT NULL,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY,
    chapter_id INTEGER NOT NULL REFERENCES chapters(id),
    number INTEGER NOT NULL,
    body TEXT NOT NULL,
    UNIQUE (chapter_id, number)
);

CREATE TABLE IF NOT EXISTS reviews (
    question_id INTEGER NOT NULL REFERENCES questions(id),
    model TEXT NOT NULL CHECK (
        model IN ('ChatGPT', 'Claude', 'Gemini', 'DeepSeek')
    ),
    status TEXT NOT NULL CHECK (
        status IN ('approved', 'rejected', 'needs_review', 'not_reviewed')
    ),
    note TEXT,
    PRIMARY KEY (question_id, model)
);

CREATE INDEX IF NOT EXISTS idx_chapters_subject
    ON chapters(subject_id);

CREATE INDEX IF NOT EXISTS idx_questions_chapter
    ON questions(chapter_id);
