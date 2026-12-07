export type EraId = "primeval" | "abraham" | "isaac" | "joseph";

export type Certainty = "stated" | "derived";

export interface Begetting {
  parentId: string;
  childId: string;
  age: number;
  ref: string;
}

export interface LifespanRecord {
  personId: string;
  years: number;
  ref: string;
  end: "died" | "taken";
  ageAtBegetting?: number;
  yearsAfter?: number;
  ageAtFlood?: number;
  yearsAfterFlood?: number;
}

export interface AgeFact {
  id: string;
  personId: string;
  age: number;
  ref: string;
}

export interface ChronologySource {
  creation: { personId: string; year: number; ref: string };
  begettings: Begetting[];
  lifespans: LifespanRecord[];
  flood: { personId: string; age: number; ref: string };
  arkDry: { personId: string; age: number; ref: string };
  shemArphaxad: { shemAge: number; yearsAfterFlood: number; ref: string };
  sarah: {
    ageAtIsaacBirth: number;
    ref: string;
    promiseRef: string;
    isaacBirthRef: string;
  };
  joseph: {
    ageBeforePharaoh: number;
    ageBeforePharaohRef: string;
    yearsOfPlenty: number;
    yearsOfPlentyRef: string;
    famineYearsElapsed: number;
    famineYearsElapsedRef: string;
    jacobAgeAtArrival: number;
    jacobAgeAtArrivalRef: string;
  };
  laban: {
    yearsForDaughters: number;
    yearsForFlocks: number;
    totalYears: number;
    ref: string;
    josephBornRef: string;
  };
  jacobInEgypt: { years: number; ref: string };
  ageFacts: AgeFact[];
  bcView: { name: string; creationBc: number; label: string; caution: string };
  notes: { title: string; text: string }[];
}

export interface YearMark {
  year: number;
  endYear?: number;
  certainty: Certainty;
  refs: string[];
  how?: string;
  end?: "died" | "taken";
}

export interface PersonLife {
  birth?: YearMark;
  death?: YearMark;
  lifespanYears?: number;
  lifespanRef?: string;
  end?: "died" | "taken";
  parentAgeAtBirth?: {
    age: number;
    certainty: Certainty;
    refs: string[];
    how?: string;
  };
}

export interface Chronology {
  people: Record<string, PersonLife>;
  anchors: Record<string, YearMark>;
  bcView: ChronologySource["bcView"];
  notes: ChronologySource["notes"];
}

export interface Meaning {
  text: string;
  basis: "genesis" | "hebrew";
}

export interface RawPerson {
  id: string;
  name: string;
  alsoCalled?: string[];
  aliases?: string[];
  hebrew?: string;
  sex?: "m" | "f";
  kind: "person" | "clan";
  branch: "spine" | "cain" | "nations" | "side";
  fatherId?: string;
  motherId?: string;
  spouseIds?: string[];
  summary: string;
  keyVerses: string[];
  meaning?: Meaning;
  disambiguator?: string;
  note?: string;
  badge?: string;
  strip?: boolean;
}

export interface Person extends RawPerson {
  spouseIds: string[];
  bookId: string;
}

export type RawWhen =
  | { type: "anchor"; id: string }
  | { type: "range"; start: string; end: string; note?: string }
  | {
      type: "unspecified";
      note: string;
      contextAnchor?: string;
      contextLabel?: string;
    }
  | { type: "bounded"; bound: "before" | "after"; personId: string; note: string };

export interface RawEvent {
  id: string;
  title: string;
  era: EraId;
  order: number;
  refs: string[];
  summary: string;
  personIds: string[];
  when: RawWhen;
}

export interface ResolvedDate {
  kind: "point" | "range" | "bounded" | "unspecified";
  year?: number;
  endYear?: number;
  bound?: "before" | "after";
  certainty?: Certainty;
  refs: string[];
  how?: string;
  note?: string;
  contextAnchor?: string;
  contextLabel?: string;
}

export interface ResolvedEvent {
  id: string;
  title: string;
  era: EraId;
  order: number;
  refs: string[];
  summary: string;
  personIds: string[];
  bookId: string;
  date: ResolvedDate;
}

export interface BookInput {
  id: string;
  name: string;
  people: RawPerson[];
  events: RawEvent[];
  chronology?: ChronologySource;
}
