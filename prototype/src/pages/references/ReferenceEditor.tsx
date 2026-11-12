import { useState } from "react";
import { type Group, KIND_ICON, KIND_LABEL, KINDS, type Reference } from "../../data/types";

export function ReferenceEditor({
  reference: r,
  groups,
  onSave,
  onCancel,
}: {
  reference: Reference;
  groups: Group[];
  onSave: (patch: Omit<Reference, "id">) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Omit<Reference, "id">>({
    title: r.title,
    kind: r.kind,
    description: r.description,
    url: r.url ?? "",
    groupId: r.groupId,
  });

  return (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!draft.title.trim()) return;
        onSave({ ...draft, title: draft.title.trim(), description: draft.description.trim(), url: draft.url?.trim() || undefined });
      }}
    >
      <h2>Edit reference</h2>
      <label>
        Title
        <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} autoFocus />
      </label>
      <div className="form-row">
        <label>
          Type
          <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as Reference["kind"] })}>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_ICON[k]} {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Group
          <select value={draft.groupId} onChange={(e) => setDraft({ ...draft, groupId: e.target.value })}>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        URL
        <input value={draft.url} placeholder="https://…" onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
      </label>
      <label>
        Description
        <textarea
          rows={3}
          value={draft.description}
          placeholder="Notes, address, why you saved it…"
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
      </label>
      <p className="muted">Changes show everywhere this reference appears, including its itinerary activity.</p>
      <div className="dialog-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary" disabled={!draft.title.trim()}>
          Save changes
        </button>
      </div>
    </form>
  );
}
