// The doctor must review all of this wording before launch. Never name diseases from the
// 1954 Act's schedule, and never write "cure" or "guaranteed".
// Photos: copy them into public/care/ and set image: "/care/skin.jpg" and gallery: ["/care/a.jpg", ...]

export type Accent = "emerald" | "amber" | "rose" | "sky" | "violet" | "indigo";

export const accents: Record<
  Accent,
  { card: string; soft: string; text: string }
> = {
  emerald: {
    card: "from-emerald-700 via-emerald-800 to-teal-900",
    soft: "bg-emerald-50",
    text: "text-emerald-700",
  },
  amber: {
    card: "from-amber-600 via-amber-700 to-orange-900",
    soft: "bg-amber-50",
    text: "text-amber-700",
  },
  rose: {
    card: "from-rose-600 via-rose-700 to-rose-900",
    soft: "bg-rose-50",
    text: "text-rose-700",
  },
  sky: {
    card: "from-sky-600 via-sky-700 to-blue-900",
    soft: "bg-sky-50",
    text: "text-sky-700",
  },
  violet: {
    card: "from-violet-600 via-violet-700 to-purple-900",
    soft: "bg-violet-50",
    text: "text-violet-700",
  },
  indigo: {
    card: "from-indigo-600 via-indigo-700 to-indigo-900",
    soft: "bg-indigo-50",
    text: "text-indigo-700",
  },
};

export type CareArea = {
  slug: string;
  title: string;
  short: string;
  intro: string;
  accent: Accent;
  discuss: string[];
  image?: string;
  gallery?: string[];
};

export const careSteps = [
  {
    title: "We listen",
    text: "Your first visit starts with time to talk. The doctor hears your story in your own words.",
  },
  {
    title: "We understand",
    text: "Questions about your routine, history and what you notice help build the full picture.",
  },
  {
    title: "We prescribe and follow up",
    text: "Medicines are chosen for you individually, and we check in on how you are doing.",
  },
];

export const careAreas: CareArea[] = [
  {
    slug: "skin-and-hair",
    title: "Skin & Hair",
    short:
      "Consultation and homeopathic medicines for everyday skin and hair concerns.",
    intro:
      "Skin and hair are affected by season, diet, stress, the products we use and family history. At the clinic, the doctor takes time to understand your whole picture before suggesting anything.",
    accent: "emerald",
    image: "/care/skin-and-hair.jpg",
    discuss: [
      "How long the concern has been there and how it has changed",
      "What seems to make it better or worse",
      "Your daily routine, diet and the products you use",
      "Any earlier treatment you have tried",
    ],
  },
  {
    slug: "digestive-health",
    title: "Digestive Health",
    short:
      "Support for common digestive complaints, chosen after consultation.",
    intro:
      "Digestion is closely tied to routine, food and stress. A consultation looks at the whole pattern, not just a single symptom.",
    accent: "amber",
    image: "/care/digestive-health.jpg",
    discuss: [
      "Your meals, their timing and what you usually eat",
      "What feels better or worse after eating",
      "Sleep, stress and daily routine",
      "Medicines you are currently taking",
    ],
  },
  {
    slug: "womens-health",
    title: "Women’s Health",
    short: "Individual consultation for women at every stage of life.",
    intro:
      "Every stage of life brings different needs. The consultation is private and unhurried, and you are welcome to bring a family member if that makes you more comfortable.",
    accent: "rose",
    image: "/care/women's-health.jpg",
    discuss: [
      "Your age, stage of life and daily routine",
      "The concerns you would like to talk about",
      "Your general health and any earlier treatment",
      "Questions you have about the medicines",
    ],
  },
  {
    slug: "childrens-health",
    title: "Children’s Health",
    short: "Gentle homeopathic care for children, with the doctor’s guidance.",
    intro:
      "Children need careful, gentle attention. Please bring your child to the clinic so the doctor can advise, and give medicines only as the doctor directs.",
    accent: "sky",
    image: "/care/children's-health.jpg",
    discuss: [
      "Your child’s age, eating, sleep and play",
      "Recent illnesses and what helped",
      "How your child is at school and at home",
      "Any medicines your child already takes",
    ],
  },
  {
    slug: "cough-cold-and-allergy",
    title: "Cough, Cold & Allergy",
    short: "Medicines for seasonal complaints and common respiratory troubles.",
    intro:
      "Seasonal changes affect people differently. The doctor looks at when it happens, what triggers it and how it has been for you in the past.",
    accent: "violet",
    image: "/care/cough-cold-and-allergy-health.jpg",
    discuss: [
      "The season and situations when it starts",
      "How long it lasts and how it feels",
      "Family history of similar complaints",
      "Other medicines you are taking",
    ],
  },
  {
    slug: "joint-and-muscle-comfort",
    title: "Joint & Muscle Comfort",
    short: "Homeopathic options for everyday aches, strains and stiffness.",
    intro:
      "Aches and stiffness often connect to how we work, move and rest. The consultation looks at your daily activity along with what you feel.",
    accent: "indigo",
    image: "/care/joint-and-muscle-health.jpg",
    discuss: [
      "Where and when you feel it",
      "Your work, posture and daily activity",
      "What eases it and what makes it worse",
      "Earlier injuries or treatment",
    ],
  },
];
