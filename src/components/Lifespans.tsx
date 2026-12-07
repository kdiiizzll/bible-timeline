import { cx, formatAm } from "../format";
import type { ResolvedEvent } from "../types";
import { useUi } from "../ui";

const STRIP = ["adam", "methuselah", "noah", "shem", "abraham", "sarah", "isaac", "jacob", "joseph"];

function tickStyle(year: number, maxYear: number): { left: string; transform: string } {
  if (year <= 0) return { left: "0", transform: "none" };
  if (year >= maxYear) return { left: "100%", transform: "translateX(-100%)" };
  return { left: `${(year / maxYear) * 100}%`, transform: "translateX(-50%)" };
}

export function Lifespans({ variant }: { variant: "strip" | "full" }) {
  const ui = useUi();
  const lives = ui.model.chrono.people;
  const flood = ui.model.chrono.anchors.flood?.year ?? 0;
  const rows = (
    variant === "strip"
      ? STRIP.map((id) => ui.model.byId[id]).filter(Boolean)
      : ui.model.people.filter((person) => lives[person.id]?.birth && lives[person.id]?.death)
  ).sort((a, b) => {
    if (variant === "strip") return STRIP.indexOf(a.id) - STRIP.indexOf(b.id);
    return (lives[a.id]?.birth?.year ?? 0) - (lives[b.id]?.birth?.year ?? 0);
  });
  const maxYear = Math.max(
    ...Object.values(lives).map((life) => life.death?.year ?? life.birth?.year ?? 0),
    flood,
  );
  const dated = ui.model.events.filter(
    (event) => (event.date.kind === "point" || event.date.kind === "range") && event.date.year !== undefined,
  );

  const meth = lives.methuselah;
  const shem = lives.shem;
  const abraham = lives.abraham;

  return (
    <section className={cx("lifespans", variant)} aria-label={variant === "strip" ? "Lifespan overlay" : "Lifespans"}>
      <div className="life-intro">
        <h2>{variant === "strip" ? "Overlapping lives" : "Lifespans"}</h2>
        <p>
          Each bar is a life Genesis gives years for. The scale runs from Creation to Joseph’s death.
          {meth?.death && meth.death.year === flood && (
            <>
              {" "}
              Methuselah’s {meth.lifespanYears} years end in {formatAm(flood)}, the flood year. Genesis does not say he died in the waters.
            </>
          )}
          {shem?.death && abraham?.death && shem.death.year > abraham.death.year && (
            <>
              {" "}
              Shem dies in {formatAm(shem.death.year)}, {shem.death.year - abraham.death.year} years after Abraham.
            </>
          )}
        </p>
      </div>
      <div className="life-scroll">
        <div className="life-sheet" style={variant === "full" ? { minWidth: 1680 } : undefined}>
          <div className="life-row ruler">
            <div className="life-name">Year</div>
            <div className="life-track">
              {(variant === "strip" ? [0, 1000, maxYear] : [0, 500, 1000, 1500, 2000, maxYear])
                .filter((year) => Math.abs(year - flood) / maxYear > 0.07)
                .map((year) => (
                  <span key={year} className="tick" style={tickStyle(year, maxYear)}>
                    {formatAm(year)}
                  </span>
                ))}
              <span className="tick flood-tick" style={{ left: `${(flood / maxYear) * 100}%` }}>
                Flood
              </span>
              {variant === "full" &&
                dated.map((event) => <EventDot key={event.id} event={event} maxYear={maxYear} />)}
            </div>
          </div>
          {rows.map((person) => {
            const life = lives[person.id];
            if (!life?.birth || !life.death) return null;
            const left = (life.birth.year / maxYear) * 100;
            const width = ((life.death.year - life.birth.year) / maxYear) * 100;
            const showFigure = width >= 8;
            const selected = ui.focus?.kind === "person" && ui.focus.id === person.id;
            return (
              <div key={person.id} className="life-row">
                <button type="button" className="life-name" onClick={() => ui.select({ kind: "person", id: person.id })}>
                  {person.name}
                </button>
                <div className="life-track">
                  <span className="flood-mark" style={{ left: `${(flood / maxYear) * 100}%` }} />
                  <button
                    type="button"
                    className={cx(
                      "bar",
                      life.birth.year < flood ? "bar-early" : "bar-late",
                      life.end === "taken" && "bar-taken",
                      selected && "is-selected",
                      ui.pathIds.has(person.id) && "on-path",
                    )}
                    style={{ left: `${left}%`, width: `${Math.max(width, 0.35)}%` }}
                    onClick={() => ui.select({ kind: "person", id: person.id })}
                    aria-label={`${person.name}, ${formatAm(life.birth.year)} to ${formatAm(life.death.year)}${life.end === "taken" ? ", taken" : ""}`}
                  >
                    {showFigure && <span>{life.end === "taken" ? "taken" : life.lifespanYears}</span>}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function EventDot({ event, maxYear }: { event: ResolvedEvent; maxYear: number }) {
  const ui = useUi();
  if (event.date.year === undefined) return null;
  const selected = ui.focus?.kind === "event" && ui.focus.id === event.id;
  return (
    <button
      type="button"
      className={cx("event-dot", selected && "is-selected")}
      style={{ left: `${(event.date.year / maxYear) * 100}%` }}
      title={event.title}
      aria-label={event.title}
      onClick={() => {
        ui.select({ kind: "event", id: event.id });
        ui.setTab("timeline");
      }}
    />
  );
}

