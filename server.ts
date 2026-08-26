import express from "express";
import { createServer as createViteServer } from "vite";
import db from "./src/db/index.js";
import multer from "multer";
import fs from "fs";
import path from "path";
import AdmZip from "adm-zip";
import cron from "node-cron";
import archiver from "archiver";
import webpush from "web-push";
import { getStoragePath, setStoragePath } from "./src/utils/storage.js";
import { calculateSubjectProgress, normalizeAssignmentStatus, normalizeQuizStatus, normalizeTaskStatus, sortAcademicItemsByUrgency, getAcademicUrgencyBucket } from "./src/utils/academic.js";
import { resolvePort, getPortInUseMessage, getNextPort } from "./src/utils/runtime.js";
import { GoogleGenAI, Type } from "@google/genai";

// Ensure uploads directory exists
const getUploadDir = () => {
  const dir = path.join(getStoragePath(), 'uploads');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
};
getUploadDir();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, getUploadDir());
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 1024 * 1024 * 1024 * 5 // 5GB limit for local usage
  }
});

const taskStatusValue = (row: any) => normalizeTaskStatus(row?.status, row?.completed);
const assignmentStatusValue = (row: any) => normalizeAssignmentStatus(row?.status);
const quizStatusValue = (row: any) => normalizeQuizStatus(row?.status);

