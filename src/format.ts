import type { ResolvedDate, YearMark } from "./types";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function formatAm(year: number): string {
  return `AM ${year.toLocaleString("en-US")}`;
}

export function formatYearSpan(start: number, end: number): string {
  return `${formatAm(start)}–${end.toLocaleString("en-US")}`;
}

export function formatBc(amYear: number, creationBc: number): string {
  return `c. ${(creationBc - amYear).toLocaleString("en-US")} BC`;
}

export interface DateBadge {
  primary: string;
  tone: "stated" | "derived" | "unspecified" | "bounded" | "range";
  tag: string;
}

export function dateBadge(date: ResolvedDate): DateBadge {
  if (date.kind === "unspecified" || date.year === undefined && date.kind !== "bounded") {
    return {
      primary: "Year not stated",
      tone: "unspecified",
      tag: "Genesis does not give a year",
    };
  }
  if (date.kind === "bounded" && date.year !== undefined) {
    const word = date.bound === "before" ? "Before" : "After";
    return {
      primary: `${word} ${formatAm(date.year)}`,
      tone: "bounded",
      tag: "Only a limit is given",
    };
  }
  if (date.kind === "range" && date.year !== undefined && date.endYear !== undefined) {
    return {
      primary: formatYearSpan(date.year, date.endYear),
      tone: "range",
      tag: date.certainty === "stated" ? "From the text" : "Combined passages",
    };
  }
  if (date.year === undefined) {
    return {
      primary: "Year not stated",
      tone: "unspecified",
      tag: "Genesis does not give a year",
    };
  }
  return {
    primary: formatAm(date.year),
    tone: date.certainty === "derived" ? "derived" : "stated",
    tag: date.certainty === "derived" ? "Combined passages" : "From the text",
  };
}

export function contextLine(
  date: ResolvedDate,
  anchors: Record<string, YearMark>,
): string | null {
  if (!date.contextAnchor || !date.contextLabel) return null;
  const anchor = anchors[date.contextAnchor];
  if (!anchor) return null;
  return `${date.contextLabel} ${formatAm(anchor.year)}.`;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
