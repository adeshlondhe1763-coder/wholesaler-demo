import Link from "next/link";
import { supabase } from "../lib/supabase";
import { shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";
import { isSaleActive } from "../lib/pricing";
import { careAreas } from "../lib/care";
import ProductCard, { type ProductCardData } from "../components/ProductCard";
import HeroCarousel from "../components/HeroCarousel";
import ScrollRow from "../components/ScrollRow";
import SectionHeading from "../components/SectionHeading";
import Reveal from "../components/Reveal";
import Countdown from "../components/Countdown";
import CareCard from "../components/CareCard";
import ContactCta from "../components/ContactCta";
import T from "../components/T";
import {
  ChatIcon,
  LeafIcon,
  PackageIcon,
  ShieldIcon,
} from "../components/Icons";

export const instant = false;

const cols =
  "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, in_stock, image_url, stock_qty, stock_updated_at";

// Shows six cards across on wide screens, and scrolls for more
const rowItem = "w-40 shrink-0 snap-start sm:w-44 lg:w-[calc((100%-5rem)/6)]";

export default async function HomePage() {
  const [saleRes, newRes, brandRes, settingsRes] = await Promise.all([
    supabase
      .from("products")
      .select(cols)
      .not("sale_price", "is", null)
      .eq("in_stock", true)
      .order("sale_ends_at", { ascending: true })
      .limit(40),
    supabase
      .from("products")
      .select(cols)
      .eq("in_stock", true)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase.from("product_brands").select("brand").order("brand"),
    supabase
      .from("settings")
      .select("show_prices, sale_banner, sale_banner_on")
      .eq("id", 1)
      .single(),
  ]);

  if (saleRes.error)
    throw new Error(`Unable to load sale products: ${saleRes.error.message}`);
  if (newRes.error)
    throw new Error(`Unable to load new products: ${newRes.error.message}`);
  if (brandRes.error)
    throw new Error(`Unable to load brands: ${brandRes.error.message}`);
  if (settingsRes.error)
    throw new Error(`Unable to load settings: ${settingsRes.error.message}`);

  const settings = settingsRes.data;
  const showPrices = settings.show_prices as boolean;
  const brands = (brandRes.data ?? [])
    .map((r) => r.brand as string)
    .slice(0, 12);
  const newProducts = (newRes.data ?? []) as ProductCardData[];
  const saleProducts = ((saleRes.data ?? []) as ProductCardData[])
    .filter((p) => isSaleActive(p.sale_price, p.sale_ends_at))
    .slice(0, 12);

  const maxOff = saleProducts.reduce(
    (max, p) =>
      Math.max(
        max,
        Math.round((1 - Number(p.sale_price) / Number(p.regular_price)) * 100),
      ),
    0,
  );
  const soonest = saleProducts.reduce<string | null>((min, p) => {
    if (!p.sale_ends_at) return min;
    return !min || new Date(p.sale_ends_at) < new Date(min)
      ? p.sale_ends_at
      : min;
  }, null);

  const showSale = showPrices && saleProducts.length > 0;
  const brandList = brands.length ? brands : shop.brands;
  const brandLine = `${brandList.slice(0, 5).join(", ")}.`;

  const trust = [
    {
      icon: <PackageIcon />,
      tint: "bg-amber-100 text-amber-700",
      title: <T en="Wholesale and retail" mr="घाऊक व किरकोळ" />,
      text: (
        <T
          en="Supplies for doctors, medical retailers and families."
          mr="डॉक्टर, मेडिकल दुकानदार आणि कुटुंबांसाठी औषधे."
        />
      ),
    },
    {
      icon: <ChatIcon />,
      tint: "bg-brand-100 text-brand-700",
      title: <T en="Order on WhatsApp" mr="WhatsApp वर ऑर्डर" />,
      text: (
        <T
          en="Send your cart in one tap and confirm in chat."
          mr="कार्ट एका क्लिकमध्ये पाठवा आणि चॅटमध्ये निश्चित करा."
        />
      ),
    },
    {
      icon: <LeafIcon />,
      tint: "bg-indigo-100 text-indigo-700",
      title: <T en="Brands we stock" mr="आमच्याकडील कंपन्या" />,
      text: brandLine,
    },
    {
      icon: <ShieldIcon />,
      tint: "bg-rose-100 text-rose-700",
      title: <T en="Clinic on site" mr="क्लिनिक इथेच" />,
      text: (
        <T
          en="Consult our doctor at the same address."
          mr="त्याच पत्त्यावर आमच्या डॉक्टरांचा सल्ला घ्या."
        />
      ),
    },
  ];

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-12 px-4 py-6 sm:px-6">
      <h1 className="sr-only">
        <T en={shop.name} mr={shopMr.name} />
      </h1>

      {settings.sale_banner_on && settings.sale_banner?.trim() && (
        <div className="rounded-xl bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-900">
          {settings.sale_banner}
        </div>
      )}

      <HeroCarousel maxOff={showSale ? maxOff : 0} brands={brandList} />

      <section className="grid gap-5 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        {trust.map((t, i) => (
          <div key={i} className="flex gap-3">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-full ${t.tint}`}
            >
              {t.icon}
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">{t.title}</p>
              <p className="mt-0.5 text-xs text-stone-600">{t.text}</p>
            </div>
          </div>
        ))}
      </section>

      {showSale && (
        <section
          id="offers"
          className="scroll-mt-40 rounded-3xl border border-cream-200 bg-cream-100 p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-500 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-rose-600" />
                </span>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-600">
                  <T en="Limited-time offers" mr="मर्यादित काळासाठी ऑफर्स" />
                </span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-stone-900 sm:text-3xl">
                <T en="Today’s special offers" mr="आजच्या खास ऑफर्स" />
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                <T
                  en="Prices return to normal when an offer ends."
                  mr="ऑफर संपल्यावर किमती पूर्वीप्रमाणे होतात."
                />
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              {soonest && <Countdown endsAt={soonest} />}
              <Link
                href="/products?view=sale"
                className="link-u arrow-nudge text-sm font-semibold text-brand-700"
              >
                <T en="See all offers" mr="सर्व ऑफर्स पाहा" />{" "}
                <span className="arrow">→</span>
              </Link>
            </div>
          </div>
          <div className="mt-6">
            <ScrollRow label="offers">
              {saleProducts.map((p) => (
                <li key={p.id} className={rowItem}>
                  <ProductCard product={p} showPrices={showPrices} />
                </li>
              ))}
            </ScrollRow>
          </div>
        </section>
      )}

      <section id="brands" className="scroll-mt-40">
        <SectionHeading
          eyebrow={<T en="Our brands" mr="आमच्याकडील कंपन्या" />}
          title={<T en="Shop by brand" mr="कंपनीनुसार खरेदी करा" />}
          subtitle={
            <T
              en="Tap a brand to see all of its medicines."
              mr="कंपनीवर दाबा आणि त्यांची सर्व औषधे पाहा."
            />
          }
        />
        <div className="mt-6">
          <ScrollRow label="brands">
            {brandList.map((b) => (
              <li key={b} className="shrink-0 snap-start">
                <Link
                  href={`/products?brand=${encodeURIComponent(b)}`}
                  className="group flex w-40 flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white p-4 text-center transition hover:-translate-y-1 hover:border-brand-600 hover:shadow-lg"
                >
                  <span className="flex size-12 items-center justify-center rounded-full bg-linear-to-br from-brand-700 to-accent-700 font-display text-lg font-semibold text-white transition group-hover:scale-110">
                    {b.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold text-stone-900">
                    {b}
                  </span>
                  <span className="text-xs text-brand-700">
                    <T en="View medicines" mr="औषधे पाहा" />
                  </span>
                </Link>
              </li>
            ))}
          </ScrollRow>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow={<T en="Just added" mr="नुकतीच आलेली" />}
          eyebrowClass="text-indigo-600"
          title={<T en="Recently added medicines" mr="नवीन आलेली औषधे" />}
          subtitle={
            <T
              en="The latest additions to our range."
              mr="आमच्या संग्रहात नुकत्याच जोडलेली औषधे."
            />
          }
          href="/products?view=new"
          linkLabel={<T en="See all new arrivals" mr="सर्व नवीन औषधे पाहा" />}
        />
        <div className="mt-6">
          <ScrollRow label="new medicines">
            {newProducts.map((p) => (
              <li key={p.id} className={rowItem}>
                <ProductCard product={p} showPrices={showPrices} />
              </li>
            ))}
          </ScrollRow>
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow={<T en="Consultation" mr="सल्ला" />}
          title={<T en="Areas of care" mr="आरोग्य सेवा क्षेत्रे" />}
          subtitle={
            <T
              en="Tap an area to see how we approach it."
              mr="आम्ही कशी काळजी घेतो हे पाहण्यासाठी क्षेत्रावर दाबा."
            />
          }
        />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {careAreas.map((c, i) => (
            <Reveal key={c.slug} delay={i * 70} className="h-full">
              <CareCard area={c} index={i} />
            </Reveal>
          ))}
        </div>
      </section>

      <ContactCta />
    </main>
  );
}
