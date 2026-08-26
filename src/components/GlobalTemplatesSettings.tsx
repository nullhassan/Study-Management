import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Plus, Trash2, Edit2, Check, X, FileText, FileCheck, Layers } from 'lucide-react';
import Button from './common/Button';
import toast from 'react-hot-toast';

interface Template {
  id: number;
  type: string;
  title: string;
  description: string;
  days_offset: number;
}

export default function GlobalTemplatesSettings() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newTemplate, setNewTemplate] = useState({ type: 'Assignment', title: '', description: '', days_offset: 7 });

  const fetchTemplates = async () => {
    try {
      const response = await fetch('/api/global_templates');
      if (response.ok) {
        const data = await response.json();
        setTemplates(data);
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleAddTemplate = async () => {
    if (!newTemplate.title.trim()) {
      toast.error('Title is required');
      return;
    }
    try {
      const response = await fetch('/api/global_templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTemplate),
      });
      if (response.ok) {
        toast.success(`Global ${newTemplate.type} added and synced to all subjects!`);
        setIsAdding(false);
        setNewTemplate({ type: 'Assignment', title: '', description: '', days_offset: 7 });
        fetchTemplates();
      } else {
        toast.error('Failed to add template');
      }
    } catch (error) {
      console.error('Error adding template:', error);
      toast.error('Failed to add template');
    }
  };

  const handleDeleteTemplate = async (id: number) => {
    if (!confirm('Are you sure? This will remove this item from ALL subjects.')) return;
    try {
      const response = await fetch(`/api/global_templates/${id}`, { method: 'DELETE' });
      if (response.ok) {
        toast.success('Template removed from all subjects');
        fetchTemplates();
      } else {
        toast.error('Failed to delete template');
      }
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'Assignment': return <FileText className="w-4 h-4 text-orange-500" />;
      case 'Quiz': return <FileCheck className="w-4 h-4 text-purple-500" />;
      case 'Task': return <Check className="w-4 h-4 text-blue-500" />;
      default: return <Layers className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-[24px] p-4 sm:p-6 lg:p-8 shadow-xs hover:shadow-sm transition-shadow duration-200 mt-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-md font-bold text-[#0F172A] mb-1.5 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#FF6B00]" />
            <span>Global Course Templates</span>
          </h2>
          <p className="text-xs text-[#64748B]">Auto-sync specific assignments, quizzes, or tasks to all subjects instantly.</p>
        </div>
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)} variant="primary" icon={<Plus className="w-4 h-4 text-white" />}>
            Add Template
          </Button>
        )}
      </div>

      {isAdding && (
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 mb-5 animate-[fadeIn_0.2s_ease-out]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Type</label>
              <select
                value={newTemplate.type}
                onChange={(e) => setNewTemplate({ ...newTemplate, type: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00]/30 transition-all font-semibold"
              >
                <option value="Assignment">Assignment</option>
                <option value="Quiz">Quiz</option>
                <option value="Task">Task</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Title</label>
              <input
                type="text"
                placeholder="e.g. Midterm Lab Report"
                value={newTemplate.title}
                onChange={(e) => setNewTemplate({ ...newTemplate, title: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00]/30 transition-all font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1.5 uppercase tracking-wider">Due After (Days)</label>
              <input
                type="number"
                value={newTemplate.days_offset}
                onChange={(e) => setNewTemplate({ ...newTemplate, days_offset: parseInt(e.target.value) || 0 })}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00]/30 transition-all font-semibold"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() => setIsAdding(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700 transition-colors px-3 py-2"
            >
              Cancel
            </button>
            <Button onClick={handleAddTemplate} variant="primary">
              Save & Sync All
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-xs text-slate-500">Loading templates...</div>
      ) : templates.length === 0 && !isAdding ? (
        <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <p className="text-xs text-slate-500 mb-3">No global templates defined.</p>
          <Button onClick={() => setIsAdding(true)} variant="secondary" className="mx-auto text-xs">
            Create First Template
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map(template => (
            <div key={template.id} className="flex items-center justify-between p-3.5 bg-white border border-slate-200 rounded-2xl hover:border-orange-200 transition-colors group shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100 shrink-0">
                  {getIcon(template.type)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 leading-tight">{template.title}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                    {template.type} • Due +{template.days_offset} days
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDeleteTemplate(template.id)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                title="Remove from all subjects"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
