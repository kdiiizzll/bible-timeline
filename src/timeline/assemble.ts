import eras from "../../data/timeline/eras.json";
import scale from "../../data/timeline/scale.json";
import type { Model } from "../model";
import type { ResolvedEvent } from "../types";

export type BibleEraId = (typeof eras)[number]["id"];

export interface EraInfo {
  id: BibleEraId;
  label: string;
  short: string;
  years: string;
  summary: string;
}

export interface TimelinePerson {
  id?: string;
  name: string;
}

export interface TimelineEntry {
  id: string;
  title: string;
  era: BibleEraId;
  sortYear: number;
  seq: number;
  dateLabel: string;
  amLabel?: string;
  certainty: "stated" | "approximate" | "traditional" | "unstated";
  dateNote?: string;
  refs: string[];
  summary: string;
  people: TimelinePerson[];
}

export const BIBLE_ERAS = eras as EraInfo[];
export const ABRAHAM_BIRTH_BC = scale.abrahamBirthBc;
export const TIMELINE_SCALE_NOTE = scale.note;

const ERA_ORDER = new Map(BIBLE_ERAS.map((era, index) => [era.id, index]));

/** Negative numbers are BC. Year 0 is unused. */
export function amToSortYear(am: number, abrahamAm: number): number {
  return am - (abrahamAm + ABRAHAM_BIRTH_BC);
}

function formatBcAd(sortYear: number): string {
  const rounded = Math.round(sortYear);
  const abs = Math.abs(rounded).toLocaleString("en-US");
  return rounded < 0 ? `${abs} BC` : `AD ${abs}`;
}

function genesisDraft(
  event: ResolvedEvent,
  abrahamAm: number,
): Omit<TimelineEntry, "sortYear"> & { sortYear: number | null } {
  const era = (ERA_ORDER.has(event.era as BibleEraId) ? event.era : "primeval") as BibleEraId;
  const people = event.personIds.map((id) => ({ id, name: id }));
  if (event.date.kind === "bounded" && event.date.year !== undefined) {
    return {
      id: event.id,
      title: event.title,
      era,
      sortYear: amToSortYear(event.date.year, abrahamAm) - 1,
      seq: event.order,
      dateLabel: `Before AM ${event.date.year.toLocaleString("en-US")}`,
      certainty: "unstated",
      dateNote: event.date.note,
      refs: event.refs,
      summary: event.summary,
      people,
    };
  }
  if ((event.date.kind === "point" || event.date.kind === "range") && event.date.year !== undefined) {
    const start = amToSortYear(event.date.year, abrahamAm);
    const end = event.date.endYear !== undefined ? amToSortYear(event.date.endYear, abrahamAm) : undefined;
    const beforeAbraham = event.date.year < abrahamAm;
    const amLabel =
      event.date.endYear !== undefined
        ? `AM ${event.date.year.toLocaleString("en-US")}–${event.date.endYear.toLocaleString("en-US")}`
        : `AM ${event.date.year.toLocaleString("en-US")}`;
    const range = end !== undefined ? `${formatBcAd(start)}–${formatBcAd(end)}` : formatBcAd(start);
    return {
      id: event.id,
      title: event.title,
      era,
      sortYear: start,
      seq: event.order,
      dateLabel: beforeAbraham ? `c. ${range} · traditional, uncertain` : `c. ${range}`,
      amLabel,
      certainty: beforeAbraham ? "traditional" : "approximate",
      dateNote: event.date.note ?? event.date.how,
      refs: event.refs,
      summary: event.summary,
      people,
    };
  }
  return {
    id: event.id,
    title: event.title,
    era,
    sortYear: null,
    seq: event.order,
    dateLabel: "Year not stated",
    certainty: "unstated",
    dateNote: event.date.note,
    refs: event.refs,
    summary: event.summary,
    people,
  };
}

function fillUndated(drafts: Array<Omit<TimelineEntry, "sortYear"> & { sortYear: number | null }>) {
  const sorts = drafts.map((draft) => draft.sortYear);
  return drafts.map((draft, index) => {
    if (draft.sortYear !== null) return draft as TimelineEntry;
    let previous = index - 1;
    while (previous >= 0 && sorts[previous] === null) previous -= 1;
    let next = index + 1;
    while (next < sorts.length && sorts[next] === null) next += 1;
    const before = previous >= 0 ? sorts[previous] : null;
    const after = next < sorts.length ? sorts[next] : null;
    const slots = (next === sorts.length ? index : next) - (previous < 0 ? -1 : previous) - 1;
    const step = index - previous;
    let sortYear = 0;
    if (before !== null && after !== null) sortYear = before + ((after - before) * step) / (slots + 1);
    else if (before !== null) sortYear = before + step;
    else if (after !== null) sortYear = after - (slots - step + 1);
    return { ...draft, sortYear };
  });
}

export function assembleTimeline(model: Model): TimelineEntry[] {
  const abrahamAm = model.chrono.people.abraham?.birth?.year;
  if (abrahamAm === undefined) throw new Error("Abraham's birth year is missing.");

  const genesis = [...model.events].sort((a, b) => a.order - b.order);
  return fillUndated(genesis.map((event) => genesisDraft(event, abrahamAm)))
    .map((entry) => ({
      ...entry,
      people: entry.people.map((person) => ({
        id: person.id,
        name: (person.id && model.byId[person.id]?.name) || person.name,
      })),
    }))
    .sort((a, b) => eraIndex(a.era) - eraIndex(b.era) || a.seq - b.seq);
}

export function eraIndex(id: BibleEraId): number {
  return ERA_ORDER.get(id) ?? 0;
}
