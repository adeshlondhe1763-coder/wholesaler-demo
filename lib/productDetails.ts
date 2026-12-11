export type ParsedDetails = {
  overview: string | null;
  indications: string | null;
  dosage: string[];
  contraIndication: string | null;
  presentation: string | null;
  composition: string[];
  plain: string | null;
};

const PREFIXES: Array<[RegExp, keyof Omit<ParsedDetails, "dosage" | "composition" | "plain"> | "dosage" | "composition"]> = [
  [/^(?:overview|माहिती)\s*:\s*/i, "overview"],
  [/^(?:indications|उपयोग)\s*:\s*/i, "indications"],
  [/^(?:dosage|directions?|मात्रा|वापर)\s*:\s*/i, "dosage"],
  [/^(?:contra-?indications?|सावधानता)\s*:\s*/i, "contraIndication"],
  [/^(?:presentation|पॅकिंग)\s*:\s*/i, "presentation"],
  [/^(?:composition|घटक)\s*:\s*/i, "composition"],
];

/**
 * Parses structured brochure lines (Overview / Indications / Dosage / etc.)
 * into cards, or falls back to plain paragraph text when unlabeled.
 */
export function parseProductDetails(raw: string): ParsedDetails {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: ParsedDetails = {
    overview: null,
    indications: null,
    dosage: [],
    contraIndication: null,
    presentation: null,
    composition: [],
    plain: null,
  };

  let matchedAny = false;
  for (const line of lines) {
    let matched = false;
    for (const [re, key] of PREFIXES) {
      if (re.test(line)) {
        matched = true;
        matchedAny = true;
        const val = line.replace(re, "").trim();
        if (!val) break;
        if (key === "dosage") {
          out.dosage.push(
            ...val
              .split(/\s*\|\s*/)
              .map((s) => s.trim())
              .filter(Boolean),
          );
        } else if (key === "composition") {
          out.composition.push(
            ...val
              .split(/\s*,\s*/)
              .map((s) => s.trim())
              .filter(Boolean),
          );
        } else {
          out[key] = out[key] ? `${out[key]} ${val}` : val;
        }
        break;
      }
    }
    if (!matched && matchedAny) {
      out.overview = out.overview ? `${out.overview} ${line}` : line;
    }
  }

  if (!matchedAny) {
    out.plain = raw.trim();
  }
  return out;
}
