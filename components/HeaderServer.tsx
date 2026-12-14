import { connection } from "next/server";
import { getCachedSettings } from "../lib/catalogCache";
import Header from "./Header";

export default async function HeaderServer() {
  await connection();
  const settings = await getCachedSettings().catch(() => null);
  return <Header whatsappNumber={settings?.whatsapp_number ?? null} />;
}
