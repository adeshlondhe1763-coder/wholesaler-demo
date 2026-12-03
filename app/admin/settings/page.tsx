"use client";

import { useEffect, useState, type FormEvent } from "react";
import AdminGuard from "../../../components/AdminGuard";
import { supabase } from "../../../lib/supabase";

type SettingsForm = {
  whatsappNumber: string;
  saleBannerText: string;
  showSaleBanner: boolean;
  showPrices: boolean;
};

const emptySettings: SettingsForm = {
  whatsappNumber: "",
  saleBannerText: "",
  showSaleBanner: false,
  showPrices: true,
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(emptySettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      try {
        const { data, error } = await supabase
          .from("settings")
          .select("whatsapp_number, sale_banner, sale_banner_on, show_prices")
          .eq("id", 1)
          .single();

        if (!active) return;
        if (error) {
          setErrorMessage(error.message);
          return;
        }

        setSettings({
          whatsappNumber: data.whatsapp_number ?? "",
          saleBannerText: data.sale_banner ?? "",
          showSaleBanner: data.sale_banner_on ?? false,
          showPrices: data.show_prices ?? true,
        });
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to load settings.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadSettings();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!/^\d{10,15}$/.test(settings.whatsappNumber)) {
      setErrorMessage(
        "WhatsApp number must contain 10 to 15 digits, including the country code, with no plus sign.",
      );
      return;
    }

    if (settings.showSaleBanner && !settings.saleBannerText.trim()) {
      setErrorMessage("Sale banner text is required when the sale banner is shown.");
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("settings")
        .update({
          whatsapp_number: settings.whatsappNumber,
          sale_banner: settings.saleBannerText,
          sale_banner_on: settings.showSaleBanner,
          show_prices: settings.showPrices,
        })
        .eq("id", 1);

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setSuccessMessage("Settings saved successfully.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save settings.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AdminGuard>
      <section className="max-w-2xl">
        <h2 className="mb-6 text-xl font-semibold text-zinc-900">Settings</h2>
        {isLoading ? (
          <p className="text-zinc-600">Loading settings...</p>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-1 block text-sm font-medium text-zinc-700"
                htmlFor="whatsapp-number"
              >
                WhatsApp number
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  className="w-full rounded-md border border-zinc-300 px-3 py-2 sm:max-w-sm"
                  id="whatsapp-number"
                  inputMode="numeric"
                  maxLength={15}
                  onChange={(event) => {
                    setSettings((current) => ({
                      ...current,
                      whatsappNumber: event.target.value.replace(/\D/g, ""),
                    }));
                    setSuccessMessage("");
                  }}
                  pattern="[0-9]{10,15}"
                  required
                  type="text"
                  value={settings.whatsappNumber}
                />
                <a
                  className={`text-sm font-medium ${
                    settings.whatsappNumber
                      ? "text-zinc-700 hover:text-zinc-950"
                      : "pointer-events-none text-zinc-400"
                  }`}
                  href={
                    settings.whatsappNumber
                      ? `https://wa.me/${settings.whatsappNumber}`
                      : undefined
                  }
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Test on WhatsApp
                </a>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Include country code; use digits only, without a plus sign.
              </p>
            </div>

            <div>
              <label
                className="mb-1 block text-sm font-medium text-zinc-700"
                htmlFor="sale-banner-text"
              >
                Sale banner text
              </label>
              <input
                className="w-full rounded-md border border-zinc-300 px-3 py-2"
                id="sale-banner-text"
                maxLength={120}
                onChange={(event) => {
                  setSettings((current) => ({
                    ...current,
                    saleBannerText: event.target.value,
                  }));
                  setSuccessMessage("");
                }}
                type="text"
                value={settings.saleBannerText}
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                checked={settings.showSaleBanner}
                onChange={(event) => {
                  setSettings((current) => ({
                    ...current,
                    showSaleBanner: event.target.checked,
                  }));
                  setSuccessMessage("");
                }}
                type="checkbox"
              />
              Show sale banner
            </label>

            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                checked={settings.showPrices}
                onChange={(event) => {
                  setSettings((current) => ({
                    ...current,
                    showPrices: event.target.checked,
                  }));
                  setSuccessMessage("");
                }}
                type="checkbox"
              />
              Show prices to visitors
            </label>

            {errorMessage && (
              <p className="text-sm text-rose-700" role="alert">
                {errorMessage}
              </p>
            )}
            {successMessage && (
              <p className="text-sm text-green-700" role="status">
                {successMessage}
              </p>
            )}

            <button
              className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Saving..." : "Save settings"}
            </button>
          </form>
        )}
      </section>
    </AdminGuard>
  );
}
