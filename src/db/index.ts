import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { getStoragePath } from '../utils/storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Connect to SQLite database
let dbInstance = new Database(path.join(getStoragePath(), 'studyhub.db'));

// Export a proxy object so we can reconnect without changing imports
const db = {
  prepare: (sql: string) => dbInstance.prepare(sql),
  exec: (sql: string) => dbInstance.exec(sql),
  transaction: (fn: any) => dbInstance.transaction(fn),
  pragma: (sql: string) => dbInstance.pragma(sql),
  close: () => dbInstance.close(),
  reconnect: () => {
    dbInstance = new Database(path.join(getStoragePath(), 'studyhub.db'));
  }
};

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    professor TEXT,
    progress INTEGER DEFAULT 0,
    status TEXT DEFAULT 'In Progress',
    icon TEXT,
    color TEXT
  );

  CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    subject_id INTEGER,
    due_date TEXT,
    status TEXT DEFAULT 'Pending',
    grade TEXT,
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    subject_id INTEGER,
    start_time TEXT,
    topic TEXT,
    questions_count INTEGER,
    duration_mins INTEGER,
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT,
    subject_id INTEGER,
    edited_at TEXT,
    pages INTEGER,
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    project_id INTEGER,
    due_date TEXT,
    priority TEXT DEFAULT 'Medium',
    completed BOOLEAN DEFAULT 0,
    assignee TEXT,
    is_group_task BOOLEAN DEFAULT 0,
    FOREIGN KEY(project_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS syllabus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER,
    topic TEXT NOT NULL,
    is_completed BOOLEAN DEFAULT 0,
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    type TEXT DEFAULT 'link',
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS vault (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER,
    title TEXT NOT NULL,
    file_url TEXT,
    file_type TEXT,
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS study_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER,
    duration_minutes INTEGER NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY(subject_id) REFERENCES subjects(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    message TEXT,
    type TEXT DEFAULT 'system',
    is_read INTEGER DEFAULT 0,
    scheduled_for TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS push_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    endpoint TEXT UNIQUE NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS system_kv (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS global_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    days_offset INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT DEFAULT 'Student',
    email TEXT DEFAULT 'student@studyhub.com',
    theme TEXT DEFAULT 'dark',
    email_notifications BOOLEAN DEFAULT 1,
    push_notifications BOOLEAN DEFAULT 1,
    profile_pic TEXT,
    last_active_date TEXT,
    current_streak INTEGER DEFAULT 0
  );
`);

// Helper to add columns safely
const addColumnIfNotExists = (tableName: string, columnName: string, columnDef: string) => {
  const columns = db.pragma(`table_info(${tableName})`) as any[];
  if (!columns.some(c => c.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef}`);
  }
};

const normalizeLegacyStatuses = () => {
  db.exec(`
    UPDATE tasks
    SET status = CASE
      WHEN status IS NULL OR TRIM(status) = '' THEN CASE WHEN completed = 1 THEN 'Completed' ELSE 'Pending' END
      WHEN LOWER(status) IN ('submitted', 'graded', 'done', 'finished') THEN 'Completed'
      ELSE 'Pending'
    END,
        completed = CASE WHEN COALESCE(status, '') IN ('Completed', 'Submitted', 'Graded', 'Done', 'Finished') OR completed = 1 THEN 1 ELSE 0 END
    WHERE status IS NOT NULL OR completed IS NOT NULL;

    UPDATE assignments
    SET status = CASE
      WHEN LOWER(COALESCE(status, '')) IN ('submitted') THEN 'Submitted'
      WHEN LOWER(COALESCE(status, '')) IN ('completed', 'graded', 'done', 'finished') THEN 'Completed'
      ELSE 'Pending'
    END
    WHERE status IS NOT NULL OR id > 0;

    UPDATE quizzes
    SET status = CASE
      WHEN LOWER(COALESCE(status, '')) IN ('completed', 'submitted', 'graded', 'done', 'finished') THEN 'Completed'
      ELSE 'Pending'
    END
    WHERE status IS NOT NULL OR id > 0;
  `);
};

// Seed settings if empty
const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get() as { count: number };
if (settingsCount.count === 0) {
  db.prepare('INSERT INTO settings (user_name, email, theme, email_notifications, push_notifications) VALUES (?, ?, ?, ?, ?)').run('Student', 'student@studyhub.com', 'dark', 1, 1);
}

addColumnIfNotExists('notes', 'file_url', 'TEXT');
addColumnIfNotExists('notes', 'file_type', 'TEXT');
addColumnIfNotExists('notes', 'is_pinned', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('subjects', 'is_pinned', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('quizzes', 'is_pinned', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('assignments', 'is_pinned', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('tasks', 'is_pinned', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('assignments', 'file_url', 'TEXT');
addColumnIfNotExists('assignments', 'file_type', 'TEXT');
addColumnIfNotExists('tasks', 'assignee', 'TEXT');
addColumnIfNotExists('tasks', 'is_group_task', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('tasks', 'task_type', "TEXT DEFAULT 'Task'");
addColumnIfNotExists('tasks', 'is_required', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('tasks', 'file_url', 'TEXT');
addColumnIfNotExists('tasks', 'file_name', 'TEXT');
addColumnIfNotExists('assignments', 'is_required', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('assignments', 'term', "TEXT DEFAULT 'Pre-Mids'");
addColumnIfNotExists('quizzes', 'is_required', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('tasks', 'status', "TEXT DEFAULT 'Pending'");
addColumnIfNotExists('quizzes', 'status', "TEXT DEFAULT 'Pending'");
addColumnIfNotExists('quizzes', 'term', "TEXT DEFAULT 'Pre-Mids'");
addColumnIfNotExists('quizzes', 'notes', 'TEXT');
addColumnIfNotExists('quizzes', 'file_url', 'TEXT');
addColumnIfNotExists('quizzes', 'file_name', 'TEXT');
addColumnIfNotExists('subjects', 'expected_assignments', 'INTEGER DEFAULT 0');
addColumnIfNotExists('subjects', 'expected_quizzes', 'INTEGER DEFAULT 0');
addColumnIfNotExists('subjects', 'expected_projects', 'INTEGER DEFAULT 0');
addColumnIfNotExists('settings', 'profile_pic', 'TEXT');
addColumnIfNotExists('settings', 'auto_backup_enabled', 'BOOLEAN DEFAULT 0');
addColumnIfNotExists('settings', 'backup_path', 'TEXT');
addColumnIfNotExists('settings', 'last_active_date', 'TEXT');
addColumnIfNotExists('settings', 'current_streak', 'INTEGER DEFAULT 0');
addColumnIfNotExists('assignments', 'template_id', 'INTEGER');
addColumnIfNotExists('quizzes', 'template_id', 'INTEGER');
addColumnIfNotExists('tasks', 'template_id', 'INTEGER');

normalizeLegacyStatuses();

// Mock seed data removed per user request
export default db;
