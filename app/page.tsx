import Link from "next/link";
import { connection } from "next/server";
import {
  getCachedBrands,
  getCachedCategories,
  getCachedCategoryThumbs,
  getCachedHomeProducts,
  getCachedSettings,
} from "../lib/catalogCache";
import { bestSellerSpecs } from "../lib/bestSellerProducts";
import { shop } from "../lib/shop";
import { shopMr } from "../lib/shopMr";
import { isSaleActive } from "../lib/pricing";
import ProductCard, { type ProductCardData } from "../components/ProductCard";
import BrandLogo from "../components/BrandLogo";
import HeroCarousel from "../components/HeroCarousel";
import PromoTicker from "../components/PromoTicker";
import CategoryCircles from "../components/CategoryCircles";
import ScrollRow from "../components/ScrollRow";
import SectionHeading from "../components/SectionHeading";
import Countdown from "../components/Countdown";
import ContactCta from "../components/ContactCta";
import T from "../components/T";

export const instant = false;

// Shows five/six cards across on wide screens, two on small phones
const rowItem =
  "w-[calc((100%-0.75rem)/2)] shrink-0 snap-start md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)] 2xl:w-[calc((100%-5rem)/6)]";

export default async function HomePage() {
  await connection();
  const saleCutoff = new Date();
  saleCutoff.setUTCSeconds(0, 0);
  const [homeProducts, brandListAll, categories, settings] =
    await Promise.all([
      getCachedHomeProducts(saleCutoff.toISOString()),
      getCachedBrands(),
      getCachedCategories(),
      getCachedSettings(),
    ]);
  const categoryThumbs = await getCachedCategoryThumbs(categories);
  const showPrices = settings.show_prices;
  const newProducts = homeProducts.newest as ProductCardData[];
  const bestSellerRows = homeProducts.bestSellers as ProductCardData[];
  const bestSellerByKey = new Map(
    bestSellerRows.map((product) => [
      `${product.brand}\u0000${product.name}`,
      product,
    ]),
  );
  const bestSellerProducts = bestSellerSpecs
    .map(({ brand, name }) => bestSellerByKey.get(`${brand}\u0000${name}`))
    .filter((product): product is ProductCardData => Boolean(product));
  const saleProducts = (homeProducts.sale as ProductCardData[])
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
  const brandList = brandListAll.length ? brandListAll : shop.brands;

  const heroSale = [
    ...saleProducts.filter((p) => Boolean(p.image_url)),
    ...saleProducts.filter((p) => !p.image_url),
  ].slice(0, 3);

  return (
    <main className="mx-auto flex w-full max-w-360 flex-col gap-12 px-4 py-6 sm:px-6">
      <h1 className="sr-only">
        <T en={shop.name} mr={shopMr.name} />
      </h1>

      <div className="flex flex-col gap-4">
        <HeroCarousel
          maxOff={showSale ? maxOff : 0}
          saleProducts={heroSale}
        />

        <PromoTicker
          maxOff={showSale ? maxOff : 0}
          saleBanner={settings.sale_banner}
          saleBannerOn={settings.sale_banner_on}
        />
      </div>

      <CategoryCircles
        categories={categories}
        thumbs={categoryThumbs}
        viewAllHref="/products"
      />

      {bestSellerProducts.length > 0 && (
        <section id="best-sellers" className="scroll-mt-40">
          <SectionHeading
            eyebrow={<T en="Customer favourites" mr="ग्राहकांची आवड" />}
            eyebrowClass="text-brand-700"
            title={<T en="Best sellers" mr="सर्वाधिक विक्रीची उत्पादने" />}
            subtitle={
              <T
                en="Shop SBL and New Life favourites, add your picks to the cart, and send your order on WhatsApp."
                mr="SBL आणि New Life मधील आवडीची उत्पादने कार्टमध्ये जोडा आणि WhatsApp वर ऑर्डर पाठवा."
              />
            }
          />
          <div className="mt-6">
            <ScrollRow label="best sellers">
              {bestSellerProducts.map((product, index) => (
                <li key={product.id} className={rowItem}>
                  <ProductCard
                    product={product}
                    showPrices={showPrices}
                    priority={index < 6}
                  />
                </li>
              ))}
            </ScrollRow>
          </div>
        </section>
      )}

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
                  aria-label={`${b} — View medicines`}
                  className="group flex w-44 flex-col items-center gap-2.5 rounded-2xl border border-stone-200 bg-white p-4 text-center transition hover:-translate-y-1 hover:border-brand-600 hover:shadow-lg"
                >
                  <BrandLogo brand={b} />
                  <span className="text-xs font-medium text-brand-700">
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

      <ContactCta whatsappNumber={settings.whatsapp_number} />
    </main>
  );
}
