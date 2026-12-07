import { eraById } from "../eras";
import { contextLine, cx, dateBadge, formatAm, formatBc } from "../format";
import type { Person, ResolvedEvent } from "../types";
import { useUi } from "../ui";

export function Detail() {
  const ui = useUi();
  const close = () => ui.setSheetOpen(false);
  return (
    <div className="detail">
      <div className="detail-bar">
        <button type="button" className="text-button mobile-only" onClick={close}>
          Close
        </button>
        {ui.focus && (
          <button type="button" className="text-button" onClick={() => ui.select(null)}>
            Clear selection
          </button>
        )}
      </div>
      {!ui.focus && <Welcome />}
      {ui.focus?.kind === "event" && <EventDetail event={ui.model.eventsById[ui.focus.id]} />}
      {ui.focus?.kind === "person" && <PersonDetail person={ui.model.byId[ui.focus.id]} />}
    </div>
  );
}

function Welcome() {
  const ui = useUi();
  return (
    <div className="welcome">
      <h2>Start anywhere</h2>
      <p>
        Choose a story to see who was there. Choose a person to see parents, children, and the years Genesis gives them.
        Trace a line and it lights up back to Adam.
      </p>
      <div className="welcome-actions">
        <button type="button" onClick={() => ui.select({ kind: "event", id: "creation" })}>
          Begin with Creation
        </button>
        <button type="button" onClick={() => ui.select({ kind: "person", id: "abraham" })}>
          Open Abraham
        </button>
      </div>
    </div>
  );
}

