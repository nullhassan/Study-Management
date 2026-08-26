const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  `  app.get("/api/subjects", (req, res) => {
    try {
      const subjects = db.prepare(\`
        SELECT 
          s.*,
          (SELECT COUNT(*) FROM assignments a WHERE a.subject_id = s.id AND (a.status = 'Submitted' OR a.status = 'Graded')) as completed_assignments,
          (SELECT COUNT(*) FROM quizzes q WHERE q.subject_id = s.id AND q.start_time < ?) as completed_quizzes,
          (SELECT COUNT(*) FROM tasks t WHERE t.project_id = s.id AND t.task_type = 'Project' AND t.completed = 1) as completed_projects
        FROM subjects s
        ORDER BY s.id DESC
      \`).all(new Date().toISOString());

      const enrichedSubjects = subjects.map((s: any) => {
        const expectedAssignments = s.expected_assignments || 4;
        const expectedQuizzes = s.expected_quizzes || 2;
        const expectedProjects = s.expected_projects || 1;
        
        const totalExpected = expectedAssignments + expectedQuizzes + expectedProjects;
        const totalCompleted = s.completed_assignments + s.completed_quizzes + s.completed_projects;
        
        const progress = totalExpected > 0 ? Math.min(100, Math.round((totalCompleted / totalExpected) * 100)) : 0;
        
        return { ...s, progress };
      });
      res.json(enrichedSubjects);
    } catch (error) {
      console.error("Error fetching subjects:", error);
      res.status(500).json({ error: "Failed to fetch subjects" });
    }
  });`,
  `  app.get("/api/subjects", (req, res) => {
    try {
      const subjects = db.prepare(\`
        SELECT 
          s.*,
          (SELECT COUNT(*) FROM assignments a WHERE a.subject_id = s.id) as total_assignments,
          (SELECT COUNT(*) FROM assignments a WHERE a.subject_id = s.id AND (a.status = 'Completed' OR a.status = 'Submitted' OR a.status = 'Graded')) as completed_assignments,
          (SELECT COUNT(*) FROM quizzes q WHERE q.subject_id = s.id) as total_quizzes,
          (SELECT COUNT(*) FROM quizzes q WHERE q.subject_id = s.id AND (q.status = 'Completed' OR q.status = 'Submitted')) as completed_quizzes,
          (SELECT COUNT(*) FROM tasks t WHERE t.subject_id = s.id) as total_tasks,
          (SELECT COUNT(*) FROM tasks t WHERE t.subject_id = s.id AND (t.status = 'Completed' OR t.status = 'Submitted')) as completed_tasks
        FROM subjects s
        ORDER BY s.id DESC
      \`).all();

      const enrichedSubjects = subjects.map((s: any) => {
        const totalExpected = s.total_assignments + s.total_quizzes + s.total_tasks;
        const totalCompleted = s.completed_assignments + s.completed_quizzes + s.completed_tasks;
        
        const progress = totalExpected > 0 ? Math.min(100, Math.round((totalCompleted / totalExpected) * 100)) : 0;
        
        return { ...s, progress };
      });
      res.json(enrichedSubjects);
    } catch (error) {
      console.error("Error fetching subjects:", error);
      res.status(500).json({ error: "Failed to fetch subjects" });
    }
  });`
);

fs.writeFileSync('server.ts', code);
