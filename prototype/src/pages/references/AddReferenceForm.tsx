import { useState } from "react";
import { inferKind, type ReferenceInput } from "../../data/operations";
import { type Group, UNSORTED_ID } from "../../data/types";

// Model A's quick-save form, extended with a text description and a target group.
export function AddReferenceForm({ groups, onAdd }: { groups: Group[]; onAdd: (input: ReferenceInput) => void }) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [groupId, setGroupId] = useState(UNSORTED_ID);
  const group = groups.some((g) => g.id === groupId) ? groupId : UNSORTED_ID;

  return (
    <form
      className={`add-ref-form ${title || url || description ? "has-text" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        const u = url.trim() || undefined;
        onAdd({ title: title.trim(), url: u, kind: inferKind(u), description: description.trim(), groupId: group });
        setTitle("");
        setUrl("");
        setDescription("");
      }}
    >
      <input
        className="title-input"
        aria-label="Reference title"
        placeholder="Save a reference, e.g. Le Comptoir du Relais"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input className="extra" aria-label="URL (optional)" placeholder="URL (optional)" value={url} onChange={(e) => setUrl(e.target.value)} />
      <input
        className="wide extra"
        aria-label="Description (optional)"
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <label className="inline-label extra">
        Group
        <select value={group} onChange={(e) => setGroupId(e.target.value)}>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <button className="primary save-btn" type="submit" disabled={!title.trim()}>
        + Save
      </button>
    </form>
  );
}
