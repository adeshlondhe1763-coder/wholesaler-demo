import { connection } from "next/server";
import { getCachedSettings } from "../lib/catalogCache";
import Footer from "./Footer";

export default async function FooterServer() {
  await connection();
  const settings = await getCachedSettings().catch(() => null);
  return <Footer whatsappNumber={settings?.whatsapp_number ?? null} />;
}
