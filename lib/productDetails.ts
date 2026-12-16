export type ParsedDetails = {
  overview: string | null;
  indications: string | null;
  keyBenefits: string[];
  dosage: string[];
  contraIndication: string | null;
  safetyInfo: string[];
  presentation: string | null;
  composition: string[];
  plain: string | null;
};

type ArrayFieldKey = "keyBenefits" | "dosage" | "safetyInfo" | "composition";
type ScalarFieldKey = "overview" | "indications" | "contraIndication" | "presentation";

const PREFIXES: Array<[RegExp, ArrayFieldKey | ScalarFieldKey]> = [
  [/^(?:overview|माहिती)\s*:\s*/i, "overview"],
  [/^(?:indications|उपयोग)\s*:\s*/i, "indications"],
  [/^(?:key\s+benefits?|benefits?|uses|मुख्य\s+फायदे|फायदे)\s*:\s*/i, "keyBenefits"],
  [
    /^(?:dosage(?:\s*\/\s*usage)?|directions?(?:\s+for\s+use)?|मात्रा(?:\s*\/\s*वापरण्याची\s+पद्धत)?|वापरण्याची\s+पद्धत|वापर)\s*:\s*/i,
    "dosage",
  ],
  [/^(?:contra-?indications?|सावधानता)\s*:\s*/i, "contraIndication"],
  [
    /^(?:safety\s+info(?:rmation)?|safety\s*&?\s*storage|storage\s+instructions?|सुरक्षा(?:\s+व\s+साठवणूक)?\s+माहिती)\s*:\s*/i,
    "safetyInfo",
  ],
  [/^(?:presentation|पॅकिंग)\s*:\s*/i, "presentation"],
  [/^(?:composition|key\s+ingredients?|ingredients?|घटक)\s*:\s*/i, "composition"],
];

/**
 * Parses structured brochure lines (Overview / Indications / Key Benefits /
 * Dosage / Safety Information / etc.) into cards, or falls back to plain
 * paragraph text when unlabeled.
 */
export function parseProductDetails(raw: string): ParsedDetails {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: ParsedDetails = {
    overview: null,
    indications: null,
    keyBenefits: [],
    dosage: [],
    contraIndication: null,
    safetyInfo: [],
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
        if (key === "dosage" || key === "keyBenefits" || key === "safetyInfo") {
          out[key].push(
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
