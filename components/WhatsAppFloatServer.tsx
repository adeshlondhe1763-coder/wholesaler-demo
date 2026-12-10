import { getCachedSettings } from "../lib/catalogCache";
import WhatsAppFloat from "./WhatsAppFloat";

export default async function WhatsAppFloatServer() {
  const settings = await getCachedSettings().catch(() => null);
  return <WhatsAppFloat number={settings?.whatsapp_number ?? null} />;
}