function EventDetail({ event }: { event: ResolvedEvent }) {
  const ui = useUi();
  const badge = dateBadge(event.date);
  const era = eraById(event.era);
  const bc =
    event.date.kind !== "unspecified" &&
    event.date.kind !== "bounded" &&
    event.date.year !== undefined
      ? formatBc(event.date.year, ui.model.chrono.bcView.creationBc)
      : null;
  const context = contextLine(event.date, ui.model.chrono.anchors);
  const meth = ui.model.chrono.people.methuselah;
  const flood = ui.model.chrono.anchors.flood?.year;
  return (
    <article className="detail-body">
      <p className="eyebrow">{era.label} · {era.chapters}</p>
      <h2>{event.title}</h2>
      <p className={cx("date-tag", badge.tone)}>{badge.primary}</p>
      <p className="certainty-line">{badge.tag}</p>
      {event.date.how && <p className="how">{event.date.how}</p>}
      {event.date.note && <p className="how">{event.date.note}</p>}
      {context && <p className="how">{context}</p>}
      {bc && <p className="bc">{bc}. {ui.model.chrono.bcView.caution}</p>}
      <p className="prose">{event.summary}</p>
      {event.id === "flood" && meth?.death && flood !== undefined && meth.death.year === flood && (
        <p className="insight">
          By the ages in Genesis 5, Methuselah’s {meth.lifespanYears} years end in {formatAm(flood)}, this same year.
          The flood story does not mention him.
        </p>
      )}
      <p className="verse-list">{event.refs.join(" · ")}</p>
      <h3>People in this story</h3>
      <div className="link-list">
        {event.personIds.map((id) => (
          <button key={id} type="button" onClick={() => ui.select({ kind: "person", id })}>
            {ui.model.byId[id]?.name}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="primary"
        onClick={() => {
          ui.setTab("family");
          if (!ui.desktop) ui.setSheetOpen(false);
        }}
      >
        Show them in the family
      </button>
    </article>
  );
}

function PersonDetail({ person }: { person: Person }) {
  const ui = useUi();
  const life = ui.model.chrono.people[person.id];
  const path = ui.model.lineage(person.id);
  const reachesAdam = path[0]?.id === "adam" && path.length > 1;
  const events = ui.model.eventsForPerson[person.id] ?? [];
  const kids = ui.model.childrenByFather[person.id] ?? [];
  const insights = buildInsights(person.id, ui);
  return (
    <article className="detail-body">
      <p className="eyebrow">{person.kind === "clan" ? "A people in Genesis" : "Person"}</p>
      <h2>{person.name}</h2>
      {person.hebrew && <p className="hebrew">{person.hebrew}</p>}
      {person.alsoCalled && person.alsoCalled.length > 0 && <p className="also">Also called {person.alsoCalled.join(", ")}.</p>}
      {person.disambiguator && <p className="also">{person.disambiguator}</p>}
      {person.meaning && (
        <p className="meaning">
          {person.meaning.basis === "genesis"
            ? person.meaning.text
            : `The Hebrew name is understood to mean: ${person.meaning.text}`}
        </p>
      )}
      {life?.birth && (
        <p className="how">
          Born {formatAm(life.birth.year)}. {life.birth.certainty === "derived" ? "Worked out from several verses." : "Counted from the ages Genesis gives."} {life.birth.how}
        </p>
      )}
      {life?.parentAgeAtBirth && (
        <p className="how">
          Father’s age at this birth: {life.parentAgeAtBirth.age}. {life.parentAgeAtBirth.how}
        </p>
      )}
      {life?.death && (
        <p className="how">
          {life.end === "taken" ? "Taken" : "Died"} {formatAm(life.death.year)}
          {life.lifespanYears ? `, ${life.lifespanYears} years` : ""}. {life.death.how}
        </p>
      )}
      {!life?.birth && person.kind === "person" && <p className="how">Genesis does not give {person.name} a birth year.</p>}
      {insights.map((line) => (
        <p key={line} className="insight">
          {line}
        </p>
      ))}
      {person.note && <p className="insight">{person.note}</p>}
      <p className="prose">{person.summary}</p>
      {person.keyVerses.length > 0 && <p className="verse-list">{person.keyVerses.join(" · ")}</p>}
      <Relation title="Parents" ids={[person.fatherId, person.motherId].filter((id): id is string => Boolean(id))} />
      <Relation title="Spouses" ids={person.spouseIds} />
      {kids.length > 0 && (
        <>
          <h3>Children</h3>
          <div className="link-list">
            {kids.map((child) => {
              const mother = child.motherId ? ui.model.byId[child.motherId] : undefined;
              return (
                <button key={child.id} type="button" onClick={() => ui.select({ kind: "person", id: child.id })}>
                  {child.name}
                  {mother ? ` · ${mother.name}` : ""}
                </button>
              );
            })}
          </div>
        </>
      )}
      <h3>Stories</h3>
      {events.length === 0 && <p className="how">This name is not in one of the timeline stories. The family link is still here.</p>}
      <div className="link-list">
        {events.map((event) => (
          <button key={event.id} type="button" onClick={() => ui.select({ kind: "event", id: event.id })}>
            {event.title}
          </button>
        ))}
      </div>
      {reachesAdam ? (
        <button type="button" className="primary" onClick={() => ui.trace(person.id)}>
          Trace line to Adam
        </button>
      ) : (
        path.length > 1 && (
          <button type="button" className="primary" onClick={() => ui.trace(person.id)}>
            Highlight this family
          </button>
        )
      )}
      {!reachesAdam && path.length <= 1 && person.id !== "adam" && (
        <p className="how">Genesis does not name a father for {person.name}, so there is no line back to Adam to trace.</p>
      )}
      {path.length > 1 && (
        <ol className="crumb">
          {path.map((ancestor) => (
            <li key={ancestor.id}>
              <button type="button" onClick={() => ui.select({ kind: "person", id: ancestor.id })}>
                {ancestor.name}
              </button>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

function Relation({ title, ids }: { title: string; ids: string[] }) {
  const ui = useUi();
  if (ids.length === 0) return null;
  return (
    <>
      <h3>{title}</h3>
      <div className="link-list">
        {ids.map((id) => (
          <button key={id} type="button" onClick={() => ui.select({ kind: "person", id })}>
            {ui.model.byId[id]?.name}
          </button>
        ))}
      </div>
    </>
  );
}

function buildInsights(id: string, ui: ReturnType<typeof useUi>): string[] {
  const life = ui.model.chrono.people[id];
  const lines: string[] = [];
  if (!life?.death || !life.birth) return lines;
  const flood = ui.model.chrono.anchors.flood?.year;
  const abrahamDeath = ui.model.chrono.people.abraham?.death?.year;
  const call = ui.model.chrono.anchors["call-abram"]?.year;
  if (id === "methuselah" && flood !== undefined && life.death.year === flood) {
    lines.push(
      `His ${life.lifespanYears} years end in ${formatAm(flood)}, the year of the flood. Genesis says that he died. It does not say that he died in the flood.`,
    );
  }
  if (id === "shem" && abrahamDeath !== undefined && life.death.year > abrahamDeath) {
    lines.push(`By these ages he dies in ${formatAm(life.death.year)}, ${life.death.year - abrahamDeath} years after Abraham.`);
  }
  if (id === "noah" && call !== undefined && life.death.year < call) {
    lines.push(
      `By these ages he dies in ${formatAm(life.death.year)}, ${call - life.death.year} years before Abram leaves Haran.`,
    );
  }
  if (id === "lamech" && flood !== undefined && life.death.year < flood) {
    lines.push(`His years end in ${formatAm(life.death.year)}, ${flood - life.death.year} years before the flood.`);
  }
  return lines;
}
