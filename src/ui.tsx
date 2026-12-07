import { createContext, useContext, type ReactNode } from "react";
import type { Model } from "./model";
import type { EraId, Person, ResolvedEvent } from "./types";

export type Focus = { kind: "person"; id: string } | { kind: "event"; id: string };
export type Tab = "timeline" | "family" | "lifespans";

export interface UiState {
  model: Model;
  focus: Focus | null;
  select: (focus: Focus | null) => void;
  era: EraId | "all";
  setEra: (era: EraId | "all") => void;
  query: string;
  setQuery: (query: string) => void;
  normalizedQuery: string;
  tracedId: string | null;
  trace: (id: string) => void;
  clearTrace: () => void;
  pathIds: Set<string>;
  involvedIds: Set<string>;
  isOpen: (id: string) => boolean;
  toggle: (id: string) => void;
  tab: Tab;
  setTab: (tab: Tab) => void;
  desktop: boolean;
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
  aboutOpen: boolean;
  setAboutOpen: (open: boolean) => void;
  personMatches: (person: Person) => boolean;
  visibleEvents: ResolvedEvent[];
}

const UiContext = createContext<UiState | null>(null);

export function UiProvider({ value, children }: { value: UiState; children: ReactNode }) {
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi(): UiState {
  const value = useContext(UiContext);
  if (!value) throw new Error("useUi must be used inside the app");
  return value;
}
