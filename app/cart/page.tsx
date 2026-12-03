import CartPageClient from "../../components/CartPageClient";
import { supabase } from "../../lib/supabase";

export const instant = false;

export default async function CartPage() {
  const { data: settings, error } = await supabase
    .from("settings")
    .select("whatsapp_number, show_prices")
    .eq("id", 1)
    .single();

  if (error) {
    throw new Error(`Unable to load order settings: ${error.message}`);
  }

  return (
    <CartPageClient
      whatsappNumber={settings.whatsapp_number}
      showPrices={settings.show_prices}
    />
  );
}
