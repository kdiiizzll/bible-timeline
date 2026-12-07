import { describe, expect, it } from "vitest";
import chronology from "../../data/genesis/chronology.json";
import { dateBadge } from "../format";
import { buildModel } from "../model";
import type { ChronologySource } from "../types";
import { deriveChronology } from "./derive";

const source = chronology as ChronologySource;

function independentBirths(data: ChronologySource) {
  const births: Record<string, number> = { adam: 0 };
  const walk = (ids: string[]) => {
    for (const id of ids) {
      const link = data.begettings.find((item) => item.childId === id);
      if (!link) throw new Error(`missing begetting for ${id}`);
      const parent = births[link.parentId];
      if (parent === undefined) throw new Error(`missing parent birth for ${id}`);
      births[id] = parent + link.age;
    }
  };
  walk(["seth", "enosh", "kenan", "mahalalel", "jared", "enoch", "methuselah", "lamech", "noah"]);
  const flood = births.noah + data.flood.age;
  births.arphaxad = flood + data.shemArphaxad.yearsAfterFlood;
  births.shem = births.arphaxad - data.shemArphaxad.shemAge;
  walk(["shelah", "eber", "peleg", "reu", "serug", "nahor-elder", "terah", "abraham", "ishmael", "isaac", "esau", "jacob"]);
  births.sarah = births.isaac - data.sarah.ageAtIsaacBirth;
  const josephAtEgypt =
    data.joseph.ageBeforePharaoh + data.joseph.yearsOfPlenty + data.joseph.famineYearsElapsed;
  births.joseph = births.jacob + (data.joseph.jacobAgeAtArrival - josephAtEgypt);
  return { births, flood, josephAtEgypt };
}

describe("Genesis ages", () => {
  const derived = deriveChronology(source);
  const check = independentBirths(source);

  it("adds Genesis 5 to the flood in AM 1656", () => {
    const gen5 = [130, 105, 90, 70, 65, 162, 65, 187, 182];
    const noah = gen5.reduce((sum, age) => sum + age, 0);
    expect(noah).toBe(1056);
    expect(noah + source.flood.age).toBe(1656);
    expect(check.flood).toBe(1656);
    expect(derived.anchors.flood.year).toBe(1656);
    expect(derived.people.noah.birth?.year).toBe(1056);
  });

  it("adds Genesis 11 to Abram in AM 1948", () => {
    expect(check.births.abraham).toBe(1948);
    expect(derived.people.abraham.birth?.year).toBe(1948);
    expect(derived.anchors["abraham-birth"].year).toBe(1948);
  });

  it("matches the independent sum for every dated birth", () => {
    for (const [id, year] of Object.entries(check.births)) {
      expect(derived.people[id].birth?.year, id).toBe(year);
    }
  });

  it("does not treat Noah's age of 500 as Shem's birth year", () => {
    expect(source.begettings.some((link) => link.childId === "shem" || link.childId === "arphaxad")).toBe(false);
    expect(derived.people.shem.birth?.year).toBe(check.flood + 2 - 100);
    expect((derived.people.shem.birth?.year ?? 0) - (derived.people.noah.birth?.year ?? 0)).toBe(502);
    expect(derived.people.shem.parentAgeAtBirth?.age).toBe(502);
  });

  it("ends Methuselah's life in the flood year and lets Shem outlive Abraham", () => {
    expect(derived.people.methuselah.death?.year).toBe(derived.anchors.flood.year);
    expect(derived.people.shem.death?.year).toBeGreaterThan(derived.people.abraham.death?.year ?? 0);
    expect((derived.people.shem.death?.year ?? 0) - (derived.people.abraham.death?.year ?? 0)).toBe(35);
    expect((derived.anchors.flood.year ?? 0) - (derived.people.lamech.death?.year ?? 0)).toBe(5);
  });

  it("checks the lifespans against the verses that state them", () => {
    for (const life of source.lifespans) {
      const person = derived.people[life.personId];
      expect(person.lifespanYears, life.personId).toBe(life.years);
      expect(person.death?.year, life.personId).toBe((person.birth?.year ?? 0) + life.years);
      if (life.ageAtBegetting !== undefined && life.yearsAfter !== undefined) {
        expect(life.ageAtBegetting + life.yearsAfter, life.personId).toBe(life.years);
      }
    }
    const noah = source.lifespans.find((life) => life.personId === "noah");
    expect(noah?.ageAtFlood).toBe(600);
    expect((noah?.ageAtFlood ?? 0) + (noah?.yearsAfterFlood ?? 0)).toBe(950);
  });

  it("derives Joseph's birth, the move to Egypt, and the years with Laban", () => {
    expect(check.josephAtEgypt).toBe(39);
    expect(derived.people.jacob.parentAgeAtBirth?.age).toBe(60);
    expect(derived.people.joseph.parentAgeAtBirth?.age).toBe(91);
    expect(derived.anchors["family-egypt"].year - (derived.people.joseph.birth?.year ?? 0)).toBe(39);
    expect(derived.anchors["family-egypt"].year).toBe((derived.people.jacob.birth?.year ?? 0) + 130);
    expect((derived.people.jacob.death?.year ?? 0) - derived.anchors["family-egypt"].year).toBe(17);
    expect(derived.anchors["jacob-leaves"].year).toBe((derived.people.joseph.birth?.year ?? 0) - 14);
    expect(derived.anchors["jacob-returns"].year - derived.anchors["jacob-leaves"].year).toBe(20);
    expect(derived.people.joseph.death?.year).toBe((derived.people.joseph.birth?.year ?? 0) + 110);
  });

  it("keeps Sarah's year marked as a reading, not a single stated age", () => {
    expect(derived.people.sarah.birth?.certainty).toBe("derived");
    expect(derived.people.sarah.birth?.year).toBe((derived.people.isaac.birth?.year ?? 0) - 90);
    expect(derived.people.sarah.death?.year).toBe((derived.people.sarah.birth?.year ?? 0) + 127);
  });

  it("converts Anno Mundi to one labeled BC reading", () => {
    expect(source.bcView.creationBc - derived.anchors.flood.year).toBe(2348);
    expect(source.bcView.creationBc - (derived.people.abraham.birth?.year ?? 0)).toBe(2056);
  });
});

