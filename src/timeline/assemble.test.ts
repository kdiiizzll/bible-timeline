import { describe, expect, it } from "vitest";
import { getModel } from "../model";
import { ABRAHAM_BIRTH_BC, BIBLE_ERAS, amToSortYear, assembleTimeline, eraIndex } from "./assemble";

describe("Genesis timeline", () => {
  const model = getModel();
  const abrahamAm = model.chrono.people.abraham.birth?.year ?? 0;

  it("places Abraham's birth at 2166 BC and the flood by extending Genesis", () => {
    expect(abrahamAm).toBe(1948);
    expect(ABRAHAM_BIRTH_BC).toBe(2166);
    expect(amToSortYear(1948, abrahamAm)).toBe(-2166);
    expect(amToSortYear(1656, abrahamAm)).toBe(-2458);
    expect(amToSortYear(0, abrahamAm)).toBe(-4114);
    expect(amToSortYear(2023, abrahamAm)).toBe(-2091);
  });

  it("is Genesis only, in the four sections, story order within each", () => {
    const timeline = assembleTimeline(model);
    expect(timeline).toHaveLength(model.events.length);
    for (const event of model.events) {
      expect(timeline.some((entry) => entry.id === event.id), event.id).toBe(true);
    }
    expect(timeline.find((entry) => entry.id === "isaac-death")?.era).toBe("isaac");
    expect(BIBLE_ERAS.map((era) => era.id)).toEqual(["primeval", "abraham", "isaac", "joseph"]);
    for (const era of BIBLE_ERAS) {
      expect(timeline.some((entry) => entry.era === era.id)).toBe(true);
    }
    for (let index = 1; index < timeline.length; index += 1) {
      const previous = eraIndex(timeline[index - 1].era);
      const current = eraIndex(timeline[index].era);
      expect(current).toBeGreaterThanOrEqual(previous);
    }
    const flood = timeline.find((entry) => entry.id === "flood");
    expect(flood?.dateLabel).toContain("2,458 BC");
    expect(flood?.amLabel).toBe("AM 1,656");
  });
});
