import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, LOCALE_HEADER, pickLocale, type Locale } from "./i18n";

export async function getLocale(): Promise<Locale> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  return pickLocale(
    headerStore.get(LOCALE_HEADER) ?? cookieStore.get(LOCALE_COOKIE)?.value,
    headerStore.get("accept-language"),
  );
}
