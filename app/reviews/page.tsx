import PageHero from "../../components/PageHero";
import ReviewsView from "../../components/ReviewsView";
import T from "../../components/T";

export const metadata = { title: "Customer reviews" };

export default function ReviewsPage() {
  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-8 px-4 py-6 sm:px-6">
      <PageHero
        tone="gold"
        eyebrow={<T en="Kind words" mr="चांगले शब्द" />}
        title={<T en="What our customers say" mr="आमचे ग्राहक काय म्हणतात" />}
        subtitle={
          <T
            en="Feedback from the doctors, retailers and families we serve."
            mr="आम्ही ज्यांना सेवा देतो त्या डॉक्टर, दुकानदार आणि कुटुंबांचे अभिप्राय."
          />
        }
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
