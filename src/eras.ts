import type { EraId } from "./types";

export interface Era {
  id: EraId;
  label: string;
  chapters: string;
  description: string;
}

export const ERAS: Era[] = [
  {
    id: "primeval",
    label: "Primeval History",
    chapters: "Genesis 1–11",
    description: "Creation, the first families, the flood, and the nations.",
  },
  {
    id: "abraham",
    label: "Abraham",
    chapters: "Genesis 12–25",
    description: "The call, the promises, and the son Sarah waited for.",
  },
  {
    id: "isaac",
    label: "Isaac & Jacob",
    chapters: "Genesis 25–36",
    description: "The twins, the blessing, and the years that turn Jacob into Israel.",
  },
  {
    id: "joseph",
    label: "Joseph",
    chapters: "Genesis 37–50",
    description: "From the pit at Dothan to providing for the family in Egypt.",
  },
];

export function eraById(id: EraId): Era {
  const era = ERAS.find((item) => item.id === id);
  if (!era) throw new Error(`Unknown era: ${id}`);
  return era;
}
