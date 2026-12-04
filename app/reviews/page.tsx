import PageHero from "../../components/PageHero";
import ReviewsView from "../../components/ReviewsView";

export const metadata = { title: "Customer reviews" };

export default function ReviewsPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-6">
      <PageHero
        tone="gold"
        eyebrow="Kind words"
        title="What our customers say"
        subtitle="Feedback from the doctors, retailers and families we serve."
        art={
          <div
            aria-hidden="true"
            className="select-none text-right font-display text-[7rem] leading-[0.7] text-white/20"
          >
            “
          </div>
        }
      />
      <ReviewsView />
    </main>
  );
}
