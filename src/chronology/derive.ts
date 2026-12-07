import type { Chronology, ChronologySource, PersonLife, YearMark } from "../types";

function fail(message: string): never {
  throw new Error(`Chronology: ${message}`);
}

function mark(
  year: number,
  certainty: YearMark["certainty"],
  refs: string[],
  how?: string,
  extra?: Partial<YearMark>,
): YearMark {
  return { year, certainty, refs, how, ...extra };
}

/**
 * Anno Mundi years from the ages Genesis states.
 * Creation is year 0. Every later year is a sum of those ages, not a remembered date.
 */
export function deriveChronology(source: ChronologySource): Chronology {
  if (source.creation.year !== 0) fail("Creation is year 0 on this timeline.");
  if (source.laban.yearsForDaughters + source.laban.yearsForFlocks !== source.laban.totalYears) {
    fail("Laban's fourteen years and six years should add up to the twenty he names.");
  }

  for (const life of source.lifespans) {
    if (
      life.ageAtBegetting !== undefined &&
      life.yearsAfter !== undefined &&
      life.ageAtBegetting + life.yearsAfter !== life.years
    ) {
      fail(`${life.personId}: age at a son's birth plus the years after does not equal the lifespan.`);
    }
    if (
      life.ageAtFlood !== undefined &&
      life.yearsAfterFlood !== undefined &&
      life.ageAtFlood + life.yearsAfterFlood !== life.years
    ) {
      fail(`${life.personId}: age at the flood plus the years after does not equal the lifespan.`);
    }
  }

  const noahLife = source.lifespans.find((life) => life.personId === source.flood.personId);
  if (!noahLife?.ageAtFlood || noahLife.ageAtFlood !== source.flood.age) {
    fail("Noah's age at the flood does not match the flood record.");
  }

  const births = new Map<string, YearMark>();
  const parentAges = new Map<string, PersonLife["parentAgeAtBirth"]>();

  births.set(
    source.creation.personId,
    mark(source.creation.year, "stated", [source.creation.ref], "The timeline counts Creation as year 0."),
  );

  const settle = () => {
    let moved = true;
    while (moved) {
      moved = false;
      for (const link of source.begettings) {
        if (births.has(link.childId)) continue;
        const parent = births.get(link.parentId);
        if (!parent) continue;
        births.set(
          link.childId,
          mark(
            parent.year + link.age,
            parent.certainty === "derived" ? "derived" : "stated",
            [link.ref],
            `${link.ref}: the father is ${link.age} when this child is born.`,
          ),
        );
        parentAges.set(link.childId, {
          age: link.age,
          certainty: "stated",
          refs: [link.ref],
          how: `${link.ref} gives the father's age as ${link.age}.`,
        });
        moved = true;
      }
    }
  };

  settle();

  const noahBirth = births.get(source.flood.personId);
  if (!noahBirth) fail("Noah's birth could not be reached from Adam.");

  const floodYear = noahBirth.year + source.flood.age;
  const arphaxadYear = floodYear + source.shemArphaxad.yearsAfterFlood;
  const shemYear = arphaxadYear - source.shemArphaxad.shemAge;
  const shemAgeAtFlood = source.shemArphaxad.shemAge - source.shemArphaxad.yearsAfterFlood;
  const noahAgeAtShemBirth = source.flood.age - shemAgeAtFlood;

  births.set(
    "arphaxad",
    mark(
      arphaxadYear,
      "stated",
      [source.shemArphaxad.ref],
      `${source.shemArphaxad.ref}: Arphaxad is born ${source.shemArphaxad.yearsAfterFlood} years after the flood.`,
    ),
  );
  births.set(
    "shem",
    mark(
      shemYear,
      "stated",
      [source.shemArphaxad.ref, source.flood.ref],
      `${source.shemArphaxad.ref}: Shem is ${source.shemArphaxad.shemAge} when Arphaxad is born, two years after the flood, so Shem is ${shemAgeAtFlood} in the flood year and is born ${shemAgeAtFlood} years before it. Genesis 5:32 says Noah was 500 when he fathered Shem, Ham, and Japheth, without a separate year for each son. Noah is ${noahAgeAtShemBirth} at Shem's birth.`,
    ),
  );
  parentAges.set("arphaxad", {
    age: source.shemArphaxad.shemAge,
    certainty: "stated",
    refs: [source.shemArphaxad.ref],
    how: `${source.shemArphaxad.ref}: Shem is ${source.shemArphaxad.shemAge} when Arphaxad is born.`,
  });
  parentAges.set("shem", {
    age: noahAgeAtShemBirth,
    certainty: "derived",
    refs: [source.shemArphaxad.ref, source.flood.ref, "Gen 5:32"],
    how: `Shem is ${shemAgeAtFlood} at the flood, and Noah is ${source.flood.age}, so Noah is ${noahAgeAtShemBirth} when Shem is born. Genesis 5:32 groups Shem with his brothers at Noah's 500th year and does not separate them.`,
  });

  settle();

  const isaacBirth = births.get("isaac");
  const jacobBirth = births.get("jacob");
  if (!isaacBirth) fail("Isaac's birth could not be reached.");
  if (!jacobBirth) fail("Jacob's birth could not be reached.");

  const sarahYear = isaacBirth.year - source.sarah.ageAtIsaacBirth;
  births.set(
    "sarah",
    mark(
      sarahYear,
      "derived",
      [source.sarah.ref, source.sarah.promiseRef, source.sarah.isaacBirthRef],
      `${source.sarah.ref} speaks of Sarah as ${source.sarah.ageAtIsaacBirth} and Abraham as a hundred when a son is promised. Abraham is ninety-nine in that chapter (${source.sarah.promiseRef}) and a hundred when Isaac is born (${source.sarah.isaacBirthRef}). This timeline counts Sarah as ${source.sarah.ageAtIsaacBirth} at Isaac's birth. If she was already ${source.sarah.ageAtIsaacBirth} when the promise was spoken, her birth is one year earlier.`,
    ),
  );

  const josephAgeAtArrival =
    source.joseph.ageBeforePharaoh + source.joseph.yearsOfPlenty + source.joseph.famineYearsElapsed;
  const jacobAgeAtJoseph = source.joseph.jacobAgeAtArrival - josephAgeAtArrival;
  const josephYear = jacobBirth.year + jacobAgeAtJoseph;
  births.set(
    "joseph",
    mark(
      josephYear,
      "derived",
      [
        source.joseph.ageBeforePharaohRef,
        source.joseph.yearsOfPlentyRef,
        source.joseph.famineYearsElapsedRef,
        source.joseph.jacobAgeAtArrivalRef,
      ],
      `Jacob is ${source.joseph.jacobAgeAtArrival} when the family reaches Egypt (${source.joseph.jacobAgeAtArrivalRef}). Joseph is ${source.joseph.ageBeforePharaoh} when he stands before Pharaoh (${source.joseph.ageBeforePharaohRef}), then ${source.joseph.yearsOfPlenty} years of plenty and ${source.joseph.famineYearsElapsed} years of famine bring him to ${josephAgeAtArrival}. Jacob was ${jacobAgeAtJoseph} when Joseph was born.`,
    ),
  );
  parentAges.set("joseph", {
    age: jacobAgeAtJoseph,
    certainty: "derived",
    refs: [
      source.joseph.jacobAgeAtArrivalRef,
      source.joseph.ageBeforePharaohRef,
      source.joseph.yearsOfPlentyRef,
      source.joseph.famineYearsElapsedRef,
    ],
    how: `Worked out as ${source.joseph.jacobAgeAtArrival} minus ${josephAgeAtArrival}. Genesis does not state Jacob's age at Joseph's birth in one verse.`,
  });

  for (const link of source.begettings) {
    if (!births.has(link.childId)) {
      fail(`No birth year for ${link.childId}. The father's year is missing.`);
    }
  }

  const people: Record<string, PersonLife> = {};
  for (const [id, birth] of births) {
    people[id] = { birth, parentAgeAtBirth: parentAges.get(id) };
  }

  for (const life of source.lifespans) {
    const person = people[life.personId];
    if (!person?.birth) fail(`Lifespan given for ${life.personId}, but no birth year.`);
    const certainty: YearMark["certainty"] = person.birth.certainty === "derived" ? "derived" : "stated";
    person.lifespanYears = life.years;
    person.lifespanRef = life.ref;
    person.end = life.end;
    person.death = mark(
      person.birth.year + life.years,
      certainty,
      [life.ref],
      life.end === "taken"
        ? `${life.ref}: all his days are ${life.years} years, and God takes him. Genesis does not say he died.`
        : `${life.ref}: ${life.years} years.`,
      { end: life.end },
    );
  }

  const anchors: Record<string, YearMark> = {};
  const addAnchor = (id: string, value: YearMark) => {
    if (anchors[id]) fail(`Duplicate anchor ${id}.`);
    anchors[id] = value;
  };

  for (const [id, life] of Object.entries(people)) {
    if (life.birth) addAnchor(`${id}-birth`, life.birth);
    if (life.death) addAnchor(`${id}-death`, life.death);
  }

  addAnchor(
    "flood",
    mark(
      floodYear,
      "stated",
      [source.flood.ref],
      `${source.flood.ref}: Noah is ${source.flood.age}. His birth year plus ${source.flood.age} is the flood.`,
    ),
  );

  const noahForArk = births.get(source.arkDry.personId);
  if (!noahForArk) fail("Noah is missing for the year the earth dries.");
  addAnchor(
    "noah-covenant",
    mark(
      noahForArk.year + source.arkDry.age,
      "derived",
      [source.arkDry.ref, "Gen 9:8-17"],
      `The earth is dry in Noah's ${source.arkDry.age}st year (${source.arkDry.ref}). The covenant in Genesis 9 is told after they leave the ark. Genesis does not give the speech its own date.`,
    ),
  );

  for (const fact of source.ageFacts) {
    const birth = births.get(fact.personId);
    if (!birth) fail(`Age fact ${fact.id} has no birth year for ${fact.personId}.`);
    addAnchor(
      fact.id,
      mark(
        birth.year + fact.age,
        birth.certainty === "derived" ? "derived" : "stated",
        [fact.ref],
        `${fact.ref} gives the age ${fact.age}.`,
      ),
    );
  }

  const josephBirth = births.get("joseph");
  if (!josephBirth) fail("Joseph's birth is missing.");
  const leaveYear = josephBirth.year - source.laban.yearsForDaughters;
  const returnYear = leaveYear + source.laban.totalYears;
  addAnchor(
    "jacob-leaves",
    mark(
      leaveYear,
      "derived",
      [source.laban.josephBornRef, source.laban.ref],
      `Joseph is born when Jacob asks to leave, after the years served for Leah and Rachel (${source.laban.josephBornRef}; ${source.laban.ref}). That is ${source.laban.yearsForDaughters} years before Joseph's birth, so Jacob leaves home at ${jacobAgeAtJoseph - source.laban.yearsForDaughters}. Genesis does not state that age in one verse.`,
    ),
  );
  addAnchor(
    "jacob-returns",
    mark(
      returnYear,
      "derived",
      [source.laban.ref],
      `${source.laban.ref}: twenty years in Laban's house, fourteen for the daughters and six for the flocks. The return is ${source.laban.totalYears} years after Jacob leaves home.`,
    ),
  );

  const covenant = anchors["covenant-17"];
  if (!covenant) fail("The year Abraham is 99 is missing.");
  addAnchor(
    "sodom",
    mark(
      covenant.year,
      "derived",
      ["Gen 18:10", "Gen 18:14", "Gen 17:21", "Gen 17:1"],
      "Genesis does not give a separate age for the destruction of Sodom. It is told in the visit that promises Sarah a son within a year (Genesis 18:10, 14), the year Abraham is ninety-nine (Genesis 17:1, 21). Placed in that year, not as its own dated verse.",
    ),
  );

  const egypt = anchors["family-egypt"];
  const jacobDeath = people.jacob?.death;
  if (!egypt || !jacobDeath) fail("Jacob's years in Egypt could not be checked.");
  if (jacobDeath.year - egypt.year !== source.jacobInEgypt.years) {
    fail(
      `Jacob's death minus the move to Egypt should be the ${source.jacobInEgypt.years} years of ${source.jacobInEgypt.ref}.`,
    );
  }
  if (egypt.year - josephBirth.year !== josephAgeAtArrival) {
    fail("Joseph's age when the family reaches Egypt does not match the sum of his years.");
  }

  return { people, anchors, bcView: source.bcView, notes: source.notes };
}

export function toBc(amYear: number, creationBc: number): number {
  return creationBc - amYear;
}