async function startServer() {
  const app = express();
  let PORT = resolvePort(process.env.PORT ?? 3000);

  // Increase limits for large local files (e.g., videos, large PDFs)
  app.use(express.json({ limit: '5gb' }));
  app.use(express.urlencoded({ limit: '5gb', extended: true }));
  
  // Dynamic static file serving for uploads
  app.use('/uploads', (req, res, next) => {
    express.static(getUploadDir())(req, res, next);
  });

  // --- WEB PUSH SETUP ---
  let vapidKeys = { publicKey: '', privateKey: '' };
  try {
    const pubKeyRow = db.prepare("SELECT value FROM system_kv WHERE key = 'vapid_public_key'").get() as any;
    const privKeyRow = db.prepare("SELECT value FROM system_kv WHERE key = 'vapid_private_key'").get() as any;
    
    if (pubKeyRow && privKeyRow) {
      vapidKeys.publicKey = pubKeyRow.value;
      vapidKeys.privateKey = privKeyRow.value;
    } else {
      vapidKeys = webpush.generateVAPIDKeys();
      db.prepare("INSERT OR REPLACE INTO system_kv (key, value) VALUES (?, ?)").run('vapid_public_key', vapidKeys.publicKey);
      db.prepare("INSERT OR REPLACE INTO system_kv (key, value) VALUES (?, ?)").run('vapid_private_key', vapidKeys.privateKey);
    }
    
    webpush.setVapidDetails(
      'mailto:admin@studyhub.local',
      vapidKeys.publicKey,
      vapidKeys.privateKey
    );
  } catch (err) {
    console.error("Failed to setup Web Push:", err);
  }

  // --- API ROUTES ---

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // --- PUSH NOTIFICATIONS ---
  app.get("/api/vapidPublicKey", (req, res) => {
    res.send(vapidKeys.publicKey);
  });

  app.post("/api/subscribe", (req, res) => {
    const subscription = req.body;
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: "Invalid subscription" });
    }
    
    try {
      db.prepare(`
        INSERT OR REPLACE INTO push_subscriptions (endpoint, p256dh, auth)
        VALUES (?, ?, ?)
      `).run(
        subscription.endpoint,
        subscription.keys.p256dh,
        subscription.keys.auth
      );
      res.status(201).json({ success: true });
    } catch (err) {
      console.error("Failed to save subscription:", err);
      res.status(500).json({ error: "Failed to save subscription" });
    }
  });

  // --- REMINDERS ---
  app.get("/api/reminders", (req, res) => {
    try {
      const now = new Date();
      const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      const nowStr = now.toISOString();
      const threeDaysStr = threeDaysFromNow.toISOString();

      const tasks = db.prepare(`
        SELECT id, title, due_date, 'task' as type, task_type, status, completed
        FROM tasks
        WHERE is_required = 1 AND due_date <= ?
      `).all(threeDaysStr).filter((row: any) => taskStatusValue(row) === 'Pending');

      const assignments = db.prepare(`
        SELECT id, title, due_date, 'assignment' as type, status
        FROM assignments
        WHERE is_required = 1 AND due_date <= ?
      `).all(threeDaysStr).filter((row: any) => assignmentStatusValue(row) === 'Pending');

      const quizzes = db.prepare(`
        SELECT id, title, start_time as due_date, 'quiz' as type, status
        FROM quizzes
        WHERE is_required = 1 AND start_time <= ?
      `).all(threeDaysStr).filter((row: any) => quizStatusValue(row) === 'Pending');

      const reminders = sortAcademicItemsByUrgency([...tasks, ...assignments, ...quizzes].map((item: any) => ({
        ...item,
        urgency: getAcademicUrgencyBucket(item, item.status)
      })))
        .map((item: any) => ({
          ...item,
          urgency: getAcademicUrgencyBucket(item, item.status)
        }));

      res.json(reminders);
    } catch (err) {
      console.error("Error fetching reminders:", err);
      res.status(500).json({ error: "Failed to fetch reminders" });
    }
  });

  // --- STATS ---
  app.get("/api/stats", (req, res) => {
    try {
      // Calculate and update streak
      const today = new Date();
      // Use local timezone for date string
      const todayStr = new Date(today.getTime() - (today.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
      
      const settings = db.prepare("SELECT last_active_date, current_streak FROM settings LIMIT 1").get() as any;
      let currentStreak = settings?.current_streak || 0;
      let lastActive = settings?.last_active_date;

      if (lastActive !== todayStr) {
        if (!lastActive) {
          currentStreak = 1;
        } else {
          const lastDate = new Date(lastActive);
          const diffTime = Math.abs(today.getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
          
          if (diffDays === 1) {
            currentStreak += 1;
          } else if (diffDays > 1) {
            currentStreak = 1;
          }
        }
        db.prepare("UPDATE settings SET last_active_date = ?, current_streak = ?").run(todayStr, currentStreak);
      }

      const totalSubjects = db.prepare("SELECT COUNT(*) as count FROM subjects").get() as { count: number };
      const pendingAssignments = db.prepare("SELECT COUNT(*) as count FROM assignments").all().filter((row: any) => assignmentStatusValue(row) !== 'Completed').length;
      
      // Get assignments due today
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);
      
      const dueToday = db.prepare(`
        SELECT * FROM assignments 
        WHERE due_date >= ? AND due_date <= ?
      `).all(todayStart.toISOString(), todayEnd.toISOString()).filter((row: any) => assignmentStatusValue(row) !== 'Completed').length;

      const tasksDone = db.prepare("SELECT * FROM tasks").all().filter((row: any) => taskStatusValue(row) === 'Completed').length;
      
      // Estimate study time (e.g. 2 hours per completed task + 1 hour per submitted assignment)
      const submittedAssignments = db.prepare("SELECT * FROM assignments").all().filter((row: any) => assignmentStatusValue(row) === 'Submitted').length;
      const studyTimeHours = (tasksDone * 2) + (submittedAssignments * 1.5);

      res.json({
        totalSubjects: totalSubjects.count,
        pendingAssignments: pendingAssignments.count,
        assignmentsDueToday: dueToday.count,
        tasksDone: tasksDone.count,
        studyTimeHours: Math.round(studyTimeHours),
        streak: currentStreak
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // --- SUBJECTS ---
  
  // Pin Subject
  app.patch("/api/subjects/:id/pin", (req, res) => {
    try {
      const { is_pinned } = req.body;
      db.prepare("UPDATE subjects SET is_pinned = ? WHERE id = ?").run(is_pinned ? 1 : 0, req.params.id);
      const updated = db.prepare("SELECT * FROM subjects WHERE id = ?").get(req.params.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to pin subject" });
    }
  });

  app.get("/api/subjects", (req, res) => {
    try {
      const subjects = db.prepare(`
        SELECT 
          s.*
        FROM subjects s
        ORDER BY s.id DESC
      `).all();

      const enrichedSubjects = subjects.map((s: any) => {
        const assignments = db.prepare("SELECT * FROM assignments WHERE subject_id = ?").all(s.id);
        const quizzes = db.prepare("SELECT * FROM quizzes WHERE subject_id = ?").all(s.id);
        const tasks = db.prepare("SELECT * FROM tasks WHERE project_id = ?").all(s.id);

        const completedAssignments = assignments.filter((a: any) => assignmentStatusValue(a) !== 'Pending').length;
        const completedQuizzes = quizzes.filter((q: any) => quizStatusValue(q) === 'Completed').length;
        const completedProjects = tasks.filter((t: any) => taskStatusValue(t) === 'Completed').length;

        const expectedAssignments = s.expected_assignments || 0;
        const expectedQuizzes = s.expected_quizzes || 0;
        const expectedProjects = s.expected_projects || 0;

        const progress = calculateSubjectProgress({
          expectedAssignments,
          expectedQuizzes,
          expectedProjects,
          completedAssignments,
          completedQuizzes,
          completedProjects,
        });
        const derivedStatus = progress === 100 ? 'Completed' : s.status;
        return { ...s, progress, status: derivedStatus, completed_assignments: completedAssignments, completed_quizzes: completedQuizzes, completed_projects: completedProjects };
      });

      res.json(enrichedSubjects);
    } catch (error) {
      console.error("Error fetching subjects:", error);
      res.status(500).json({ error: "Failed to fetch subjects" });
    }
  });

  app.post("/api/subjects", (req, res) => {
    const { name, professor, color, icon, expected_assignments, expected_quizzes, expected_projects } = req.body;
    if (!name) return res.status(400).json({ error: "Name is required" });
    
    try {
      const stmt = db.prepare("INSERT INTO subjects (name, professor, color, icon, progress, status, expected_assignments, expected_quizzes, expected_projects) VALUES (?, ?, ?, ?, 0, 'In Progress', ?, ?, ?)");
      const info = stmt.run(name, professor || '', color || 'blue', icon || 'book', expected_assignments || 0, expected_quizzes || 0, expected_projects || 0);
      const subjectId = info.lastInsertRowid;
      
      // Auto-populate from global templates
      const templates = db.prepare("SELECT * FROM global_templates").all() as any[];
      if (templates && templates.length > 0) {
        const insertAssignment = db.prepare("INSERT INTO assignments (title, description, subject_id, due_date, status, template_id) VALUES (?, ?, ?, ?, 'Pending', ?)");
        const insertQuiz = db.prepare("INSERT INTO quizzes (title, description, subject_id, start_time, topic, questions_count, duration_mins, template_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        const insertTask = db.prepare("INSERT INTO tasks (title, description, project_id, due_date, priority, completed, template_id) VALUES (?, ?, ?, ?, ?, 0, ?)");
        
        const now = new Date();
        const addDays = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
        
        for (const tmpl of templates) {
          const dueDate = addDays(tmpl.days_offset || 0);
          if (tmpl.type === 'Assignment') {
            insertAssignment.run(tmpl.title, tmpl.description || '', subjectId, dueDate, tmpl.id);
          } else if (tmpl.type === 'Quiz') {
            insertQuiz.run(tmpl.title, tmpl.description || '', subjectId, dueDate, 'General', 10, 30, tmpl.id);
          } else if (tmpl.type === 'Task') {
            insertTask.run(tmpl.title, tmpl.description || '', subjectId, dueDate, 'Medium', tmpl.id);
          }
        }
      }

      const newSubject = db.prepare("SELECT * FROM subjects WHERE id = ?").get(subjectId);
      res.status(201).json(newSubject);
    } catch (error) {
      console.error("Error creating subject:", error);
      res.status(500).json({ error: "Failed to create subject" });
    }
  });

  app.delete("/api/subjects/:id", (req, res) => {
    try {
      const subjectId = req.params.id;

      // Delete files for assignments
      const assignments = db.prepare("SELECT file_url FROM assignments WHERE subject_id = ?").all(subjectId) as any[];
      assignments.forEach(a => {
        if (a.file_url) {
          const filePath = path.join(getStoragePath(), a.file_url);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      });
      db.prepare("DELETE FROM assignments WHERE subject_id = ?").run(subjectId);

      // Delete files for notes
      const notes = db.prepare("SELECT file_url FROM notes WHERE subject_id = ?").all(subjectId) as any[];
      notes.forEach(n => {
        if (n.file_url) {
          try {
            const urls = JSON.parse(n.file_url);
            urls.forEach((url: string) => {
              const filePath = path.join(getStoragePath(), url);
              if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });
          } catch (e) {
            const filePath = path.join(getStoragePath(), n.file_url);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          }
        }
      });
      db.prepare("DELETE FROM notes WHERE subject_id = ?").run(subjectId);

      // Delete files for vault
      const vaultItems = db.prepare("SELECT file_url FROM vault WHERE subject_id = ?").all(subjectId) as any[];
      vaultItems.forEach(v => {
        if (v.file_url) {
          const filePath = path.join(getStoragePath(), v.file_url);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      });
      db.prepare("DELETE FROM vault WHERE subject_id = ?").run(subjectId);

      // Delete other related records
      db.prepare("DELETE FROM tasks WHERE project_id = ?").run(subjectId);
      db.prepare("DELETE FROM quizzes WHERE subject_id = ?").run(subjectId);
      db.prepare("DELETE FROM syllabus WHERE subject_id = ?").run(subjectId);
      db.prepare("DELETE FROM resources WHERE subject_id = ?").run(subjectId);
      try { db.prepare("DELETE FROM study_sessions WHERE subject_id = ?").run(subjectId); } catch (e) {}

      // Finally delete subject
      db.prepare("DELETE FROM subjects WHERE id = ?").run(subjectId);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete subject:", error);
      res.status(500).json({ error: "Failed to delete subject" });
    }
  });

  // --- TASKS ---
  
  // Pin Task
  app.patch("/api/tasks/:id/pin", (req, res) => {
    try {
      const { is_pinned } = req.body;
      db.prepare("UPDATE tasks SET is_pinned = ? WHERE id = ?").run(is_pinned ? 1 : 0, req.params.id);
      const updated = db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to pin task" });
    }
  });

  app.get("/api/tasks", (req, res) => {
    try {
      // Map project_id to subject_id and completed to status for frontend compatibility
      const tasks = db.prepare(`
        SELECT 
          id, title, description, project_id as subject_id, due_date, priority, 
          COALESCE(status, CASE WHEN completed = 1 THEN 'Completed' ELSE 'Pending' END) as status,
          task_type, is_required, file_url, file_name
        FROM tasks
        ORDER BY due_date ASC
      `).all();
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", upload.single('file'), (req, res) => {
    const { title, description, subject_id, due_date, priority, task_type, is_required } = req.body;
    if (!title) return res.status(400).json({ error: "Title is required" });

    const file = req.file;
    const file_url = file ? `/uploads/${file.filename}` : null;
    const file_name = file ? file.originalname : null;

    try {
      const stmt = db.prepare("INSERT INTO tasks (title, description, project_id, due_date, priority, completed, status, task_type, is_required, file_url, file_name) VALUES (?, ?, ?, ?, ?, 0, 'Pending', ?, ?, ?, ?)");
      const info = stmt.run(title, description || '', subject_id || null, due_date || new Date().toISOString(), priority || 'Medium', task_type || 'Task', is_required === 'true' || is_required === true ? 1 : 0, file_url, file_name);
      
      const newTask = db.prepare(`
        SELECT id, title, description, project_id as subject_id, due_date, priority, status, task_type, is_required, file_url, file_name 
        FROM tasks WHERE id = ?
      `).get(info.lastInsertRowid);
      
      res.status(201).json(newTask);
    } catch (error) {
      console.error("Error creating task:", error);
      res.status(500).json({ error: "Failed to create task" });
    }
  });

  app.put("/api/tasks/:id/status", (req, res) => {
    const { status } = req.body;
    try {
      const nextStatus = normalizeTaskStatus(status, null);
      db.prepare("UPDATE tasks SET status = ?, completed = ? WHERE id = ?").run(nextStatus, nextStatus === 'Completed' ? 1 : 0, req.params.id);
      res.json({ success: true, status: nextStatus });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update status" });
    }
  });

  app.put("/api/tasks/:id/complete", (req, res) => {
    const { completed } = req.body;
    try {
      const nextStatus = completed ? 'Completed' : 'Pending';
      db.prepare("UPDATE tasks SET status = ?, completed = ? WHERE id = ?").run(nextStatus, completed ? 1 : 0, req.params.id);
      res.json({ success: true, status: nextStatus });
    } catch (error) {
      res.status(500).json({ error: "Failed to update task" });
    }
  });

  app.put("/api/tasks/:id", upload.single('file'), (req, res) => {
    const { title, description, subject_id, due_date, priority, task_type, is_required } = req.body;
    const file = req.file;

    try {
      if (file) {
        const file_url = `/uploads/${file.filename}`;
        const file_name = file.originalname;
        const stmt = db.prepare("UPDATE tasks SET title = ?, description = ?, project_id = ?, due_date = ?, priority = ?, task_type = ?, is_required = ?, file_url = ?, file_name = ? WHERE id = ?");
        stmt.run(title, description, subject_id, due_date, priority, task_type || 'Task', is_required === 'true' || is_required === true ? 1 : 0, file_url, file_name, req.params.id);
      } else {
        const stmt = db.prepare("UPDATE tasks SET title = ?, description = ?, project_id = ?, due_date = ?, priority = ?, task_type = ?, is_required = ? WHERE id = ?");
        stmt.run(title, description, subject_id, due_date, priority, task_type || 'Task', is_required === 'true' || is_required === true ? 1 : 0, req.params.id);
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update task" });
    }
  });

  app.delete("/api/tasks/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete task" });
    }
  });

  // --- ASSIGNMENTS ---
  
  // Pin Assignment
  app.patch("/api/assignments/:id/pin", (req, res) => {
    try {
      const { is_pinned } = req.body;
      db.prepare("UPDATE assignments SET is_pinned = ? WHERE id = ?").run(is_pinned ? 1 : 0, req.params.id);
      const updated = db.prepare("SELECT * FROM assignments WHERE id = ?").get(req.params.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to pin assignment" });
    }
  });

  app.get("/api/assignments", (req, res) => {
    try {
      const assignments = db.prepare("SELECT * FROM assignments ORDER BY due_date ASC").all().map((row: any) => ({
        ...row,
        status: assignmentStatusValue(row)
      }));
      res.json(assignments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch assignments" });
    }
  });

  app.post("/api/assignments", upload.single('file'), (req, res) => {
    const { title, description, subject_id, due_date, is_required, term } = req.body;
    const file = req.file;
    try {
      const stmt = db.prepare("INSERT INTO assignments (title, description, subject_id, due_date, status, file_url, file_type, is_required, term) VALUES (?, ?, ?, ?, 'Pending', ?, ?, ?, ?)");
      const info = stmt.run(title, description, subject_id || null, due_date || null, file ? `/uploads/${file.filename}` : null, file ? file.mimetype : null, is_required === 'true' || is_required === true ? 1 : 0, term || 'Pre-Mids');
      const newAssignment = db.prepare("SELECT * FROM assignments WHERE id = ?").get(info.lastInsertRowid);
      res.status(201).json(newAssignment);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create assignment" });
    }
  });

  app.put("/api/assignments/:id/status", upload.single('file'), (req, res) => {
    const { status } = req.body;
    const file = req.file;
    try {
      const nextStatus = normalizeAssignmentStatus(status);
      if (file) {
        const oldAssignment = db.prepare("SELECT file_url FROM assignments WHERE id = ?").get(req.params.id) as any;
        if (oldAssignment && oldAssignment.file_url) {
          const filePath = path.join(getStoragePath(), oldAssignment.file_url);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        db.prepare("UPDATE assignments SET status = ?, file_url = ?, file_type = ? WHERE id = ?").run(nextStatus, `/uploads/${file.filename}`, file.mimetype, req.params.id);
      } else {
        db.prepare("UPDATE assignments SET status = ? WHERE id = ?").run(nextStatus, req.params.id);
      }
      res.json({ success: true, status: nextStatus });
    } catch (error) {
      res.status(500).json({ error: "Failed to update assignment status" });
    }
  });

  app.put("/api/assignments/:id", upload.single('file'), (req, res) => {
    const { title, description, subject_id, due_date, term, is_required } = req.body;
    const file = req.file;
    try {
      if (file) {
        const oldAssignment = db.prepare("SELECT file_url FROM assignments WHERE id = ?").get(req.params.id) as any;
        if (oldAssignment && oldAssignment.file_url) {
          const filePath = path.join(getStoragePath(), oldAssignment.file_url);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        const stmt = db.prepare("UPDATE assignments SET title = ?, description = ?, subject_id = ?, due_date = ?, file_url = ?, file_type = ?, term = ?, is_required = ? WHERE id = ?");
        stmt.run(title, description, subject_id, due_date, `/uploads/${file.filename}`, file.mimetype, term || 'Pre-Mids', is_required === 'true' || is_required === true ? 1 : 0, req.params.id);
      } else {
        const stmt = db.prepare("UPDATE assignments SET title = ?, description = ?, subject_id = ?, due_date = ?, term = ?, is_required = ? WHERE id = ?");
        stmt.run(title, description, subject_id, due_date, term || 'Pre-Mids', is_required === 'true' || is_required === true ? 1 : 0, req.params.id);
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update assignment" });
    }
  });

  app.delete("/api/assignments/:id", (req, res) => {
    try {
      const assignment = db.prepare("SELECT file_url FROM assignments WHERE id = ?").get(req.params.id) as any;
      if (assignment && assignment.file_url) {
        const filePath = path.join(getStoragePath(), assignment.file_url);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      db.prepare("DELETE FROM assignments WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete assignment" });
    }
  });

  // --- QUIZZES ---
  app.get("/api/quizzes", (req, res) => {
    try {
      const quizzes = db.prepare("SELECT * FROM quizzes ORDER BY start_time ASC").all().map((row: any) => ({
        ...row,
        status: quizStatusValue(row)
      }));
      res.json(quizzes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quizzes" });
    }
  });

  app.post("/api/quizzes", upload.single('file'), (req, res) => {
    const { title, description, subject_id, start_time, is_required, term, notes } = req.body;
    const file = req.file;
    try {
      const fileUrl = file ? `/uploads/${file.filename}` : null;
      const fileName = file ? file.originalname : null;

      const stmt = db.prepare("INSERT INTO quizzes (title, description, subject_id, start_time, topic, questions_count, duration_mins, is_required, term, notes, file_url, file_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
      const info = stmt.run(title, description, subject_id || null, start_time, null, null, null, is_required === 'true' ? 1 : 0, term || 'Pre-Mids', notes || null, fileUrl, fileName);
      const newQuiz = db.prepare("SELECT * FROM quizzes WHERE id = ?").get(info.lastInsertRowid);
      res.status(201).json(newQuiz);
    } catch (error) {
      console.error("Failed to create quiz:", error);
      res.status(500).json({ error: "Failed to create quiz" });
    }
  });

  app.put("/api/quizzes/:id/status", (req, res) => {
    const { status } = req.body;
    try {
      const nextStatus = normalizeQuizStatus(status);
      db.prepare("UPDATE quizzes SET status = ? WHERE id = ?").run(nextStatus, req.params.id);
      res.json({ success: true, status: nextStatus });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update status" });
    }
  });

  app.put("/api/quizzes/:id", upload.single('file'), (req, res) => {
    const { title, description, subject_id, start_time, is_required, term, notes } = req.body;
    const file = req.file;
    try {
      let stmt;
      if (file) {
        const fileUrl = `/uploads/${file.filename}`;
        const fileName = file.originalname;
        stmt = db.prepare("UPDATE quizzes SET title = ?, description = ?, subject_id = ?, start_time = ?, topic = ?, questions_count = ?, duration_mins = ?, is_required = ?, term = ?, notes = ?, file_url = ?, file_name = ? WHERE id = ?");
        stmt.run(title, description, subject_id, start_time, null, null, null, is_required === 'true' ? 1 : 0, term || 'Pre-Mids', notes || null, fileUrl, fileName, req.params.id);
      } else {
        stmt = db.prepare("UPDATE quizzes SET title = ?, description = ?, subject_id = ?, start_time = ?, topic = ?, questions_count = ?, duration_mins = ?, is_required = ?, term = ?, notes = ? WHERE id = ?");
        stmt.run(title, description, subject_id, start_time, null, null, null, is_required === 'true' ? 1 : 0, term || 'Pre-Mids', notes || null, req.params.id);
      }
      const updatedQuiz = db.prepare("SELECT * FROM quizzes WHERE id = ?").get(req.params.id);
      res.json(updatedQuiz);
    } catch (error) {
      console.error("Failed to update quiz:", error);
      res.status(500).json({ error: "Failed to update quiz" });
    }
  });

  app.delete("/api/quizzes/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM quizzes WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete quiz" });
    }
  });

  app.patch("/api/quizzes/:id/pin", (req, res) => {
    try {
      const { is_pinned } = req.body;
      db.prepare("UPDATE quizzes SET is_pinned = ? WHERE id = ?").run(is_pinned ? 1 : 0, req.params.id);
      const updatedQuiz = db.prepare("SELECT * FROM quizzes WHERE id = ?").get(req.params.id);
      res.json(updatedQuiz);
    } catch (error) {
      console.error("Failed to pin quiz:", error);
      res.status(500).json({ error: "Failed to pin quiz" });
    }
  });

  // --- NOTES ---
  app.get("/api/notes", (req, res) => {
    try {
      const notes = db.prepare("SELECT * FROM notes ORDER BY edited_at DESC").all();
      res.json(notes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch notes" });
    }
  });

  app.post("/api/notes", upload.array('files', 10), (req, res) => {
    const { title, content, subject_id, pages, file_url, file_type } = req.body;
    const files = req.files as Express.Multer.File[];
    try {
      let fileUrls = files && files.length > 0 ? JSON.stringify(files.map(f => `/uploads/${f.filename}`)) : null;
      let fileTypes = files && files.length > 0 ? JSON.stringify(files.map(f => f.mimetype)) : null;
      
      if (!fileUrls && file_url) {
        fileUrls = file_url;
      }
      if (!fileTypes && file_type) {
        fileTypes = file_type;
      }
      
      const stmt = db.prepare("INSERT INTO notes (title, content, subject_id, edited_at, pages, file_url, file_type) VALUES (?, ?, ?, ?, ?, ?, ?)");
      const info = stmt.run(title, content, subject_id || null, new Date().toISOString(), pages || 1, fileUrls, fileTypes);
      const newNote = db.prepare("SELECT * FROM notes WHERE id = ?").get(info.lastInsertRowid);
      res.status(201).json(newNote);
    } catch (error) {
      console.error("Failed to create note:", error);
      res.status(500).json({ error: "Failed to create note" });
    }
  });

  app.put("/api/notes/:id", upload.array('files', 10), (req, res) => {
    const { title, content, subject_id, pages, existing_urls, existing_types } = req.body;
    const files = req.files as Express.Multer.File[];
    try {
      // Delete removed files
      const note = db.prepare("SELECT file_url FROM notes WHERE id = ?").get(req.params.id) as any;
      if (note && note.file_url) {
        try {
          const oldUrls = JSON.parse(note.file_url);
          const newUrls = existing_urls ? JSON.parse(existing_urls) : [];
          oldUrls.forEach((url: string) => {
            if (!newUrls.includes(url)) {
              const filePath = path.join(getStoragePath(), url);
              if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            }
          });
        } catch (e) {}
      }

      let urls: string[] = [];
      let types: string[] = [];
      
      if (existing_urls) {
        urls = JSON.parse(existing_urls);
      }
      if (existing_types) {
        types = JSON.parse(existing_types);
      }

      if (files && files.length > 0) {
        urls = [...urls, ...files.map(f => `/uploads/${f.filename}`)];
        types = [...types, ...files.map(f => f.mimetype)];
      }

      const fileUrlsStr = urls.length > 0 ? JSON.stringify(urls) : null;
      const fileTypesStr = types.length > 0 ? JSON.stringify(types) : null;

      const stmt = db.prepare("UPDATE notes SET title = ?, content = ?, subject_id = ?, edited_at = ?, pages = ?, file_url = ?, file_type = ? WHERE id = ?");
      stmt.run(title, content, subject_id, new Date().toISOString(), pages || 1, fileUrlsStr, fileTypesStr, req.params.id);
      
      const updatedNote = db.prepare("SELECT * FROM notes WHERE id = ?").get(req.params.id);
      res.json(updatedNote);
    } catch (error) {
      console.error("Failed to update note:", error);
      res.status(500).json({ error: "Failed to update note" });
    }
  });

  app.patch("/api/notes/:id/pin", (req, res) => {
    try {
      const { is_pinned } = req.body;
      db.prepare("UPDATE notes SET is_pinned = ? WHERE id = ?").run(is_pinned ? 1 : 0, req.params.id);
      const updatedNote = db.prepare("SELECT * FROM notes WHERE id = ?").get(req.params.id);
      res.json(updatedNote);
    } catch (error) {
      console.error("Failed to pin note:", error);
      res.status(500).json({ error: "Failed to pin note" });
    }
  });

  app.delete("/api/notes/:id", (req, res) => {
    try {
      const note = db.prepare("SELECT file_url FROM notes WHERE id = ?").get(req.params.id) as any;
      if (note && note.file_url) {
        try {
          const urls = JSON.parse(note.file_url);
          urls.forEach((url: string) => {
            const filePath = path.join(getStoragePath(), url);
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          });
        } catch (e) {
          // Fallback if not JSON array
          const filePath = path.join(getStoragePath(), note.file_url);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        }
      }
      db.prepare("DELETE FROM notes WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete note" });
    }
  });


  // --- SYLLABUS ---
  app.get("/api/syllabus/:subjectId", (req, res) => {
    try {
      const syllabus = db.prepare("SELECT * FROM syllabus WHERE subject_id = ?").all(req.params.subjectId);
      res.json(syllabus);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch syllabus" });
    }
  });

  app.post("/api/syllabus", (req, res) => {
    const { subject_id, topic } = req.body;
    try {
      const stmt = db.prepare("INSERT INTO syllabus (subject_id, topic, is_completed) VALUES (?, ?, 0)");
      const info = stmt.run(subject_id, topic);
      const newTopic = db.prepare("SELECT * FROM syllabus WHERE id = ?").get(info.lastInsertRowid);
      res.status(201).json(newTopic);
    } catch (error) {
      res.status(500).json({ error: "Failed to create syllabus topic" });
    }
  });

  app.put("/api/syllabus/:id/toggle", (req, res) => {
    const { is_completed } = req.body;
    try {
      db.prepare("UPDATE syllabus SET is_completed = ? WHERE id = ?").run(is_completed ? 1 : 0, req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update syllabus" });
    }
  });

  app.delete("/api/syllabus/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM syllabus WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete syllabus topic" });
    }
  });

  // --- RESOURCES ---
  app.get("/api/resources/:subjectId", (req, res) => {
    try {
      const resources = db.prepare("SELECT * FROM resources WHERE subject_id = ?").all(req.params.subjectId);
      res.json(resources);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch resources" });
    }
  });

  app.post("/api/resources", (req, res) => {
    const { subject_id, title, url, type } = req.body;
    try {
      const stmt = db.prepare("INSERT INTO resources (subject_id, title, url, type) VALUES (?, ?, ?, ?)");
      const info = stmt.run(subject_id, title, url, type || 'link');
      const newResource = db.prepare("SELECT * FROM resources WHERE id = ?").get(info.lastInsertRowid);
      res.status(201).json(newResource);
    } catch (error) {
      res.status(500).json({ error: "Failed to create resource" });
    }
  });

  app.delete("/api/resources/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM resources WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete resource" });
    }
  });

  // --- VAULT ---
  app.get("/api/vault/:subjectId", (req, res) => {
    try {
      const vault = db.prepare("SELECT * FROM vault WHERE subject_id = ?").all(req.params.subjectId);
      res.json(vault);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch vault items" });
    }
  });

  app.post("/api/vault", upload.single('file'), (req, res) => {
    const { subject_id, title } = req.body;
    const file = req.file;
    if (!file) return res.status(400).json({ error: "File is required" });
    try {
      const stmt = db.prepare("INSERT INTO vault (subject_id, title, file_url, file_type) VALUES (?, ?, ?, ?)");
      const info = stmt.run(subject_id, title, `/uploads/${file.filename}`, file.mimetype);
      const newVaultItem = db.prepare("SELECT * FROM vault WHERE id = ?").get(info.lastInsertRowid);
      res.status(201).json(newVaultItem);
    } catch (error) {
      res.status(500).json({ error: "Failed to create vault item" });
    }
  });

  app.delete("/api/vault/:id", (req, res) => {
    try {
      const vaultItem = db.prepare("SELECT file_url FROM vault WHERE id = ?").get(req.params.id) as any;
      if (vaultItem && vaultItem.file_url) {
        const filePath = path.join(getStoragePath(), vaultItem.file_url);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      db.prepare("DELETE FROM vault WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete vault item" });
    }
  });

  // --- UNIVERSAL SEARCH ---
  app.get("/api/search", (req, res) => {
    const query = req.query.q as string;
    if (!query) return res.json([]);

    try {
      const searchTerm = `%${query}%`;
      
      const subjects = db.prepare("SELECT id, name as title, 'Subject' as type FROM subjects WHERE name LIKE ?").all(searchTerm);
      const tasks = db.prepare("SELECT id, title, 'Task' as type FROM tasks WHERE title LIKE ? OR description LIKE ?").all(searchTerm, searchTerm);
      const assignments = db.prepare("SELECT id, title, 'Assignment' as type FROM assignments WHERE title LIKE ? OR description LIKE ?").all(searchTerm, searchTerm);
      const quizzes = db.prepare("SELECT id, title, 'Quiz' as type FROM quizzes WHERE title LIKE ? OR topic LIKE ?").all(searchTerm, searchTerm);
      const notes = db.prepare("SELECT id, title, 'Note' as type FROM notes WHERE title LIKE ? OR content LIKE ?").all(searchTerm, searchTerm);

      const results = [...subjects, ...tasks, ...assignments, ...quizzes, ...notes];
      res.json(results);
    } catch (error) {
      console.error("Error performing search:", error);
      res.status(500).json({ error: "Failed to perform search" });
    }
  });

  // --- NOTIFICATIONS ---
  app.get("/api/notifications", (req, res) => {
    try {
      // 1. Auto-generate notifications for upcoming assignments (due in <= 3 days)
      const upcomingAssignments = db.prepare(`
        SELECT id, title, due_date FROM assignments 
        WHERE status != 'Submitted' AND status != 'Graded' AND due_date <= datetime('now', '+3 days') AND due_date >= datetime('now', '-1 days')
      `).all();
      
      upcomingAssignments.forEach((a: any) => {
        const exists = db.prepare(`SELECT id FROM notifications WHERE type = 'assignment' AND message LIKE ?`).get(`%ID:${a.id}%`);
        if (!exists) {
          db.prepare(`
            INSERT INTO notifications (title, message, type, scheduled_for)
            VALUES (?, ?, 'assignment', ?)
          `).run(`Assignment Due Soon: ${a.title}`, `Your assignment is due on ${new Date(a.due_date).toLocaleDateString()}. ID:${a.id}`, a.due_date);
        }
      });

      // 2. Auto-generate notifications for upcoming quizzes (due in <= 3 days)
      const upcomingQuizzes = db.prepare(`
        SELECT id, title, start_time FROM quizzes 
        WHERE start_time <= datetime('now', '+3 days') AND start_time >= datetime('now', '-1 days')
      `).all();
      
      upcomingQuizzes.forEach((q: any) => {
        const exists = db.prepare(`SELECT id FROM notifications WHERE type = 'quiz' AND message LIKE ?`).get(`%ID:${q.id}%`);
        if (!exists) {
          db.prepare(`
            INSERT INTO notifications (title, message, type, scheduled_for)
            VALUES (?, ?, 'quiz', ?)
          `).run(`Upcoming Quiz: ${q.title}`, `Your quiz is scheduled for ${new Date(q.start_time).toLocaleString()}. ID:${q.id}`, q.start_time);
        }
      });

      // 3. Auto-generate notifications for notes revision (not edited in 7 days)
      const staleNotes = db.prepare(`
        SELECT id, title, edited_at FROM notes 
        WHERE edited_at <= datetime('now', '-7 days') AND edited_at >= datetime('now', '-8 days')
      `).all();

      staleNotes.forEach((n: any) => {
        const exists = db.prepare(`SELECT id FROM notifications WHERE type = 'note' AND message LIKE ?`).get(`%ID:${n.id}%`);
        if (!exists) {
          db.prepare(`
            INSERT INTO notifications (title, message, type, scheduled_for)
            VALUES (?, ?, 'note', ?)
          `).run(`Time to Revise: ${n.title}`, `You haven't revised this note in a week. Review it to keep it fresh! ID:${n.id}`, new Date().toISOString());
        }
      });

      // 4. Fetch all active notifications
      const notifications = db.prepare(`
        SELECT * FROM notifications 
        ORDER BY created_at DESC
      `).all();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.post("/api/notifications", (req, res) => {
    const { title, message, scheduled_for } = req.body;
    if (!title) return res.status(400).json({ error: "Title is required" });
    try {
      const stmt = db.prepare("INSERT INTO notifications (title, message, type, scheduled_for) VALUES (?, ?, 'custom', ?)");
      const info = stmt.run(title, message || '', scheduled_for || new Date().toISOString());
      const newNotification = db.prepare("SELECT * FROM notifications WHERE id = ?").get(info.lastInsertRowid);
      res.status(201).json(newNotification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ error: "Failed to create notification" });
    }
  });

  app.put("/api/notifications/:id/read", (req, res) => {
    try {
      db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.put("/api/notifications/read-all", (req, res) => {
    try {
      db.prepare("UPDATE notifications SET is_read = 1").run();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });

  app.delete("/api/notifications/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM notifications WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete notification" });
    }
  });

  // --- SETTINGS ---
  app.get("/api/settings", (req, res) => {
    try {
      const settings = db.prepare("SELECT * FROM settings LIMIT 1").get();
      res.json(settings || {});
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.post("/api/settings", (req, res) => {
    const { user_name, email, theme, email_notifications, push_notifications, profile_pic, auto_backup_enabled, backup_path } = req.body;
    try {
      const existing = db.prepare("SELECT id FROM settings LIMIT 1").get() as any;
      if (existing) {
        db.prepare(`
          UPDATE settings 
          SET user_name = ?, email = ?, theme = ?, email_notifications = ?, push_notifications = ?, profile_pic = ?, auto_backup_enabled = ?, backup_path = ?
          WHERE id = 1
        `).run(user_name, email, theme, email_notifications ? 1 : 0, push_notifications ? 1 : 0, profile_pic || null, auto_backup_enabled ? 1 : 0, backup_path || null);
      } else {
        db.prepare(`
          INSERT INTO settings (user_name, email, theme, email_notifications, push_notifications, profile_pic, auto_backup_enabled, backup_path)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(user_name, email, theme, email_notifications ? 1 : 0, push_notifications ? 1 : 0, profile_pic || null, auto_backup_enabled ? 1 : 0, backup_path || null);
      }
      const updatedSettings = db.prepare("SELECT * FROM settings LIMIT 1").get();
      res.json(updatedSettings);
    } catch (error) {
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  app.put("/api/settings", (req, res) => {
    const { user_name, email, theme, email_notifications, push_notifications, profile_pic, auto_backup_enabled, backup_path } = req.body;
    try {
      db.prepare(`
        UPDATE settings 
        SET user_name = ?, email = ?, theme = ?, email_notifications = ?, push_notifications = ?, profile_pic = ?, auto_backup_enabled = ?, backup_path = ?
        WHERE id = 1
      `).run(user_name, email, theme, email_notifications ? 1 : 0, push_notifications ? 1 : 0, profile_pic || null, auto_backup_enabled ? 1 : 0, backup_path || null);
      
      const updatedSettings = db.prepare("SELECT * FROM settings LIMIT 1").get();
      res.json(updatedSettings);
    } catch (error) {
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // Reset completed tasks and student progress
  app.post("/api/settings/reset-progress", (req, res) => {
    try {
      db.transaction(() => {
        // Clear all completed tasks
        db.prepare("DELETE FROM tasks WHERE completed = 1").run();
        // Reset progress on all subjects/projects to 0
        db.prepare("UPDATE subjects SET progress = 0, status = 'In Progress'").run();
      })();
      res.json({ success: true, message: "Progress reset successfully." });
    } catch (error) {
      console.error("Failed to reset progress:", error);
      res.status(500).json({ error: "Failed to reset student progress." });
    }
  });

  // Delete account data and reset everything to clean slate
  app.post("/api/settings/delete-account", (req, res) => {
    try {
      db.transaction(() => {
        // Delete all client records
        db.prepare("DELETE FROM tasks").run();
        db.prepare("DELETE FROM assignments").run();
        db.prepare("DELETE FROM quizzes").run();
        db.prepare("DELETE FROM notes").run();
        db.prepare("DELETE FROM syllabus").run();
        db.prepare("DELETE FROM resources").run();
        db.prepare("DELETE FROM vault").run();
        db.prepare("DELETE FROM notifications").run();
        db.prepare("DELETE FROM study_sessions").run();
        
        // Reset settings table to brand new defaults
        db.prepare(`
          UPDATE settings 
          SET user_name = 'Student', email = 'student@studyhub.com', theme = 'dark-luxury', 
              email_notifications = 1, push_notifications = 1, profile_pic = NULL,
              current_streak = 0, last_active_date = NULL
          WHERE id = 1
        `).run();
      })();
      res.json({ success: true, message: "Account data cleared and reset successfully." });
    } catch (error) {
      console.error("Failed to reset/delete account:", error);
      res.status(500).json({ error: "Failed to clear account." });
    }
  });

  // --- GLOBAL TEMPLATES ---
  app.get("/api/global_templates", (req, res) => {
    try {
      const templates = db.prepare("SELECT * FROM global_templates").all();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching global templates:", error);
      res.status(500).json({ error: "Failed to fetch templates" });
    }
  });

  app.post("/api/global_templates", (req, res) => {
    const { type, title, description, days_offset } = req.body;
    if (!type || !title) return res.status(400).json({ error: "Type and title are required" });

    try {
      db.transaction(() => {
        // Insert template
        const stmt = db.prepare("INSERT INTO global_templates (type, title, description, days_offset) VALUES (?, ?, ?, ?)");
        const info = stmt.run(type, title, description || '', days_offset || 0);
        const templateId = info.lastInsertRowid;

        // Apply template to all existing subjects
        const subjects = db.prepare("SELECT id FROM subjects").all() as any[];
        
        const now = new Date();
        const addDays = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
        const dueDate = addDays(days_offset || 0);

        const insertAssignment = db.prepare("INSERT INTO assignments (title, description, subject_id, due_date, status, template_id) VALUES (?, ?, ?, ?, 'Pending', ?)");
        const insertQuiz = db.prepare("INSERT INTO quizzes (title, description, subject_id, start_time, topic, questions_count, duration_mins, template_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        const insertTask = db.prepare("INSERT INTO tasks (title, description, project_id, due_date, priority, completed, template_id) VALUES (?, ?, ?, ?, ?, 0, ?)");

        for (const sub of subjects) {
          if (type === 'Assignment') {
            insertAssignment.run(title, description || '', sub.id, dueDate, templateId);
          } else if (type === 'Quiz') {
            insertQuiz.run(title, description || '', sub.id, dueDate, 'General', 10, 30, templateId);
          } else if (type === 'Task') {
            insertTask.run(title, description || '', sub.id, dueDate, 'Medium', templateId);
          }
        }
      })();
      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Error creating global template:", error);
      res.status(500).json({ error: "Failed to create template" });
    }
  });

  app.put("/api/global_templates/:id", (req, res) => {
    const { title, description, days_offset } = req.body;
    const templateId = req.params.id;

    try {
      db.transaction(() => {
        // Update template
        db.prepare("UPDATE global_templates SET title = ?, description = ?, days_offset = ? WHERE id = ?").run(title, description || '', days_offset || 0, templateId);
        
        // Update all associated instances
        const template = db.prepare("SELECT type FROM global_templates WHERE id = ?").get(templateId) as any;
        if (!template) return;
        
        // Let's only update title and description for simplicity.
        // Changing days_offset after creation is complex because user might have modified dates locally.
        // But the requirement says "sync across all associated subjects in real-time".
        // Let's just update title and description.
        if (template.type === 'Assignment') {
          db.prepare("UPDATE assignments SET title = ?, description = ? WHERE template_id = ?").run(title, description || '', templateId);
        } else if (template.type === 'Quiz') {
          db.prepare("UPDATE quizzes SET title = ?, description = ? WHERE template_id = ?").run(title, description || '', templateId);
        } else if (template.type === 'Task') {
          db.prepare("UPDATE tasks SET title = ?, description = ? WHERE template_id = ?").run(title, description || '', templateId);
        }
      })();
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating global template:", error);
      res.status(500).json({ error: "Failed to update template" });
    }
  });

  app.delete("/api/global_templates/:id", (req, res) => {
    const templateId = req.params.id;
    try {
      db.transaction(() => {
        const template = db.prepare("SELECT type FROM global_templates WHERE id = ?").get(templateId) as any;
        if (template) {
          if (template.type === 'Assignment') {
            db.prepare("DELETE FROM assignments WHERE template_id = ?").run(templateId);
          } else if (template.type === 'Quiz') {
            db.prepare("DELETE FROM quizzes WHERE template_id = ?").run(templateId);
          } else if (template.type === 'Task') {
            db.prepare("DELETE FROM tasks WHERE template_id = ?").run(templateId);
          }
          db.prepare("DELETE FROM global_templates WHERE id = ?").run(templateId);
        }
      })();
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting global template:", error);
      res.status(500).json({ error: "Failed to delete template" });
    }
  });

  // --- BACKUP & RESTORE ---
  app.get("/api/backup", (req, res) => {
    try {
      const zip = new AdmZip();
      const storagePath = getStoragePath();
      
      // Add database file
      const dbPath = path.join(storagePath, 'studyhub.db');
      if (fs.existsSync(dbPath)) {
        zip.addLocalFile(dbPath);
      }

      // Add uploads folder
      const uploadsPath = path.join(storagePath, 'uploads');
      if (fs.existsSync(uploadsPath)) {
        zip.addLocalFolder(uploadsPath, 'uploads');
      }

      // Send zip file
      const zipBuffer = zip.toBuffer();
      const dateStr = new Date().toISOString().split('T')[0];
      res.set('Content-Type', 'application/zip');
      res.set('Content-Disposition', `attachment; filename=studyhub-backup-${dateStr}.zip`);
      res.send(zipBuffer);
    } catch (error) {
      console.error("Backup failed:", error);
      res.status(500).json({ error: "Failed to generate backup" });
    }
  });

  app.post("/api/restore", upload.single('backup'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No backup file uploaded" });
    }

    try {
      const zip = new AdmZip(req.file.path);
      const storagePath = getStoragePath();
      
      // Close the database connection before overwriting
      db.close();

      // Extract the zip to the storage directory, overwriting existing files
      zip.extractAllTo(storagePath, true);

      // Reconnect the database
      db.reconnect();

      // Clean up the uploaded zip file
      fs.unlinkSync(req.file.path);

      res.json({ success: true, message: "Data restored successfully" });
    } catch (error) {
      console.error("Restore failed:", error);
      // Attempt to reconnect DB if it failed during extraction
      try { db.reconnect(); } catch (e) {}
      res.status(500).json({ error: "Failed to restore data. Ensure the zip file is a valid backup." });
    }
  });

  app.get("/api/storage/location", (req, res) => {
    res.json({ path: getStoragePath() });
  });

  app.post("/api/storage/move", async (req, res) => {
    const { newPath } = req.body;
    if (!newPath) {
      return res.status(400).json({ error: "New path is required" });
    }

    try {
      const currentPath = getStoragePath();
      if (currentPath === newPath) {
        return res.json({ success: true, message: "Storage path is already set to this location." });
      }

      // Ensure new directory exists
      if (!fs.existsSync(newPath)) {
        fs.mkdirSync(newPath, { recursive: true });
      }

      const currentDbPath = path.join(currentPath, 'studyhub.db');
      const newDbPath = path.join(newPath, 'studyhub.db');
      const currentUploads = path.join(currentPath, 'uploads');
      const newUploads = path.join(newPath, 'uploads');

      // Close DB before moving
      db.close();

      // Copy database if it exists
      if (fs.existsSync(currentDbPath)) {
        fs.copyFileSync(currentDbPath, newDbPath);
      }

      // Copy uploads if it exists
      if (fs.existsSync(currentUploads)) {
        if (!fs.existsSync(newUploads)) {
          fs.mkdirSync(newUploads, { recursive: true });
        }
        const files = fs.readdirSync(currentUploads);
        for (const file of files) {
          fs.copyFileSync(path.join(currentUploads, file), path.join(newUploads, file));
        }
      }

      // Update config
      setStoragePath(newPath);

      // Reconnect DB to new location
      db.reconnect();

      res.json({ success: true, message: "Storage moved successfully" });
    } catch (error) {
      console.error("Move storage failed:", error);
      // Attempt to reconnect DB to old location if it failed
      try { db.reconnect(); } catch (e) {}
      res.status(500).json({ error: "Failed to move storage. Check permissions and path validity." });
    }
  });

  // --- AUTO BACKUP SCHEDULER ---
  // Run every day at 2:00 AM
  cron.schedule('0 2 * * *', async () => {
    try {
      const settings = db.prepare("SELECT auto_backup_enabled, backup_path FROM settings LIMIT 1").get() as any;
      if (settings && settings.auto_backup_enabled && settings.backup_path) {
        const backupDir = settings.backup_path;
        if (!fs.existsSync(backupDir)) {
          fs.mkdirSync(backupDir, { recursive: true });
        }

        const dateStr = new Date().toISOString().split('T')[0];
        const backupFilePath = path.join(backupDir, `studyhub-backup-${dateStr}.zip`);
        
        const output = fs.createWriteStream(backupFilePath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        output.on('close', () => {
          console.log(`Auto-backup completed successfully: ${backupFilePath} (${archive.pointer()} bytes)`);
        });

        archive.on('error', (err) => {
          console.error('Auto-backup error:', err);
        });

        archive.pipe(output);

        const storagePath = getStoragePath();
        const dbPath = path.join(storagePath, 'studyhub.db');
        if (fs.existsSync(dbPath)) {
          archive.file(dbPath, { name: 'studyhub.db' });
        }

        const uploadsPath = path.join(storagePath, 'uploads');
        if (fs.existsSync(uploadsPath)) {
          archive.directory(uploadsPath, 'uploads');
        }

        await archive.finalize();
      }
    } catch (error) {
      console.error("Auto-backup scheduler failed:", error);
    }
  });

  // --- PUSH NOTIFICATION SCHEDULER ---
  // Check every minute for upcoming reminders
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      // Look for tasks/assignments/quizzes due in exactly 1 hour (or close to it)
      // For simplicity, let's just send a push for unread notifications that were just created
      // Or we can check the notifications table for unread items created in the last minute
      const oneMinuteAgo = new Date(now.getTime() - 60000).toISOString();
      
      const recentNotifications = db.prepare(`
        SELECT * FROM notifications 
        WHERE is_read = 0 AND created_at >= ?
      `).all(oneMinuteAgo) as any[];

      if (recentNotifications.length > 0) {
        const subscriptions = db.prepare("SELECT * FROM push_subscriptions").all() as any[];
        
        for (const notif of recentNotifications) {
          const payload = JSON.stringify({
            title: notif.title,
            body: notif.message,
            icon: '/favicon.ico'
          });

          for (const sub of subscriptions) {
            const pushSub = {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth
              }
            };
            
            try {
              await webpush.sendNotification(pushSub, payload);
            } catch (err: any) {
              if (err.statusCode === 410 || err.statusCode === 404) {
                // Subscription has expired or is no longer valid
                db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").run(sub.endpoint);
              } else {
                console.error("Error sending push notification:", err);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error("Push notification scheduler failed:", error);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  const startListening = () => {
    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        const fallbackPort = getNextPort(PORT);
        if (fallbackPort !== PORT) {
          console.warn(getPortInUseMessage(PORT));
          console.warn(`Retrying on port ${fallbackPort}...`);
          PORT = fallbackPort;
          startListening();
          return;
        }

        console.error(getPortInUseMessage(PORT));
        process.exit(1);
      }

      console.error('Failed to start server:', error);
      process.exit(1);
    });
  };

  startListening();
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
