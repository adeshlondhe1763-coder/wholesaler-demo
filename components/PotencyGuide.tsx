import T from "./T";

const potencyItems = [
  {
    code: "Q",
    nameEn: "Mother Tincture",
    nameMr: "मदर टिंक्चर (Q)",
    descEn:
      "Concentrated liquid extract prepared directly from the source substance, often used as the starting base for dilutions.",
    descMr:
      "मूळ घटकांपासून थेट तयार केलेला द्रव अर्क; अनेक डायल्युशन तयार करण्यासाठी हा मूळ आधार असतो.",
  },
  {
    code: "X",
    nameEn: "Decimal scale (e.g. 6X, 12X)",
    nameMr: "डेसिमल स्केल (उदा. 6X, 12X)",
    descEn:
      "Prepared using serial 1:10 dilution steps. Commonly seen in biochemic tissue-salt tablets and low potencies.",
    descMr:
      "क्रमाने 1:10 प्रमाणात पातळ करून तयार केलेली पोटेन्सी. साधारणपणे बायोकेमिक गोळ्या आणि सौम्य पोटेन्सीमध्ये वापरली जाते.",
  },
  {
    code: "30C",
    nameEn: "Centesimal 30C",
    nameMr: "सेंटेसिमल 30C",
    descEn:
      "Prepared through 30 serial 1:100 dilution and potentization steps on the centesimal (C) scale.",
    descMr:
      "सेंटेसिमल (C) पद्धतीने 1:100 प्रमाणात 30 टप्प्यांत तयार केलेली पोटेन्सी.",
  },
  {
    code: "200C",
    nameEn: "Centesimal 200C",
    nameMr: "सेंटेसिमल 200C",
    descEn:
      "Prepared through 200 serial 1:100 dilution and potentization steps on the centesimal (C) scale.",
    descMr:
      "सेंटेसिमल (C) पद्धतीने 1:100 प्रमाणात 200 टप्प्यांत तयार केलेली पोटेन्सी.",
  },
  {
    code: "M",
    nameEn: "M scale (e.g. 1M, 10M)",
    nameMr: "M स्केल (उदा. 1M, 10M)",
    descEn:
      "Stands for 1,000 on the centesimal scale (1M equals 1000C, 10M equals 10,000C).",
    descMr:
      "सेंटेसिमल पद्धतीवर 1,000 पट दर्शवते (1M म्हणजे 1000C, 10M म्हणजे 10,000C).",
  },
];

export default function PotencyGuide() {
  return (
    <section
      aria-labelledby="potency-guide-title"
      className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-700">
            <T en="Preparation guide" mr="तयारीची माहिती" />
          </p>
          <h2
            id="potency-guide-title"
            className="mt-1 font-display text-xl font-semibold text-stone-900 sm:text-2xl"
          >
            <T en="What does potency mean?" mr="पोटेन्सी म्हणजे काय?" />
          </h2>
        </div>
        <p className="text-xs text-stone-500">
          <T
            en="Labels show the dilution scale and step count used during preparation."
            mr="लेबलवरील पोटेन्सी औषध तयार करताना वापरलेले प्रमाण व टप्पे दर्शवते."
          />
        </p>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {potencyItems.map((item) => (
          <div
            key={item.code}
            className="rounded-xl border border-stone-200 bg-stone-50/70 p-4"
          >
            <dt className="flex items-center gap-2">
              <span className="inline-flex min-w-10 items-center justify-center rounded-md bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-800">
                {item.code}
              </span>
              <span className="text-xs font-semibold text-stone-900">
                <T en={item.nameEn} mr={item.nameMr} />
              </span>
            </dt>
            <dd className="mt-2 text-xs leading-relaxed text-stone-600">
              <T en={item.descEn} mr={item.descMr} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
