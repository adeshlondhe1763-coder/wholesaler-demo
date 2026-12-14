"use client";

import { useEffect, useState } from "react";
import { refreshSettingsCache } from "../../../lib/revalidate";
import { supabase } from "../../../lib/supabase";
import {
  Alert,
  Card,
  Field,
  PageHeader,
  Toggle,
  btn,
  field,
} from "../../../components/admin/ui";

export default function SettingsAdmin() {
  const [loaded, setLoaded] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [showPrices, setShowPrices] = useState(true);
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ data: s, error: err }, { data: sess }] = await Promise.all([
        supabase
          .from("settings")
          .select("whatsapp_number, show_prices")
          .eq("id", 1)
          .single(),
        supabase.auth.getSession(),
      ]);
      if (cancelled) return;
      if (err || !s) {
        setError(err?.message ?? "Settings could not be loaded.");
        return;
      }
      setWhatsapp(s.whatsapp_number ?? "");
      setShowPrices(s.show_prices !== false);
      setEmail(sess.session?.user.email ?? "");
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const digits = whatsapp.replace(/\D/g, "");
  const valid = digits.length >= 10 && digits.length <= 15;

  async function save() {
    setError(null);
    setSaved(false);
    if (!valid) {
      setError(
        "Enter the WhatsApp number with the country code, 10 to 15 digits. For India, start with 91.",
      );
      return;
    }
    setSaving(true);
    const { error: err } = await supabase
      .from("settings")
      .update({ whatsapp_number: digits, show_prices: showPrices })
      .eq("id", 1);
    setSaving(false);
    if (err) setError(err.message);
    else {
      await refreshSettingsCache().catch(() => {});
      setWhatsapp(digits);
      setSaved(true);
    }
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="How customers order and what they see"
      />

      <div className="max-w-3xl space-y-6">
        {error && <Alert tone="error">{error}</Alert>}
        {saved && (
          <Alert tone="success">
            Settings saved. The website uses them straight away.
          </Alert>
        )}

        {!loaded && !error ? (
          <div className="h-64 animate-pulse rounded-xl bg-stone-200" />
        ) : (
          loaded && (
            <>
              <Card
                title="Shop phone & WhatsApp"
                description="Every call link and WhatsApp order across the website uses this number"
              >
                <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                  <Field
                    label="WhatsApp number"
                    required
                    hint="Country code first, digits only. For example 919876543210"
                  >
                    <input
                      className={field}
                      inputMode="numeric"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                    />
                  </Field>
                  {valid ? (
                    <a
                      href={`https://wa.me/${digits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={btn.secondary}
                    >
                      Test on WhatsApp
                    </a>
                  ) : (
                    <span
                      className={`${btn.secondary} cursor-not-allowed opacity-50`}
                    >
                      Test on WhatsApp
                    </span>
                  )}
                </div>
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  A wrong digit sends customers&rsquo; orders to a stranger.
                  After changing the number, press &ldquo;Test on
                  WhatsApp&rdquo; and check that it opens the right chat.
                </p>
              </Card>

              <Card
                title="Prices"
                description="Control what visitors see in the catalogue"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-stone-900">
                      Show prices to visitors
                    </p>
                    <p className="text-xs text-stone-500">
                      When off, products show &ldquo;Price on request&rdquo; and
                      the cart message leaves prices out.
                    </p>
                  </div>
                  <Toggle
                    checked={showPrices}
                    onChange={setShowPrices}
                    label="Show prices to visitors"
                  />
                </div>
              </Card>

              <div className="flex justify-end">
                <button
                  type="button"
                  className={btn.primary}
                  onClick={save}
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save settings"}
                </button>
              </div>

              <Card title="Your account">
                <p className="text-sm text-stone-600">
                  Signed in as{" "}
                  <strong className="text-stone-900">{email}</strong>
                </p>
              </Card>
            </>
          )
        )}
      </div>
    </>
  );
}
