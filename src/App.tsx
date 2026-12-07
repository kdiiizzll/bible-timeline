import { useEffect, useMemo, useState } from "react";
import { cx, prefersReducedMotion } from "./format";
import { getModel, type Model } from "./model";
import type { EraId, Person, ResolvedEvent } from "./types";
import { Detail } from "./components/Detail";
import { Lifespans } from "./components/Lifespans";
import { Lineage } from "./components/Lineage";
import { Storyline } from "./components/Storyline";
import { UiProvider, type Focus, type Tab, useUi } from "./ui";

function focusFromHash(model: Model): Focus | null {
  const raw = window.location.hash.replace(/^#/, "");
  if (raw.startsWith("person-")) {
    const id = decodeURIComponent(raw.slice("person-".length));
    return model.byId[id] ? { kind: "person", id } : null;
  }
  if (raw.startsWith("event-")) {
    const id = decodeURIComponent(raw.slice("event-".length));
    return model.eventsById[id] ? { kind: "event", id } : null;
  }
  return null;
}

function personScore(person: Person, query: string): number {
  const name = person.name.toLowerCase();
  const also = (person.alsoCalled ?? []).map((item) => item.toLowerCase());
  const aliases = (person.aliases ?? []).map((item) => item.toLowerCase());
  if (name === query || also.includes(query)) return 0;
  if (name.startsWith(query) || also.some((item) => item.startsWith(query))) return 1;
  if (name.includes(query) || also.some((item) => item.includes(query)) || aliases.some((item) => item.includes(query))) {
    return 2;
  }
  if ((person.disambiguator ?? "").toLowerCase().includes(query)) return 3;
  if (person.summary.toLowerCase().includes(query)) return 4;
  return 99;
}

function personMatches(person: Person, query: string): boolean {
  return personScore(person, query) < 99;
}

function eventScore(event: ResolvedEvent, model: Model, query: string): number {
  const title = event.title.toLowerCase();
  if (title.includes(query)) return 0;
  const names = event.personIds.map((id) => model.byId[id]?.name.toLowerCase() ?? "");
  if (names.some((name) => name === query || name.startsWith(query))) return 1;
  if (event.refs.join(" ").toLowerCase().includes(query)) return 2;
  if (event.summary.toLowerCase().includes(query)) return 3;
  return 99;
}

function eventMatches(event: ResolvedEvent, model: Model, query: string): boolean {
  return eventScore(event, model, query) < 99;
}

export function App() {
  const model = useMemo(() => getModel(), []);
  const [focus, setFocus] = useState<Focus | null>(() => focusFromHash(model));
  const [era, setEra] = useState<EraId | "all">("all");
  const [query, setQuery] = useState("");
  const [tracedId, setTracedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("timeline");
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const [sheetOpen, setSheetOpen] = useState(() => focusFromHash(model) !== null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width: 1100px)").matches);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1100px)");
    const onChange = () => setDesktop(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onHash = () => {
      const next = focusFromHash(model);
      setFocus(next);
      setSheetOpen(next !== null);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [model]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAboutOpen(false);
        setSheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pathIds = useMemo(() => {
    if (!tracedId) return new Set<string>();
    return new Set(model.lineage(tracedId).map((person) => person.id));
  }, [model, tracedId]);

  const involvedIds = useMemo(() => {
    if (focus?.kind !== "event") return new Set<string>();
    return new Set(model.eventsById[focus.id]?.personIds ?? []);
  }, [focus, model]);

  const normalizedQuery = query.trim().toLowerCase();

  const autoOpen = useMemo(() => {
    const ids = new Set<string>();
    const reveal = (personId: string) => {
      for (const ancestor of model.lineage(personId).slice(0, -1)) ids.add(ancestor.id);
    };
    if (tracedId) reveal(tracedId);
    if (focus?.kind === "person") reveal(focus.id);
    if (focus?.kind === "event") {
      for (const personId of model.eventsById[focus.id]?.personIds ?? []) reveal(personId);
    }
    if (normalizedQuery.length >= 2) {
      for (const person of model.people) {
        if (personMatches(person, normalizedQuery)) reveal(person.id);
      }
    }
    return ids;
  }, [focus, model, normalizedQuery, tracedId]);

  const isOpen = (id: string) => {
    if (autoOpen.has(id)) return true;
    if (closed.has(id)) return false;
    if (opened.has(id)) return true;
    return model.byId[id]?.branch === "spine";
  };

  const toggle = (id: string) => {
    if (isOpen(id) && !autoOpen.has(id)) {
      setClosed((prev) => new Set(prev).add(id));
      setOpened((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      return;
    }
    if (!isOpen(id)) {
      setOpened((prev) => new Set(prev).add(id));
      setClosed((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const select = (next: Focus | null) => {
    if (next?.kind === "person" && !model.byId[next.id]) return;
    if (next?.kind === "event" && !model.eventsById[next.id]) return;
    setFocus(next);
    setSheetOpen(next !== null);
    const hash = next ? `#${next.kind}-${encodeURIComponent(next.id)}` : "";
    const bare = `${window.location.pathname}${window.location.search}`;
    if (window.location.hash !== hash) {
      history.pushState(null, "", hash || bare);
    }
  };

  const trace = (id: string) => {
    setTracedId(id);
    select({ kind: "person", id });
    if (!desktop) {
      setTab("family");
      setSheetOpen(false);
    }
  };

  useEffect(() => {
    const behavior = prefersReducedMotion() ? "auto" : "smooth";
    if (focus?.kind === "event") {
      document.querySelector(`[data-event="${CSS.escape(focus.id)}"]`)?.scrollIntoView({
        block: "nearest",
        behavior,
      });
      const first = model.eventsById[focus.id]?.personIds.find((id) =>
        document.querySelector(`.tree-mount [data-node="${CSS.escape(id)}"]`),
      );
      if (first) {
        document
          .querySelector(`.tree-mount [data-node="${CSS.escape(first)}"]`)
          ?.scrollIntoView({ block: "nearest", behavior });
      }
    }
    if (focus?.kind === "person") {
      document
        .querySelector(`.tree-mount [data-node="${CSS.escape(focus.id)}"]`)
        ?.scrollIntoView({ block: "nearest", behavior });
      const firstEvent = model.eventsForPerson[focus.id]?.[0];
      if (firstEvent) {
        document.querySelector(`[data-event="${CSS.escape(firstEvent.id)}"]`)?.scrollIntoView({
          block: "nearest",
          behavior,
        });
      }
    }
  }, [focus, model, tab, tracedId]);

  const visibleEvents = model.events.filter((event) => {
    if (era !== "all" && event.era !== era) return false;
    if (normalizedQuery.length < 2) return true;
    return eventMatches(event, model, normalizedQuery);
  });

  const value = {
    model,
    focus,
    select,
    era,
    setEra,
    query,
    setQuery,
    tracedId,
    trace,
    clearTrace: () => setTracedId(null),
    pathIds,
    involvedIds,
    isOpen,
    toggle,
    tab,
    setTab,
    desktop,
    sheetOpen,
    setSheetOpen,
    aboutOpen,
    setAboutOpen,
    normalizedQuery,
    personMatches: (person: Person) => normalizedQuery.length < 2 || personMatches(person, normalizedQuery),
    visibleEvents,
  };

  return (
    <UiProvider value={value}>
      <Shell />
    </UiProvider>
  );
}

function Shell() {
  const ui = useUi();
  return (
    <div className={cx("app", `tab-${ui.tab}`)}>
      {ui.tab !== "timeline" && (
        <header className="back-bar">
          <button type="button" onClick={() => ui.setTab("timeline")}>
            Back to the timeline
          </button>
          <h1>{ui.tab === "family" ? "Family" : "Lifespans"}</h1>
          <button type="button" onClick={() => ui.setAboutOpen(true)}>
            About the years
          </button>
        </header>
      )}
      <main id="main" className="main-pane">
        {ui.tab === "timeline" && <Storyline />}
        {ui.tab === "family" && <Lineage wide={ui.desktop} />}
        {ui.tab === "lifespans" && <Lifespans variant="full" />}
      </main>
      {ui.sheetOpen && (
        <button className="scrim" aria-label="Close details" onClick={() => ui.setSheetOpen(false)} />
      )}
      <aside className={cx("detail-pane", ui.sheetOpen && "open")} aria-label="Details">
        <Detail />
      </aside>
      <AboutDialog />
    </div>
  );
}

function AboutDialog() {
  const ui = useUi();
  if (!ui.aboutOpen) return null;
  return (
    <div className="modal-root">
      <button className="scrim" aria-label="Close about the years" onClick={() => ui.setAboutOpen(false)} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="about-title">
        <div className="modal-head">
          <h2 id="about-title">About the years</h2>
          <button type="button" onClick={() => ui.setAboutOpen(false)}>
            Close
          </button>
        </div>
        {ui.model.chrono.notes.map((note) => (
          <section key={note.title}>
            <h3>{note.title}</h3>
            <p>{note.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
