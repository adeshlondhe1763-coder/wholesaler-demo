import T from "../../../components/T";

export default function ProductLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 py-6 sm:px-6"
    >
      <span className="sr-only">
        <T en="Loading product…" mr="औषधाची माहिती लोड होत आहे…" />
      </span>
      <div className="h-4 w-56 animate-pulse rounded bg-stone-200" />
      <div className="grid gap-6 rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10 lg:p-8">
        <div className="aspect-4/3 w-full animate-pulse rounded-2xl bg-stone-200" />
        <div className="space-y-4">
          <div className="h-4 w-32 animate-pulse rounded bg-stone-200" />
          <div className="h-9 w-3/4 animate-pulse rounded bg-stone-200" />
          <div className="h-7 w-28 animate-pulse rounded-full bg-stone-200" />
          <div className="h-24 w-full animate-pulse rounded-xl bg-stone-100" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-stone-200" />
        </div>
      </div>
    </main>
  );
}
