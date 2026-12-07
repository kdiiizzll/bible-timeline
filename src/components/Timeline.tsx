import { useState } from "react";
import { eraById } from "../eras";
import { contextLine, cx, dateBadge, formatBc } from "../format";
import type { ResolvedEvent } from "../types";
import { useUi } from "../ui";
import { Lifespans } from "./Lifespans";

function bcTextOf(event: ResolvedEvent, creationBc: number): string | null {
  const date = event.date;
  if (date.kind === "unspecified" || date.kind === "bounded" || date.year === undefined) return null;
  if (date.kind === "range" && date.endYear !== undefined) {
    const start = creationBc - date.year;
    const end = creationBc - date.endYear;
    return `c. ${start.toLocaleString("en-US")}–${end.toLocaleString("en-US")} BC`;
  }
  return formatBc(date.year, creationBc);
}

export function Timeline() {
  const ui = useUi();
  const events = ui.visibleEvents;
  const [overlay, setOverlay] = useState(() => !window.matchMedia("(max-width: 720px)").matches);
  return (
    <div className="timeline">
      <button type="button" className="overlay-toggle" onClick={() => setOverlay((open) => !open)}>
        {overlay ? "Hide overlapping lives" : "Show overlapping lives"}
      </button>
      {overlay && <Lifespans variant="strip" />}
      {ui.era !== "all" && (
        <p className="filter-note">
          {eraById(ui.era).chapters}. {eraById(ui.era).description}
        </p>
      )}
      {events.length === 0 && <p className="filter-note">No stories match that search in this era.</p>}
      <ol className="event-list">
        {events.map((event, index) => {
          const previous = events[index - 1];
          const gap =
            previous &&
            previous.date.kind === "point" &&
            event.date.kind === "point" &&
            previous.date.year !== undefined &&
            event.date.year !== undefined &&
            event.date.year - previous.date.year >= 200
              ? event.date.year - previous.date.year
              : null;
          return (
            <li key={event.id}>
              {gap !== null && (
                <p className="gap">{gap.toLocaleString("en-US")} years, by the ages in Genesis, between these stories.</p>
              )}
              <EventCard event={event} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function EventCard({ event }: { event: ResolvedEvent }) {
  const ui = useUi();
  const badge = dateBadge(event.date);
  const selected = ui.focus?.kind === "event" && ui.focus.id === event.id;
  const highlighted = ui.focus?.kind === "person" && event.personIds.includes(ui.focus.id);
  const era = eraById(event.era);
  const bc = bcTextOf(event, ui.model.chrono.bcView.creationBc);
  const context = contextLine(event.date, ui.model.chrono.anchors);
  return (
    <article
      className={cx("event-card", `era-${event.era}`, selected && "is-selected", highlighted && "is-highlight")}
      data-event={event.id}
    >
      <button type="button" className="event-hit" aria-pressed={selected} onClick={() => ui.select({ kind: "event", id: event.id })}>
        <span className="event-kicker">
          <span className={cx("date-tag", badge.tone)}>{badge.primary}</span>
          <span className="era-pill">{era.label}</span>
        </span>
        <span className="event-title">{event.title}</span>
        <span className="event-refs">{event.refs.join(" · ")}</span>
        <span className="event-summary">{event.summary}</span>
      </button>
      <div className="event-meta">
        <span className={cx("certainty", badge.tone)}>{badge.tag}</span>
        {bc && (
          <span className="bc" title={ui.model.chrono.bcView.caution}>
            {bc} · one traditional reading
          </span>
        )}
        {context && <span className="context-line">{context}</span>}
      </div>
      {event.personIds.length > 0 && (
        <div className="chip-row">
          {event.personIds.map((id) => {
            const person = ui.model.byId[id];
            if (!person) return null;
            return (
              <button key={id} type="button" className="mini" onClick={() => ui.select({ kind: "person", id })}>
                {person.name}
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
}
