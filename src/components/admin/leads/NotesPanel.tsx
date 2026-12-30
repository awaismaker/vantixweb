'use client';

import { useActionState, useEffect, useState } from 'react';
import { Pencil, History, StickyNote } from 'lucide-react';
import { addNoteAction, editNoteAction, type NoteFormState } from '@/app/(admin)/admin/leads/actions';
import { Button, IconButton } from '@/components/admin/ui/Button';
import { EmptyState } from '@/components/admin/ui/EmptyState';

export type LeadNoteData = {
  id: string;
  authorId: string | null;
  authorName: string;
  authorEmail: string;
  content: string;
  history: { content: string; editedAt: string }[];
  createdAt: string;
  updatedAt: string;
};

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

const initialState: NoteFormState = { status: 'idle' };

function NoteEditor({ note, leadId, onDone }: { note: LeadNoteData; leadId: string; onDone: () => void }) {
  const boundAction = editNoteAction.bind(null, note.id, leadId);
  const [state, formAction, isPending] = useActionState(boundAction, initialState);

  // Closing the editor is a side effect of the save succeeding, not something
  // that should happen mid-render — setting a *different* component's state
  // (the parent's `editing` flag) while this component renders is exactly
  // what useEffect exists to defer.
  useEffect(() => {
    if (state.status === 'success') onDone();
  }, [state, onDone]);

  return (
    <form action={formAction} className="mt-2 space-y-2">
      <textarea
        name="content"
        defaultValue={note.content}
        required
        rows={3}
        className="w-full rounded-lg border border-line bg-white/[0.025] p-2.5 text-[0.8125rem] text-bone focus:border-accent/60 focus:outline-none"
      />
      {state.status === 'error' && <p className="text-[0.75rem] text-accent">{state.message}</p>}
      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" size="xs" isLoading={isPending}>
          Save
        </Button>
        <Button type="button" variant="ghost" size="xs" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function NoteItem({ note, leadId, canEditThis }: { note: LeadNoteData; leadId: string; canEditThis: boolean }) {
  const [editing, setEditing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const wasEdited = note.history.length > 0;

  return (
    <li className="rounded-2xl border border-line bg-white/[0.015] p-4 transition-colors hover:border-line-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[0.8125rem] font-medium text-bone">{note.authorName}</span>
          <span className="ml-2 text-[0.75rem] text-muted-2">{dateFormatter.format(new Date(note.createdAt))}</span>
          {wasEdited && <span className="ml-2 text-[0.75rem] text-muted-2">· edited</span>}
        </div>
        {canEditThis && !editing && (
          <IconButton icon={<Pencil className="size-3.5" />} label="Edit note" size="xs" onClick={() => setEditing(true)} />
        )}
      </div>

      {editing ? (
        <NoteEditor note={note} leadId={leadId} onDone={() => setEditing(false)} />
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-[0.875rem] leading-relaxed text-bone/90">{note.content}</p>
      )}

      {wasEdited && !editing && (
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          className="mt-2 inline-flex items-center gap-1.5 text-[0.75rem] text-muted-2 hover:text-muted"
        >
          <History className="size-3" />
          {showHistory ? 'Hide' : 'Show'} previous version{note.history.length > 1 ? 's' : ''}
        </button>
      )}
      {showHistory && (
        <ul className="mt-2 space-y-2 border-l border-line pl-3">
          {[...note.history].reverse().map((version, i) => (
            <li key={i} className="text-[0.8125rem] text-muted">
              <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-muted-2">
                {dateFormatter.format(new Date(version.editedAt))}
              </p>
              <p className="mt-0.5 whitespace-pre-wrap">{version.content}</p>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function NotesPanel({
  leadId,
  notes,
  currentUserId,
  isOwner,
}: {
  leadId: string;
  notes: LeadNoteData[];
  currentUserId: string;
  isOwner: boolean;
}) {
  const boundAddAction = addNoteAction.bind(null, leadId);
  const [addState, addFormAction, isAdding] = useActionState(boundAddAction, initialState);

  return (
    <div className="space-y-4">
      <form action={addFormAction} className="space-y-2">
        <textarea
          name="content"
          required
          rows={3}
          placeholder="Add an internal note — never shown to the client…"
          className="w-full rounded-lg border border-line bg-white/[0.025] p-3 text-[0.875rem] text-bone placeholder:text-muted-2 focus:border-accent/60 focus:outline-none"
        />
        {addState.status === 'error' && <p className="text-[0.75rem] text-accent">{addState.message}</p>}
        <Button type="submit" variant="primary" size="sm" isLoading={isAdding}>
          Add note
        </Button>
      </form>

      {notes.length > 0 ? (
        <ul className="space-y-3">
          {notes.map((note) => (
            <NoteItem key={note.id} note={note} leadId={leadId} canEditThis={isOwner || note.authorId === currentUserId} />
          ))}
        </ul>
      ) : (
        <EmptyState icon={StickyNote} title="No notes yet" description="Internal notes you add here are never shown to the client." compact />
      )}
    </div>
  );
}
