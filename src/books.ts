import chronology from "../data/genesis/chronology.json";
import events from "../data/genesis/events.json";
import people from "../data/genesis/people.json";
import type { BookInput, ChronologySource, RawEvent, RawPerson } from "./types";

/**
 * Register books here. Genesis is the only book in v1.
 * A later book should reuse these person ids instead of copying people.
 */
export const books: BookInput[] = [
  {
    id: "genesis",
    name: "Genesis",
    people: people as RawPerson[],
    events: events as RawEvent[],
    chronology: chronology as ChronologySource,
  },
];
