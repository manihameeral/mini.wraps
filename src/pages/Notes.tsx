import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { readJson, writeJson } from "../lib/storage";

interface Note {
  id: string;
  text: string;
  createdAt: number;
}

function getNoteKey(email: string) {
  return `notes_${email}`;
}

export default function NotesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Note[]>([]);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    if (!user?.email) return;
    setNotes(readJson<Note[]>(getNoteKey(user.email), []));
  }, [user?.email]);

  const save = (updated: Note[]) => {
    setNotes(updated);
    if (user?.email) writeJson(getNoteKey(user.email), updated);
  };

  const addNote = () => {
    if (!draft.trim()) return;
    save([
      { id: `${Date.now()}_${Math.random()}`, text: draft.trim(), createdAt: Date.now() },
      ...notes,
    ]);
    setDraft("");
  };

  const deleteNote = (id: string) => {
    if (window.confirm("Remove this note?")) save(notes.filter((n) => n.id !== id));
  };

  const saveEdit = () => {
    if (!editText.trim()) return;
    save(notes.map((n) => (n.id === editingId ? { ...n, text: editText.trim() } : n)));
    setEditingId(null);
    setEditText("");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="rounded-lg p-2 hover:bg-secondary">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-lg font-bold text-ink">My Notes</h1>
      </div>

      <div className="mb-6 rounded-2xl border border-border bg-surface p-4">
        <p className="mb-2.5 text-sm font-semibold text-ink">New Note</p>
        <textarea
          className="mb-3 min-h-20 w-full rounded-[10px] border-[1.5px] border-border p-3 text-sm outline-none focus:border-primary"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a gift idea, reminder, or anything..."
        />
        <button
          type="button"
          onClick={addNote}
          disabled={!draft.trim()}
          className={`flex w-full items-center justify-center gap-1.5 rounded-[10px] py-3 text-sm font-semibold ${
            draft.trim() ? "bg-primary text-white" : "bg-border text-muted"
          }`}
        >
          <Plus size={16} />
          Save Note
        </button>
      </div>

      {notes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-muted">
          <FileText size={40} className="text-border" />
          <p className="text-sm">No notes yet. Add your first one above!</p>
        </div>
      ) : (
        <>
          <h2 className="mb-3 text-[15px] font-bold text-ink">
            {notes.length} {notes.length === 1 ? "Note" : "Notes"}
          </h2>
          {notes.map((note) => (
            <div key={note.id} className="mb-2.5 rounded-[14px] border border-border bg-surface p-3.5">
              {editingId === note.id ? (
                <>
                  <textarea
                    className="mb-2.5 min-h-[70px] w-full rounded-[10px] border-[1.5px] border-primary p-2.5 text-sm outline-none"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    autoFocus
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-border px-4 py-2 text-[13px] font-semibold text-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={saveEdit}
                      className="rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-white"
                    >
                      Save
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm leading-6 text-ink">{note.text}</p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-[11px] text-muted">
                      {new Date(note.createdAt).toLocaleDateString("en-PK", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(note.id);
                          setEditText(note.text);
                        }}
                      >
                        <Pencil size={14} className="text-gold" />
                      </button>
                      <button type="button" onClick={() => deleteNote(note.id)}>
                        <Trash2 size={14} className="text-danger" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
