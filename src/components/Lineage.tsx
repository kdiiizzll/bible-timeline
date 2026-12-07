import { cx, formatAm } from "../format";
import type { Person } from "../types";
import { useUi } from "../ui";

export function Lineage({ wide = false }: { wide?: boolean }) {
  const ui = useUi();
  const adam = ui.model.byId.adam;
  return (
    <div className={cx("tree-mount", "outline", wide && "wide", ui.tracedId && "is-tracing")}>
      <div className="tree-head">
        <h2>The family</h2>
        <p>Adam’s line runs straight down. Brothers and other families sit beside that line. Open a card to follow a branch.</p>
      </div>
      <PathBanner />
      <OutlineNode person={adam} />
      <ExtraPeople />
    </div>
  );
}

function PathBanner() {
  const ui = useUi();
  if (!ui.tracedId) return null;
  const path = ui.model.lineage(ui.tracedId);
  const reachesAdam = path[0]?.id === "adam";
  return (
    <div className="path-banner">
      <div className="path-banner-top">
        <p>{reachesAdam ? "Line back to Adam" : "Family that Genesis names"}</p>
        <button type="button" onClick={ui.clearTrace}>
          Clear
        </button>
      </div>
      <ol>
        {path.map((person) => (
          <li key={person.id}>
            <button
              type="button"
              className={cx(person.id === ui.tracedId && "is-end")}
              onClick={() => ui.select({ kind: "person", id: person.id })}
            >
              {person.name}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function yearsOf(person: Person): string | null {
  const ui = useUi();
  const life = ui.model.chrono.people[person.id];
  if (!life?.birth) return null;
  if (!life.death) return `born ${formatAm(life.birth.year)}`;
  const end = life.end === "taken" ? "taken" : null;
  const span = `${formatAm(life.birth.year)}–${life.death.year.toLocaleString("en-US")}`;
  return end ? `${span} · ${end}` : span;
}

export function PersonCard({ person }: { person: Person }) {
  const ui = useUi();
  const selected = ui.focus?.kind === "person" && ui.focus.id === person.id;
  const involved = ui.involvedIds.has(person.id);
  const onPath = ui.pathIds.has(person.id);
  const dim = ui.normalizedQuery.length >= 2 && !ui.personMatches(person);
  const kids = ui.model.childrenByFather[person.id] ?? [];
  const open = ui.isOpen(person.id);
  const mother = person.motherId ? ui.model.byId[person.motherId] : undefined;
  const fatherKids = person.fatherId ? (ui.model.childrenByFather[person.fatherId] ?? []) : [];
  const mothers = new Set(fatherKids.map((child) => child.motherId).filter(Boolean));
  const life = yearsOf(person);

  return (
    <article
      className={cx("person-card", selected && "is-selected", involved && "is-involved", onPath && "on-path", dim && "is-dim")}
      data-node={person.id}
    >
      <button
        type="button"
        className="person-hit"
        aria-pressed={selected}
        onClick={() => ui.select({ kind: "person", id: person.id })}
      >
        {person.badge && <span className="badge">{person.badge}</span>}
        <span className="person-name">{person.name}</span>
        {person.alsoCalled && person.alsoCalled.length > 0 && (
          <span className="person-also">also {person.alsoCalled.join(", ")}</span>
        )}
        {person.disambiguator && <span className="person-also">{person.disambiguator}</span>}
        {mother && mothers.size > 1 && <span className="person-also">{mother.name}</span>}
        {life && <span className="person-years">{life}</span>}
      </button>
      {person.spouseIds.length > 0 && (
        <div className="spouse-row">
          {person.spouseIds.map((id) => {
            const spouse = ui.model.byId[id];
            if (!spouse) return null;
            return (
              <button key={id} type="button" className="mini" onClick={() => ui.select({ kind: "person", id })}>
                {spouse.name}
              </button>
            );
          })}
        </div>
      )}
      {kids.length > 0 && (
        <button type="button" className="family-toggle" aria-expanded={open} onClick={() => ui.toggle(person.id)}>
          {open ? "Hide family" : kids.length === 1 ? "Show 1 more" : `Show ${kids.length} more`}
        </button>
      )}
    </article>
  );
}

function OutlineNode({ person }: { person: Person }) {
  const ui = useUi();
  const kids = ui.model.childrenByFather[person.id] ?? [];
  const persons = kids.filter((child) => child.kind === "person");
  const clans = kids.filter((child) => child.kind === "clan");
  const spineChild = persons.find((child) => child.branch === "spine");
  const side = persons.filter((child) => child !== spineChild);
  const open = ui.isOpen(person.id);
  return (
    <div className={cx("og", ui.pathIds.has(person.id) && "on-path")}>
      <PersonCard person={person} />
      {open && (side.length > 0 || clans.length > 0) && (
        <div className="og-side">
          {side.map((child) => (
            <OutlineBranch key={child.id} person={child} />
          ))}
          {clans.length > 0 && <ClanRow clans={clans} />}
        </div>
      )}
      {open && spineChild && (
        <>
          <div className={cx("spine-link", ui.pathIds.has(spineChild.id) && "on-path")} />
          <OutlineNode person={spineChild} />
        </>
      )}
    </div>
  );
}

function OutlineBranch({ person }: { person: Person }) {
  const ui = useUi();
  const kids = ui.model.childrenByFather[person.id] ?? [];
  const open = ui.isOpen(person.id);
  return (
    <div className="og-branch">
      <PersonCard person={person} />
      {open && kids.length > 0 && (
        <div className="og-side">
          {kids
            .filter((child) => child.kind === "person")
            .map((child) => (
              <OutlineBranch key={child.id} person={child} />
            ))}
          <ClanRow clans={kids.filter((child) => child.kind === "clan")} />
        </div>
      )}
    </div>
  );
}

function ClanRow({ clans }: { clans: Person[] }) {
  const ui = useUi();
  if (clans.length === 0) return null;
  return (
    <div className="clan-row">
      <span>Peoples named here</span>
      {clans.map((clan) => (
        <button
          key={clan.id}
          type="button"
          className="mini"
          data-node={clan.id}
          onClick={() => ui.select({ kind: "person", id: clan.id })}
        >
          {clan.name}
        </button>
      ))}
    </div>
  );
}

function ExtraPeople() {
  const ui = useUi();
  const roots = ui.model.people.filter((person) => !person.fatherId && person.id !== "adam");
  if (roots.length === 0) return null;
  return (
    <section className="extras">
      <h3>Named in Genesis, parents not given</h3>
      <p>They still sit in the story. Wives are also listed on their husbands’ cards above.</p>
      <div className="extras-grid">
        {roots.map((person) => (
          <OutlineBranch key={person.id} person={person} />
        ))}
      </div>
    </section>
  );
}
