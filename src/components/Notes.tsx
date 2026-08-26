import Portal from "./common/Portal";
import CardActions from "./common/CardActions";
import PinButton from "./common/PinButton";
import SubjectBadge from "./common/SubjectBadge";
import EmptyState from "./common/EmptyState";
// from './common/PinBadge';
import React, { useState, useEffect } from "react";
import { formatAppDate, formatAppDateTime } from '../utils/date';
import ConfirmDeleteModal from './common/ConfirmDeleteModal';
import Button from "./common/Button";
import { SearchInput } from "./SearchInput";

import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface Note {
  id: number;
  title: string;
  content: string;
  subject_id: number;
  tags: string;
  created_at: string;
  updated_at: string;
  edited_at?: string;
  file_url?: string;
  file_type?: string;
  is_pinned?: boolean;
}

interface Subject {
  id: number;
  name: string;
  icon: string;
  color: string;
}

export default function Notes({ subjectId }: { subjectId?: number }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Record<number, Subject>>({});
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);

  // Search and active interactive dropdown states
  const [searchQuery, setSearchQuery] = useState("");
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newNote, setNewNote] = useState({
    title: "",
    content: "",
    subject_id: subjectId ? subjectId.toString() : "",
    pages: 1,
  });
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingFiles, setExistingFiles] = useState<
    { url: string; type: string }[]
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const renderAttachments = (note: Note) => {
    let urls: string[] = [];
    let types: string[] = [];
    try {
      urls = JSON.parse(note.file_url || "[]");
    } catch {
      urls = note.file_url ? [note.file_url] : [];
    }
    try {
      types = JSON.parse(note.file_type || "[]");
    } catch {
      types = note.file_type ? [note.file_type] : [];
    }

    if (urls.length === 0) return null;

    return urls.map((url, index) => {
      const type = types[index] || "";
      return (
        <div
          key={index}
          className="mt-4 border-[var(--color-border-subtle)] rounded-3xl overflow-hidden bg-white flex flex-col flex-1 min-h-[500px]"
        >
          <div className="bg-slate-50 px-4 py-2 border-b border-[var(--color-border-subtle)] flex items-center justify-between shrink-0">
            <span className="text-xs font-medium text-slate-500 flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]">
                {type.includes("image")
                  ? "image"
                  : type.includes("pdf")
                    ? "picture_as_pdf"
                    : "description"}
              </span>
              Attachment {index + 1}
            </span>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-orange-600 hover:text-slate-900 transition-colors flex items-center gap-1 bg-orange-50 px-3 py-1.5 rounded-2xl hover:bg-orange-100"
            >
              <span className="material-symbols-outlined text-[14px]">
                open_in_new
              </span>
              Open Original
            </a>
          </div>
          <div className="w-full flex-1 flex justify-center items-center bg-slate-50 p-4 relative overflow-hidden">
            {type.includes("image") ? (
              <img
                src={url}
                alt="Attachment"
                className="max-w-full max-h-full object-contain rounded-2xl"
              />
            ) : type.includes("pdf") ? (
              <div className="w-full h-full overflow-y-auto custom-scrollbar flex flex-col items-center bg-slate-100 rounded-2xl p-4">
                <Document
                  file={url}
                  className="flex flex-col items-center gap-4"
                >
                  <Page
                    pageNumber={1}
                    width={Math.min(window.innerWidth * 0.7, 800)}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                    className="shadow-xl rounded-2xl overflow-hidden"
                  />
                  <p className="text-slate-500 text-sm">
                    Open original to view all pages
                  </p>
                </Document>
              </div>
            ) : type.includes("word") || url.endsWith(".docx") ? (
              <iframe
                src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(window.location.origin + url)}`}
                className="w-full h-full rounded-2xl bg-white"
                title="DOCX Preview"
              />
            ) : (
              <div className="text-center text-slate-500 flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[28px] sm:text-4xl opacity-50">
                  description
                </span>
                <p>Preview not available for this file type.</p>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-2xl text-slate-900 text-sm transition-colors mt-2"
                >
                  Download File
                </a>
              </div>
            )}
          </div>
        </div>
      );
    });
  };

  const fetchData = () => {
    Promise.all([
      fetch("/api/notes").then((res) => res.json()),
      fetch("/api/subjects").then((res) => res.json()),
    ])
      .then(([notesData, subjectsData]) => {
        setNotes(notesData);

        const subjectMap: Record<number, Subject> = {};
        subjectsData.forEach((sub: Subject) => {
          subjectMap[sub.id] = sub;
        });
        setSubjects(subjectMap);

        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch data:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const handleFabAdd = () => setIsAddModalOpen(true);
    window.addEventListener("fab-add-note", handleFabAdd);
    return () => window.removeEventListener("fab-add-note", handleFabAdd);
  }, []);

  useEffect(() => {
    const handleOutsideClick = () => {
      setOpenMenuId(null);
    };
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", newNote.title);
      formData.append("content", newNote.content);
      if (newNote.subject_id) formData.append("subject_id", newNote.subject_id);
      formData.append("pages", newNote.pages.toString());
      selectedFiles.forEach((file) => {
        formData.append("files", file);
      });

      const res = await fetch("/api/notes", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        setNewNote({
          title: "",
          content: "",
          subject_id: subjectId ? subjectId.toString() : "",
          pages: 1,
        });
        setSelectedFiles([]);
        fetchData();
      }
    } catch (err) {
      console.error("Failed to add note", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !editingNote) return;
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", editingNote.title);
      formData.append("content", editingNote.content);
      if (editingNote.subject_id)
        formData.append("subject_id", editingNote.subject_id.toString());
      formData.append("pages", "1");

      const existingUrls = existingFiles.map((f) => f.url);
      const existingTypes = existingFiles.map((f) => f.type);
      formData.append("existing_urls", JSON.stringify(existingUrls));
      formData.append("existing_types", JSON.stringify(existingTypes));

      selectedFiles.forEach((file) => {
        formData.append("files", file);
      });

      const res = await fetch(`/api/notes/${editingNote.id}`, {
        method: "PUT",
        body: formData,
      });
      if (res.ok) {
        setIsEditModalOpen(false);
        setEditingNote(null);
        setSelectedFiles([]);
        setExistingFiles([]);
        fetchData();

        // Update selected note if it's currently being viewed
        if (selectedNote && selectedNote.id === editingNote.id) {
          const updated = await res.json();
          setSelectedNote(updated);
        }
      }
    } catch (err) {
      console.error("Failed to edit note", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (note: Note, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingNote(note);

    let urls: string[] = [];
    let types: string[] = [];
    try {
      urls = JSON.parse(note.file_url || "[]");
    } catch {
      urls = note.file_url ? [note.file_url] : [];
    }
    try {
      types = JSON.parse(note.file_type || "[]");
    } catch {
      types = note.file_type ? [note.file_type] : [];
    }

    const existing = urls.map((url, i) => ({ url, type: types[i] || "" }));
    setExistingFiles(existing);
    setSelectedFiles([]);
    setIsEditModalOpen(true);
  };

  const handleDeleteNote = async () => {
    if (!noteToDelete) return;
    try {
      const res = await fetch(`/api/notes/${noteToDelete.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setNoteToDelete(null);
        fetchData();
      }
    } catch (err) {
      console.error("Failed to delete note", err);
    }
  };

  const handlePinNote = async (note: Note, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Optimistic update
    setNotes((prev) =>
      prev.map((n) =>
        n.id === note.id ? { ...n, is_pinned: !n.is_pinned } : n,
      ),
    );

    try {
      const res = await fetch(`/api/notes/${note.id}/pin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_pinned: !note.is_pinned }),
      });
      if (!res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to pin note", err);
      fetchData();
    }
  };

  const handleDuplicateNote = async (note: Note, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const formData = new FormData();
      formData.append("title", `${note.title} (Copy)`);
      formData.append("content", note.content);
      if (note.subject_id) {
        formData.append("subject_id", note.subject_id.toString());
      }
      formData.append("pages", "1");
      if (note.file_url) {
        formData.append("file_url", note.file_url);
      }
      if (note.file_type) {
        formData.append("file_type", note.file_type);
      }

      const res = await fetch("/api/notes", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to duplicate note", err);
    }
  };

  

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-4 sm:gap-6 h-full text-left animate-[fadeIn_0.5s_ease-out]">
      <header className="flex flex-col gap-1 border-b border-[var(--color-border-subtle)] pb-3 pt-1.5">
        <h1 className="text-[22px] sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight leading-tight">
          Notes
        </h1>
        <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed">
          Capture course-specific notes, upload learning materials, duplicate lectures, and organize tags.
        </p>
      </header>

      {!subjectId && (
        <div className="w-full overflow-x-auto pb-1 mt-1 no-scrollbar whitespace-nowrap">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar whitespace-nowrap w-full">
            <button
              id="filter-chip-all"
              onClick={() => setSelectedSubject(null)}
              style={selectedSubject === null ? { color: '#ffffff', backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)', borderColor: 'transparent' } : {}}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 ${
                selectedSubject === null
                  ? 'border-transparent text-white shadow-md shadow-orange-500/10' 
                  : 'bg-white text-slate-500 border-[var(--color-border-subtle)] hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span className="material-symbols-outlined text-[15px] sm:text-[16px] shrink-0" style={{ color: selectedSubject === null ? '#ffffff' : undefined }}>
                all_inclusive
              </span>
              All Notes
            </button>
            <div className="h-5 w-px bg-slate-200 shrink-0 mx-0.5"></div>
            {Object.values(subjects)
              .filter((sub: any) => !subjectId || sub.id === subjectId)
              .map((subject: any) => {
                const isActive =
                  selectedSubject === subject.id || subjectId === subject.id;
                return (
                  <button
                    id={`filter-chip-${subject.id}`}
                    key={subject.id}
                    onClick={() => setSelectedSubject(subject.id)}
                    title={subject.name}
                    style={isActive ? { color: '#ffffff', backgroundImage: 'linear-gradient(180deg, #ff7820 0%, #ff5100 100%)', borderColor: 'transparent' } : {}}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-xs font-black uppercase tracking-wider border transition-all duration-250 cursor-pointer shrink-0 ${
                      isActive
                        ? 'border-transparent text-white shadow-md shadow-orange-500/10' 
                        : 'bg-white text-slate-500 border-[var(--color-border-subtle)] hover:text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px] sm:text-[16px] shrink-0" style={{ color: isActive ? '#ffffff' : undefined }}>
                      {subject.icon || "folder"}
                    </span>
                    <span className="max-w-[124px] truncate block" style={{ color: isActive ? '#ffffff' : undefined }}>
                      {subject.name}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Advanced search, sorting and list filtering */}
      <div className="flex flex-col sm:flex-row items-center gap-3 justify-between mt-2 mb-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 w-full max-w-xl">
          <SearchInput
            id="notes-search-input"
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search notes..."
            wrapperClassName="w-full flex-1"
          />
          <Button 
            id="header-add-note-btn"
            type="button"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<span className="material-symbols-outlined text-[16px] sm:text-[18px] text-white font-bold">add</span>}
            className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm !text-white flex items-center justify-center shrink-0"
          >
            Add Note
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-8 h-full">
        <div className="flex-1">
          {loading ? (
            <div className="col-span-full py-16 flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-black uppercase tracking-wider text-[var(--color-text-meta)]">
                Syncing with server database...
              </p>
            </div>
          ) : (
            (() => {
              const filteredNotes = notes.filter((note) => {
                if (subjectId && note.subject_id !== subjectId) return false;
                if (
                  selectedSubject !== null &&
                  note.subject_id !== selectedSubject
                )
                  return false;

                if (searchQuery.trim() !== "") {
                  const query = searchQuery.toLowerCase();
                  const matchesTitle = note.title.toLowerCase().includes(query);
                  const matchesContent = note.content
                    .toLowerCase()
                    .includes(query);
                  const matchesTags =
                    note.tags && note.tags.toLowerCase().includes(query);
                  return matchesTitle || matchesContent || matchesTags;
                }

                return true;
              });

              if (filteredNotes.length === 0) {
                return (
                  <EmptyState
                    icon="note_stack"
                    title="No notes matching your criteria"
                    description={searchQuery
                        ? "Try refining your search terms or selecting a different course filter."
                        : "You haven't added any academic notes for this course yet."}
                    actionLabel="Create First Note"
                    onAction={() => setIsAddModalOpen(true)}
                  />
                );
              }

              return (
                <div className="flex flex-col gap-3">
                  {filteredNotes
                    .sort((a, b) => {
                      if (a.is_pinned && !b.is_pinned) return -1;
                      if (!a.is_pinned && b.is_pinned) return 1;
                      const timeA = new Date(
                        a.edited_at || a.updated_at || a.created_at,
                      ).getTime();
                      const timeB = new Date(
                        b.edited_at || b.updated_at || b.created_at,
                      ).getTime();
                      return timeB - timeA;
                    })
                    .map((note) => {
                      const subject = subjects[note.subject_id];
                      return (
                        <div
                          id={`note-card-${note.id}`}
                          key={note.id}
                          onClick={() => setSelectedNote(note)}
                          className={`bg-white shadow-[var(--shadow-card)] border-transparent text-left rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-5 group cursor-pointer shadow-sm hover-lift relative transition-all duration-300 ${openMenuId === note.id ? "z-[60]" : "z-10"} ${note.is_pinned ? "border-orange-200 bg-orange-50/[0.02] ring-1 ring-orange-100" : "border-transparent hover:border-orange-200/80"}`}
                        >
                          <div className="flex items-start gap-2.5 sm:gap-4 flex-1 min-w-0 font-sans">
                            {/* Subject icon badge at left */}
                            
  <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 shadow-[var(--shadow-card)] relative ${
    subject?.color === 'orange' ? 'bg-orange-500/[0.12] text-orange-600 border border-orange-500/20' :
    subject?.color === 'purple' ? 'bg-purple-500/[0.12] text-purple-600 border border-purple-500/20' :
    subject?.color === 'blue' ? 'bg-blue-500/[0.12] text-blue-600 border border-blue-500/20' :
    subject?.color === 'teal' ? 'bg-teal-500/[0.12] text-teal-600 border border-teal-500/20' :
    subject?.color === 'emerald' ? 'bg-emerald-500/[0.12] text-emerald-600 border border-emerald-500/20' :
    subject?.color === 'rose' ? 'bg-rose-500/[0.12] text-rose-600 border border-rose-500/20' :
    subject?.color === 'cyan' ? 'bg-cyan-500/[0.12] text-cyan-600 border border-cyan-500/20' :
    'bg-slate-500/[0.12] text-slate-600 border border-slate-500/20'
  }`}>
  
                              <span className="material-symbols-outlined text-[16px] sm:text-xl block">
                                {subject?.icon || "description"}
                              </span>
                            </div>

                            <div className="flex-1 min-w-0 pt-0.5 sm:pt-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-0.5 sm:mb-1">
                                <h3 className="card-title truncate">
                                  {note.title}
                                </h3>
                              </div>
                              <p className="text-slate-500 text-xs sm:text-xs font-semibold leading-relaxed mb-1.5 sm:mb-2 line-clamp-1 sm:line-clamp-none">
                                {note.content}
                              </p>

                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1 sm:mt-0">
                                {note.tags && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold text-slate-500 bg-slate-100 border-transparent rounded-[var(--radius-chip)] text-xs text-[var(--color-text-meta)] px-2 py-0.5 tracking-wider uppercase">
                                    <span className="material-symbols-outlined text-xs block">
                                      label
                                    </span>
                                    {note.tags.split(",").length} tags
                                  </span>
                                )}
                                
                                {note.file_url && (
                                  <a
                                    href={note.file_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 transition-colors bg-orange-50/50 px-2.5 py-0.5 rounded-lg border border-orange-100/40"
                                  >
                                    <span className="material-symbols-outlined text-xs block">
                                      {note.file_type?.includes("image")
                                        ? "image"
                                        : note.file_type?.includes("pdf")
                                          ? "picture_as_pdf"
                                          : "attach_file"}
                                    </span>
                                    Attachment
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-6 gap-y-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[var(--color-border-subtle)] lg:w-auto w-full font-sans">
                            <div className="flex flex-col gap-1 sm:pl-13 lg:pl-0 sm:min-w-[140px]">
                              {subject && (
                                <div className="mb-0.5">
                                  <SubjectBadge name={subject.name} color={subject.color} />
                                </div>
                              )}
                              
                              <div className="flex flex-col gap-0.5 font-semibold text-xs sm:text-xs text-slate-500/90">
                                <span className="flex items-center gap-1.5 whitespace-nowrap">
                                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block text-[var(--color-text-meta)]">
                                    calendar_today
                                  </span>
                                  Added {formatAppDate(note.created_at || new Date().toISOString())}
                                </span>
                                <span className="flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-meta)]">
                                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] block">
                                    edit_document
                                  </span>
                                  Updated {formatAppDate(note.updated_at || note.created_at || new Date().toISOString())}
                                </span>
                              </div>
                            </div>
                            <CardActions>
                              <PinButton
                                isPinned={!!note.is_pinned}
                                onToggle={(e) => handlePinNote(note, e)}
                              />

                              {/* Interactive 3-dot dropdown menu */}
                              <div className="relative">
                                <button
                                  id={`note-menu-trigger-${note.id}`}
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setOpenMenuId(
                                      openMenuId === note.id ? null : note.id,
                                    );
                                  }}
                                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--color-text-meta)] hover:text-slate-800 hover:bg-slate-50 transition-all border-[var(--color-border-subtle)] hover:border-slate-300 active:scale-95 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-xl block">
                                    more_vert
                                  </span>
                                </button>

                                {openMenuId === note.id && (
                                  <div className="absolute right-0 mt-1.5 bg-white border border-[var(--color-border-subtle)] rounded-2xl shadow-xl py-1.5 w-36 z-30 animate-[fadeIn_0.15s_ease-out]">
                                    <button
                                      id={`note-edit-btn-${note.id}`}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(null);
                                        openEditModal(note, e);
                                      }}
                                      className="w-full text-left px-4.5 py-2 hover:bg-orange-50/50 text-xs font-black text-slate-700 hover:text-orange-600 transition-colors flex items-center gap-2 uppercase tracking-wider group"
                                    >
                                      <span
                                        className={`material-symbols-outlined text-[16px] transition-transform group-hover:scale-110 ${note.is_pinned ? "text-orange-500" : "text-[var(--color-text-meta)] group-hover:text-orange-500"}`}
                                      >
                                        edit
                                      </span>
                                      Edit
                                    </button>

                                    <button
                                      id={`note-duplicate-btn-${note.id}`}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(null);
                                        handleDuplicateNote(note, e);
                                      }}
                                      className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-black text-slate-700 hover:text-slate-900 transition-colors flex items-center gap-2 uppercase tracking-wider"
                                    >
                                      <span className="material-symbols-outlined text-[15px] text-[var(--color-text-meta)]">
                                        content_copy
                                      </span>
                                      Duplicate
                                    </button>

                                    <div className="h-px bg-slate-150 my-1 mx-3" />

                                    <button
                                      id={`note-delete-btn-${note.id}`}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(null);
                                        setNoteToDelete(note);
                                      }}
                                      className="w-full text-left px-4 py-2 hover:bg-red-50 text-xs font-black text-red-600 hover:text-red-700 transition-colors flex items-center gap-2 uppercase tracking-wider border-t border-[var(--color-border-subtle)]"
                                    >
                                      <span className="material-symbols-outlined text-[15px] text-red-500">
                                        delete
                                      </span>
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            </CardActions>
                          </div>
                        </div>
                      );
                    })}
                </div>
              );
            })()
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {noteToDelete && (
        <ConfirmDeleteModal
          isOpen={!!noteToDelete}
          onClose={() => setNoteToDelete(null)}
          onConfirm={handleDeleteNote}
          title="Delete Note"
          message="Are you sure you want to delete this note? This action cannot be undone."
          itemType="note"
        />
      )}

      {/* View Note Modal */}
      {selectedNote && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-[scaleIn_0.2s_ease-out]">
              <div className="flex justify-between items-center p-5 border-b border-[var(--color-border-subtle)] shrink-0 bg-white">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-orange-50/60 text-orange-600 border border-orange-100/30 flex items-center justify-center text-slate-905">
                    <span className="material-symbols-outlined text-lg">
                      {subjects[selectedNote.subject_id]?.icon || "description"}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-black font-title text-slate-900 leading-tight">
                      {selectedNote.title}
                    </h3>
                    <p className="text-xs text-slate-450 font-bold uppercase tracking-wider mt-0.5">
                      {subjects[selectedNote.subject_id]?.name || "General"} •
                      Edited {formatAppDate(selectedNote.updated_at)}
                    </p>
                  </div>
                </div>
                <button
                  id="close-view-note-btn"
                  onClick={() => setSelectedNote(null)}
                  className="text-[var(--color-text-meta)] hover:text-slate-700 bg-slate-50 border-[var(--color-border-subtle)] p-1.5 rounded-full transition-all"
                >
                  <span className="material-symbols-outlined text-xs block">
                    close
                  </span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4 sm:gap-5 custom-scrollbar bg-slate-50/40">
                <div className="text-slate-600 text-sm leading-relaxed whitespace-pre-wrap shrink-0 font-medium bg-white p-5 rounded-2xl border-[var(--color-border-subtle)] shadow-sm">
                  {selectedNote.content}
                </div>

                {renderAttachments(selectedNote)}
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Add Note Modal */}
      {isAddModalOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out]">
              <div className="flex justify-between items-center mb-6 border-b border-[var(--color-border-subtle)] pb-3">
                <h3 className="text-lg font-black font-title text-slate-900 tracking-tight">
                  Add Academic Note
                </h3>
                <button
                  id="close-add-modal-btn"
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-[var(--color-text-meta)] hover:text-slate-700 bg-slate-50 border-[var(--color-border-subtle)] p-1.5 rounded-full transition-all"
                >
                  <span className="material-symbols-outlined text-xs block">
                    close
                  </span>
                </button>
              </div>

              <form onSubmit={handleAddNote} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Note Title
                  </label>
                  <input
                    required
                    type="text"
                    value={newNote.title}
                    onChange={(e) =>
                      setNewNote({ ...newNote, title: e.target.value })
                    }
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:ring-0 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors placeholder-slate-400 text-xs"
                    placeholder="e.g., Calculus III - Section 4.5 Notes"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Content Body
                  </label>
                  <textarea
                    required
                    value={newNote.content}
                    onChange={(e) =>
                      setNewNote({ ...newNote, content: e.target.value })
                    }
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:ring-0 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors resize-none h-28 custom-scrollbar text-xs placeholder-slate-400"
                    placeholder="Summarize course content or insert details here..."
                  />
                </div>

                {!subjectId && (
                  <div>
                    <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                      Course Subject
                    </label>
                    <select
                      value={newNote.subject_id}
                      onChange={(e) =>
                        setNewNote({ ...newNote, subject_id: e.target.value })
                      }
                      className="w-full bg-white border-[var(--color-border-subtle)] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:ring-0 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors appearance-none text-xs text-slate-850"
                    >
                      <option value="">Select Course</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Learning Materials / Attachments (Optional)
                  </label>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,image/*"
                    onChange={(e) => {
                      if (e.target.files) {
                        setSelectedFiles(Array.from(e.target.files));
                      }
                    }}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-2xl px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-0 focus:border-orange-500 transition-colors text-xs file:mr-3 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100"
                  />
                  {selectedFiles.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5 max-h-32 overflow-y-auto custom-scrollbar">
                      {selectedFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="p-2 bg-slate-50/60 border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <span className="material-symbols-outlined text-orange-600 shrink-0 text-[16px]">
                              {file.type.includes("image")
                                ? "image"
                                : file.type.includes("pdf")
                                  ? "picture_as_pdf"
                                  : "description"}
                            </span>
                            <span className="text-xs text-slate-500 truncate font-semibold">
                              {file.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedFiles(
                                selectedFiles.filter((_, i) => i !== idx),
                              )
                            }
                            className="text-[var(--color-text-meta)] hover:text-red-655 transition-colors ml-2 shrink-0"
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              close
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--color-border-subtle)] flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsAddModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={isSubmitting}
                  >
                    Save Note
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* Edit Note Modal */}
      {isEditModalOpen && editingNote && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-white border-[var(--color-border-subtle)] rounded-3xl w-full max-w-md p-6 shadow-2xl animate-[scaleIn_0.2s_ease-out]">
              <div className="flex justify-between items-center mb-6 border-b border-[var(--color-border-subtle)] pb-3">
                <h3 className="text-lg font-black font-title text-slate-900 tracking-tight">
                  Edit Academic Note
                </h3>
                <button
                  id="close-edit-modal-btn"
                  onClick={() => setIsEditModalOpen(false)}
                  className="text-[var(--color-text-meta)] hover:text-slate-700 bg-slate-50 border-[var(--color-border-subtle)] p-1.5 rounded-full transition-all"
                >
                  <span className="material-symbols-outlined text-xs block">
                    close
                  </span>
                </button>
              </div>

              <form onSubmit={handleEditNote} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Note Title
                  </label>
                  <input
                    required
                    type="text"
                    value={editingNote.title}
                    onChange={(e) =>
                      setEditingNote({ ...editingNote, title: e.target.value })
                    }
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:ring-0 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors placeholder-slate-400 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Content Body
                  </label>
                  <textarea
                    required
                    value={editingNote.content}
                    onChange={(e) =>
                      setEditingNote({
                        ...editingNote,
                        content: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:ring-0 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors resize-none h-28 custom-scrollbar text-xs"
                  />
                </div>

                {!subjectId && (
                  <div>
                    <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                      Course Subject
                    </label>
                    <select
                      value={editingNote.subject_id}
                      onChange={(e) =>
                        setEditingNote({
                          ...editingNote,
                          subject_id: parseInt(e.target.value),
                        })
                      }
                      className="w-full bg-white border-[var(--color-border-subtle)] rounded-2xl px-4 py-3 text-slate-900 font-medium focus:outline-none focus:ring-0 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-colors appearance-none text-xs text-slate-850"
                    >
                      <option value="">Select Course</option>
                      {Object.values(subjects).map((sub: any) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black text-slate-500 mb-1.5 uppercase tracking-wider">
                    Learning Materials / Attachments
                  </label>

                  {existingFiles.length > 0 && (
                    <div className="mb-3 flex flex-col gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                      {existingFiles.map((file, idx) => (
                        <div
                          key={`existing_${idx}`}
                          className="p-2 bg-slate-50/60 border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <span className="material-symbols-outlined text-orange-600 shrink-0 text-[16px]">
                              {file.type.includes("image")
                                ? "image"
                                : file.type.includes("pdf")
                                  ? "picture_as_pdf"
                                  : "description"}
                            </span>
                            <span className="text-xs text-slate-500 truncate font-semibold">
                              Existing File {idx + 1}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setExistingFiles(
                                existingFiles.filter((_, i) => i !== idx),
                              )
                            }
                            className="text-[var(--color-text-meta)] hover:text-red-655 transition-colors ml-2 shrink-0"
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              close
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <input
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,image/*"
                    onChange={(e) => {
                      if (e.target.files) {
                        setSelectedFiles([
                          ...selectedFiles,
                          ...Array.from(e.target.files),
                        ]);
                      }
                    }}
                    className="w-full bg-slate-50 border-[var(--color-border-subtle)] rounded-2xl px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-0 focus:border-orange-500 transition-colors text-xs file:mr-3 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100"
                  />

                  {selectedFiles.length > 0 && (
                    <div className="mt-2 flex flex-col gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                      {selectedFiles.map((file, idx) => (
                        <div
                          key={`new_${idx}`}
                          className="p-2 bg-slate-50/60 border border-[var(--color-border-subtle)] rounded-xl flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <span className="material-symbols-outlined text-orange-600 shrink-0 text-[16px]">
                              {file.type.includes("image")
                                ? "image"
                                : file.type.includes("pdf")
                                  ? "picture_as_pdf"
                                  : "description"}
                            </span>
                            <span className="text-xs text-slate-500 truncate font-semibold">
                              {file.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedFiles(
                                selectedFiles.filter((_, i) => i !== idx),
                              )
                            }
                            className="text-[var(--color-text-meta)] hover:text-red-655 transition-colors ml-2 shrink-0"
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              close
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--color-border-subtle)] flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsEditModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    loading={isSubmitting}
                  >
                    Save Changes
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
