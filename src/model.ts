import { deriveChronology } from "./chronology/derive";
import type {
  BookInput,
  Chronology,
  Person,
  RawEvent,
  RawWhen,
  ResolvedDate,
  ResolvedEvent,
} from "./types";
import { books } from "./books";

export interface Model {
  books: { id: string; name: string }[];
  people: Person[];
  byId: Record<string, Person>;
  childrenByFather: Record<string, Person[]>;
  events: ResolvedEvent[];
  eventsById: Record<string, ResolvedEvent>;
  eventsForPerson: Record<string, ResolvedEvent[]>;
  chrono: Chronology;
  lineage: (id: string) => Person[];
}

function resolveDate(when: RawWhen, chrono: Chronology, eventId: string): ResolvedDate {
  if (when.type === "anchor") {
    const anchor = chrono.anchors[when.id];
    if (!anchor) throw new Error(`Event ${eventId} is missing the year anchor "${when.id}".`);
    return {
      kind: "point",
      year: anchor.year,
      certainty: anchor.certainty,
      refs: anchor.refs,
      how: anchor.how,
    };
  }
  if (when.type === "range") {
    const start = chrono.anchors[when.start];
    const end = chrono.anchors[when.end];
    if (!start || !end) {
      throw new Error(`Event ${eventId} is missing a range anchor.`);
    }
    return {
      kind: "range",
      year: start.year,
      endYear: end.year,
      certainty: start.certainty === "derived" || end.certainty === "derived" ? "derived" : "stated",
      refs: [...start.refs, ...end.refs],
      how: [start.how, end.how].filter(Boolean).join(" "),
      note: when.note,
    };
  }
  if (when.type === "bounded") {
    const birth = chrono.people[when.personId]?.birth;
    if (!birth) throw new Error(`Event ${eventId} is bounded by ${when.personId}, who has no birth year.`);
    return {
      kind: "bounded",
      bound: when.bound,
      year: birth.year,
      certainty: birth.certainty,
      refs: birth.refs,
      note: when.note,
      how: birth.how,
    };
  }
  return {
    kind: "unspecified",
    note: when.note,
    refs: [],
    contextAnchor: when.contextAnchor,
    contextLabel: when.contextLabel,
  };
}

function resolveEvent(event: RawEvent, bookId: string, chrono: Chronology): ResolvedEvent {
  return {
    id: event.id,
    title: event.title,
    era: event.era,
    order: event.order,
    refs: event.refs,
    summary: event.summary,
    personIds: event.personIds,
    bookId,
    date: resolveDate(event.when, chrono, event.id),
  };
}

export function buildModel(bookList: BookInput[] = books): Model {
  const chronoBook = bookList.find((book) => book.chronology);
  if (!chronoBook?.chronology) {
    throw new Error("At least one book must include a chronology file.");
  }
  const chrono = deriveChronology(chronoBook.chronology);

  const seen = new Set<string>();
  const people: Person[] = [];
  for (const book of bookList) {
    for (const raw of book.people) {
      if (seen.has(raw.id)) throw new Error(`Duplicate person id "${raw.id}". Ids must be unique across books.`);
      seen.add(raw.id);
      people.push({
        ...raw,
        kind: raw.kind ?? "person",
        branch: raw.branch ?? "side",
        spouseIds: raw.spouseIds ?? [],
        bookId: book.id,
      });
    }
  }
  const byId: Record<string, Person> = {};
  for (const person of people) byId[person.id] = person;

  for (const person of people) {
    if (person.fatherId && !byId[person.fatherId]) {
      throw new Error(`${person.id} names a missing father "${person.fatherId}".`);
    }
    if (person.motherId && !byId[person.motherId]) {
      throw new Error(`${person.id} names a missing mother "${person.motherId}".`);
    }
    if (person.fatherId && byId[person.fatherId].sex && byId[person.fatherId].sex !== "m") {
      throw new Error(`${person.id} lists ${person.fatherId} as father, but that person is not marked male.`);
    }
    if (person.motherId && byId[person.motherId].sex !== "f") {
      throw new Error(`${person.id} lists ${person.motherId} as mother, but that person is not marked female.`);
    }
    for (const spouseId of person.spouseIds) {
      const spouse = byId[spouseId];
      if (!spouse) throw new Error(`${person.id} names a missing spouse "${spouseId}".`);
      if (!spouse.spouseIds.includes(person.id)) {
        throw new Error(`Spouse link is one-way: ${person.id} lists ${spouseId}, but not the reverse.`);
      }
    }
  }

  const order = new Map(people.map((person, index) => [person.id, index]));
  const childrenByFather: Record<string, Person[]> = {};
  for (const person of people) {
    if (!person.fatherId) continue;
    (childrenByFather[person.fatherId] ??= []).push(person);
  }
  for (const list of Object.values(childrenByFather)) {
    list.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }
  for (const person of people) {
    const spineKids = (childrenByFather[person.id] ?? []).filter((child) => child.branch === "spine");
    if (spineKids.length > 1) {
      throw new Error(`${person.id} has more than one child on the main line.`);
    }
  }

  const events: ResolvedEvent[] = [];
  const eventIds = new Set<string>();
  for (const book of bookList) {
    for (const raw of book.events) {
      if (eventIds.has(raw.id)) throw new Error(`Duplicate event id "${raw.id}".`);
      eventIds.add(raw.id);
      for (const personId of raw.personIds) {
        if (!byId[personId]) throw new Error(`Event ${raw.id} names a missing person "${personId}".`);
      }
      events.push(resolveEvent(raw, book.id, chrono));
    }
  }
  events.sort((a, b) => a.order - b.order);
  const eventsById: Record<string, ResolvedEvent> = {};
  const eventsForPerson: Record<string, ResolvedEvent[]> = {};
  for (const event of events) {
    eventsById[event.id] = event;
    for (const personId of event.personIds) {
      (eventsForPerson[personId] ??= []).push(event);
    }
  }

  const lineage = (id: string): Person[] => {
    const path: Person[] = [];
    const walked = new Set<string>();
    let current: Person | undefined = byId[id];
    while (current && !walked.has(current.id)) {
      walked.add(current.id);
      path.push(current);
      current = current.fatherId ? byId[current.fatherId] : undefined;
    }
    return path.reverse();
  };

  return {
    books: bookList.map((book) => ({ id: book.id, name: book.name })),
    people,
    byId,
    childrenByFather,
    events,
    eventsById,
    eventsForPerson,
    chrono,
    lineage,
  };
}

let cached: Model | null = null;

export function getModel(): Model {
  cached ??= buildModel();
  return cached;
}
