import { Dialog } from "../../components/Dialog";
import { SchedulePanel } from "../../components/SchedulePanel";
import type { TripActions } from "../../data/actions";
import { activityFor, dayCounts, groupName, tripDays } from "../../data/selectors";
import { useStore } from "../../data/StoreProvider";
import { KIND_ICON, type Trip } from "../../data/types";
import { dayLabel } from "../../lib/dates";
import { navigate } from "../../lib/route";

// Model A's consolidated "Manage schedule" controls, using Model B's scheduling panel.
export function ManageScheduleDialog({
  trip,
  refId,
  actions,
  onClose,
}: {
  trip: Trip;
  refId: string;
  actions: TripActions;
  onClose: () => void;
}) {
  const store = useStore();
  const r = trip.references[refId];
  const existing = activityFor(trip, refId);
  const days = tripDays(trip);
  const title = `${existing ? "Manage schedule" : "Schedule"}: ${KIND_ICON[r.kind]} ${r.title}`;

  return (
    <Dialog title={title} onClose={onClose} wide>
      <SchedulePanel
        id={`dlg-${refId}`}
        heading={title}
        days={days}
        dayCounts={dayCounts(trip)}
        defaultDay={existing?.date ?? store.selectedDay(trip.id, days)}
        initialTime={existing?.time ?? null}
        submitLabel={(d) => (existing ? `Save · ${dayLabel(d)}` : `Add to ${dayLabel(d)}`)}
        onSubmit={(date, time) => {
          actions.schedule(refId, date, time, "update", true);
          onClose();
        }}
        onCancel={onClose}
      >
        <p className="hint muted-hint">
          The card stays in {groupName(trip, r.groupId)} with a 📅 scheduled badge; the itinerary links to it.
        </p>
        {existing && (
          <div className="dialog-secondary">
            <button
              type="button"
              className="link"
              onClick={() => {
                store.setSelectedDay(trip.id, existing.date);
                store.flash({ activityId: existing.id, label: "Here it is" });
                navigate({ page: "itinerary", tripId: trip.id });
              }}
            >
              View on itinerary →
            </button>
            <button
              type="button"
              className="unschedule"
              onClick={() => {
                actions.unschedule(existing);
                onClose();
              }}
            >
              Unschedule
            </button>
          </div>
        )}
      </SchedulePanel>
    </Dialog>
  );
}
