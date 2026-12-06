import type { ReactNode } from "react";

// Shows the English or the Marathi text, depending on the page language.
// Both are in the page and CSS hides the one that is not selected.
export default function T({ en, mr }: { en: ReactNode; mr?: ReactNode }) {
  if (mr === undefined || mr === null || mr === "") return <>{en}</>;
  return (
    <>
      <span className="t-en">{en}</span>
      <span className="t-mr" lang="mr">
        {mr}
      </span>
    </>
  );
}
