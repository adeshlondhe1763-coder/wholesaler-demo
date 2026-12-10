import { connection } from "next/server";
import CartPageClient from "../../components/CartPageClient";
import { getCachedSettings } from "../../lib/catalogCache";

export const instant = false;

export default async function CartPage() {
  await connection();
  const settings = await getCachedSettings();

  return (
    <CartPageClient
      whatsappNumber={settings.whatsapp_number}
      showPrices={settings.show_prices}
    />
  );
}
