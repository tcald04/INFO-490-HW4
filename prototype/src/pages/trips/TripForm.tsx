import { type ChangeEvent, useState } from "react";
import { type TripInput, tripDateProblem } from "../../data/operations";
import type { Trip } from "../../data/types";

export function TripForm({
  trip,
  onSave,
  onCancel,
}: {
  trip?: Trip;
  onSave: (input: TripInput) => void;
  onCancel: () => void;
}) {
  const [input, setInput] = useState<TripInput>({
    name: trip?.name ?? "",
    destination: trip?.destination ?? "",
    startDate: trip?.startDate ?? "",
    endDate: trip?.endDate ?? "",
  });
  const [submitted, setSubmitted] = useState(false);
  const set = (k: keyof TripInput) => (e: ChangeEvent<HTMLInputElement>) =>
    setInput((i) => ({ ...i, [k]: e.target.value }));
  const problem = !input.name.trim() ? "Give the trip a name." : tripDateProblem(trip, input);

  return (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (problem) return;
        onSave({ ...input, name: input.name.trim(), destination: input.destination.trim() });
      }}
    >
      <h2>{trip ? "Edit trip" : "New trip"}</h2>
      <label>
        Trip name
        <input value={input.name} onChange={set("name")} placeholder="e.g. Paris" autoFocus />
      </label>
      <label>
        Destination
        <input value={input.destination} onChange={set("destination")} placeholder="e.g. Paris, France" />
      </label>
      <div className="form-row">
        <label>
          Start date
          <input type="date" value={input.startDate} onChange={set("startDate")} />
        </label>
        <label>
          End date
          <input type="date" value={input.endDate} min={input.startDate} onChange={set("endDate")} />
        </label>
      </div>
      {submitted && problem && (
        <p className="form-error" role="alert">
          {problem}
        </p>
      )}
      <div className="dialog-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary">
          {trip ? "Save changes" : "Create trip"}
        </button>
      </div>
    </form>
  );
}
