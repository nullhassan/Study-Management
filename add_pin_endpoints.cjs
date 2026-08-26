const fs = require('fs');
let serverContent = fs.readFileSync('server.ts', 'utf8');

const assignmentsPin = `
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
`;

const tasksPin = `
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
`;

const subjectsPin = `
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
`;

if(!serverContent.includes('api/assignments/:id/pin')) {
  serverContent = serverContent.replace('app.get("/api/assignments"', assignmentsPin + '\n  app.get("/api/assignments"');
}

if(!serverContent.includes('api/tasks/:id/pin')) {
  serverContent = serverContent.replace('app.get("/api/tasks"', tasksPin + '\n  app.get("/api/tasks"');
}

if(!serverContent.includes('api/subjects/:id/pin')) {
  serverContent = serverContent.replace('app.get("/api/subjects"', subjectsPin + '\n  app.get("/api/subjects"');
}

fs.writeFileSync('server.ts', serverContent);
