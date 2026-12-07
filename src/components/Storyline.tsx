import { useEffect, useMemo, useState } from "react";
import { cx, prefersReducedMotion } from "../format";
import { BIBLE_ERAS, TIMELINE_SCALE_NOTE, assembleTimeline, type TimelineEntry } from "../timeline/assemble";
import { useUi } from "../ui";

export function Storyline() {
  const ui = useUi();
  const timeline = useMemo(() => assembleTimeline(ui.model), [ui.model]);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [activeEra, setActiveEra] = useState(BIBLE_ERAS[0].id);
  const needle = query.trim().toLowerCase();

  const visible = timeline.filter((entry) => {
    if (needle.length < 2) return true;
    const people = entry.people.map((person) => person.name).join(" ");
    return `${entry.title} ${entry.summary} ${entry.refs.join(" ")} ${people} ${entry.dateLabel}`
      .toLowerCase()
      .includes(needle);
  });

  useEffect(() => {
    const headers = [...document.querySelectorAll<HTMLElement>("[data-era-header]")];
    if (headers.length === 0) return;
    const observer = new IntersectionObserver(
      (records) => {
        const visibleHeaders = records
          .filter((record) => record.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const era = visibleHeaders[0]?.target.getAttribute("data-era-header");
        if (era) setActiveEra(era as typeof activeEra);
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
    );
    for (const header of headers) observer.observe(header);
    return () => observer.disconnect();
  }, [visible.length]);

  const jump = (id: (typeof BIBLE_ERAS)[number]["id"]) => {
    setActiveEra(id);
    document.getElementById(`era-${id}`)?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  };

  const toggle = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <div className="story">
      <a className="skip" href="#timeline-start">
        Skip to the timeline
      </a>
      <header className="story-mast">
        <div className="story-brand">
          <p className="eyebrow">Genesis</p>
          <h1>From the beginning</h1>
        </div>
        <div className="story-links">
          <button type="button" onClick={() => ui.setTab("family")}>
            Family
          </button>
          <button type="button" onClick={() => ui.setTab("lifespans")}>
            Lifespans
          </button>
          <button type="button" onClick={() => ui.setAboutOpen(true)}>
            About the years
          </button>
        </div>
        <label className="story-search">
          <span className="sr-only">Search the timeline</span>
          <input
            value={query}
            placeholder="Search the timeline"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <nav className="jump" aria-label="Jump to an era">
          {BIBLE_ERAS.map((era) => (
            <button
              key={era.id}
              type="button"
              data-era={era.id}
              aria-current={activeEra === era.id ? "true" : undefined}
              onClick={() => jump(era.id)}
            >
              {era.short}
            </button>
          ))}
        </nav>
      </header>
      <p className="scale-note">{TIMELINE_SCALE_NOTE}</p>
      <div id="timeline-start">
        {visible.length === 0 && <p className="scale-note">Nothing on the timeline matches that.</p>}
        {BIBLE_ERAS.map((era) => {
          const events = visible.filter((entry) => entry.era === era.id);
          if (events.length === 0) return null;
          return (
            <section key={era.id} id={`era-${era.id}`} className={cx("story-era", `era-${era.id}`)}>
              <header className="era-head" data-era-header={era.id}>
                <p className="era-kicker">{era.years}</p>
                <h2>{era.label}</h2>
                <p>{era.summary}</p>
              </header>
              <ol className="rail">
                {events.map((entry) => (
                  <EventNode
                    key={entry.id}
                    entry={entry}
                    open={openId === entry.id}
                    onToggle={() => toggle(entry.id)}
                  />
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function EventNode({
  entry,
  open,
  onToggle,
}: {
  entry: TimelineEntry;
  open: boolean;
  onToggle: () => void;
}) {
  const ui = useUi();
  return (
    <li className={cx("story-node", open && "is-open")}>
      <button type="button" className="node-hit" aria-expanded={open} onClick={onToggle}>
        <span className="node-date">{entry.dateLabel}</span>
        <span className="node-title">{entry.title}</span>
      </button>
      {open && (
        <div className="node-card">
          {entry.amLabel && <p className="node-am">{entry.amLabel}, counted from Genesis</p>}
          {entry.dateNote && <p className="node-note">{entry.dateNote}</p>}
          <p>{entry.summary}</p>
          {entry.refs.length > 0 && <p className="node-refs">{entry.refs.join(" · ")}</p>}
          {entry.people.length > 0 && (
            <div className="node-people">
              {entry.people.map((person) =>
                person.id ? (
                  <button key={person.id} type="button" onClick={() => ui.select({ kind: "person", id: person.id as string })}>
                    {person.name}
                  </button>
                ) : (
                  <span key={person.name}>{person.name}</span>
                ),
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