describe("Genesis data", () => {
  const model = buildModel();
  const requiredEvents = [
    "creation",
    "fall",
    "cain-abel",
    "enoch",
    "flood",
    "noah-covenant",
    "babel",
    "call-abram",
    "covenant-gen15",
    "hagar-ishmael",
    "sodom",
    "isaac-birth",
    "binding",
    "sarah-death",
    "rebekah",
    "birthright",
    "blessing",
    "jacobs-ladder",
    "laban",
    "wrestling",
    "dinah",
    "joseph-sold",
    "judah-tamar",
    "joseph-prison",
    "joseph-rises",
    "brothers-egypt",
    "family-egypt",
    "jacob-blessing-death",
    "joseph-death",
  ];

  it("includes the stories the timeline has to tell", () => {
    for (const id of requiredEvents) expect(model.eventsById[id], id).toBeTruthy();
  });

  it("keeps a single line from Adam to Joseph", () => {
    const expected = [
      "adam",
      "seth",
      "enosh",
      "kenan",
      "mahalalel",
      "jared",
      "enoch",
      "methuselah",
      "lamech",
      "noah",
      "shem",
      "arphaxad",
      "shelah",
      "eber",
      "peleg",
      "reu",
      "serug",
      "nahor-elder",
      "terah",
      "abraham",
      "isaac",
      "jacob",
      "joseph",
    ];
    let current = model.byId.adam;
    const chain = [current.id];
    while (true) {
      const next = (model.childrenByFather[current.id] ?? []).filter((child) => child.branch === "spine");
      expect(next.length).toBeLessThanOrEqual(1);
      if (next.length === 0) break;
      current = next[0];
      chain.push(current.id);
    }
    expect(chain).toEqual(expected);
  });

  it("puts Jacob's children in birth order, with their mothers", () => {
    const ids = (model.childrenByFather.jacob ?? []).map((child) => child.id);
    expect(ids).toEqual([
      "reuben",
      "simeon",
      "levi",
      "judah",
      "dan",
      "naphtali",
      "gad",
      "asher",
      "issachar",
      "zebulun",
      "dinah",
      "joseph",
      "benjamin",
    ]);
    expect(model.byId.joseph.motherId).toBe("rachel");
    expect(model.byId.dan.motherId).toBe("bilhah");
    expect(model.byId.gad.motherId).toBe("zilpah");
    expect(model.byId.dinah.motherId).toBe("leah");
    expect(model.byId.ephraim.fatherId).toBe("joseph");
    expect(model.byId.manasseh.fatherId).toBe("joseph");
  });

  it("does not invent a year for undated stories", () => {
    for (const id of ["fall", "babel", "binding", "birthright", "blessing", "dinah"]) {
      const event = model.eventsById[id];
      expect(event.date.kind === "unspecified" || event.date.kind === "bounded", id).toBe(true);
      const badge = dateBadge(event.date);
      expect(badge.primary.startsWith("AM "), id).toBe(false);
    }
    expect(dateBadge(model.eventsById.flood.date).primary).toBe("AM 1,656");
    expect(dateBadge(model.eventsById["cain-abel"].date).primary).toBe("Before AM 130");
  });

  it("connects Cain's line, the nations, and Abraham's family", () => {
    expect(model.byId.cain.fatherId).toBe("adam");
    expect(model.byId["tubal-cain"].fatherId).toBe("lamech-cain");
    expect(model.byId.nimrod.fatherId).toBe("cush");
    expect(model.byId.joktan.fatherId).toBe("eber");
    expect(model.byId.ishmael.motherId).toBe("hagar");
    expect(model.byId.lot.fatherId).toBe("haran");
    expect(model.byId.esau.fatherId).toBe("isaac");
    expect(model.lineage("ephraim")[0].id).toBe("adam");
    expect(model.lineage("moab").map((person) => person.id)).toContain("lot");
  });
});
