import type { KnowledgeBase, Product } from "./schema";

export type SourceKind = "company" | "product" | "policy" | "faq";

/** One citable unit of knowledge. The model cites it as `[id]`. */
export interface Source {
  id: string;
  kind: SourceKind;
  title: string;
  titleAr: string;
  /** English text that goes into the prompt. */
  text: string;
  /** Arabic text, used for offline answers and search. */
  textAr: string;
  /** Short answer used by offline mode (FAQ answers); falls back to text. */
  excerpt?: string;
  excerptAr?: string;
}

/** Public, client-safe description of a source, used to render citations. */
export interface SourceSummary {
  id: string;
  kind: SourceKind;
  title: string;
  titleAr: string;
  text: string;
  textAr: string;
}

const usd = (n: number) => `USD ${n.toLocaleString("en-US")}`;
const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

/**
 * "45 دولاراً", "6 دولارات", "1,200 دولار": in Arabic the counted noun changes
 * with the last two digits of the number.
 */
export function usdAr(n: number): string {
  const amount = n.toLocaleString("en-US");
  const lastTwo = n % 100;
  if (lastTwo >= 3 && lastTwo <= 10) return `${amount} دولارات`;
  if (lastTwo >= 11) return `${amount} دولاراً`;
  return `${amount} دولار`;
}

// Sections are separated by a blank line so Markdown never folds a heading
// like "Plans:" into the last bullet of the section before it.
const sections = (...parts: string[]) => parts.filter(Boolean).join("\n\n");

function productEn(p: Product) {
  const plan = (pl: Product["plans"][number]) =>
    `${pl.name}: ${pl.price === 0 ? "free" : usd(pl.price)} ${pl.unit}. Includes: ${pl.includes.join(", ")}.`;
  const intro = `${p.name} (${p.category}). ${p.summary}`;
  const plans = `Plans:\n${bullets(p.plans.map(plan))}`;
  return {
    text: sections(
      intro,
      `Features:\n${bullets(p.features)}`,
      plans,
      p.notes.length ? `Notes:\n${bullets(p.notes)}` : "",
    ),
    excerpt: sections(intro, plans),
  };
}

function productAr(p: Product) {
  const plan = (pl: Product["plans"][number]) =>
    `${pl.name_ar}: ${pl.price === 0 ? "" : `${usdAr(pl.price)} `}${pl.unit_ar}. تشمل: ${pl.includes_ar.join("، ")}.`;
  const intro = `${p.name_ar} (${p.category_ar}). ${p.summary_ar}`;
  const plans = `الخطط:\n${bullets(p.plans.map(plan))}`;
  return {
    text: sections(
      intro,
      `المزايا:\n${bullets(p.features_ar)}`,
      plans,
      p.notes_ar.length ? `ملاحظات:\n${bullets(p.notes_ar)}` : "",
    ),
    excerpt: sections(intro, plans),
  };
}

export function buildSources(kb: KnowledgeBase): Source[] {
  const c = kb.company;
  const sources: Source[] = [
    {
      id: "company.profile",
      kind: "company",
      title: "Company profile",
      titleAr: "نبذة عن الشركة",
      text: sections(
        c.about,
        `Founded: ${c.founded}. Headquarters: ${c.headquarters}. Team: ${c.team_size} people. Customers: ${c.customers}.`,
        `Offices:\n${bullets(c.offices.map((o) => `${o.city}: ${o.role}`))}`,
      ),
      textAr: sections(
        c.about_ar,
        `التأسيس: ${c.founded}. المقر: ${c.headquarters_ar}. الفريق: ${c.team_size} موظفاً. العملاء: ${c.customers_ar}.`,
        `المكاتب:\n${bullets(c.offices.map((o) => `${o.city_ar}: ${o.role_ar}`))}`,
      ),
    },
    {
      id: "company.contact",
      kind: "company",
      title: "Contact details and hours",
      titleAr: "التواصل وساعات العمل",
      text: sections(
        `Phone: ${c.contact.phone}. WhatsApp: ${c.contact.whatsapp}.`,
        `Support email: ${c.contact.support_email}. Sales: ${c.contact.sales_email}. Billing: ${c.contact.billing_email}. Privacy: ${c.contact.privacy_email}.`,
        `Website: ${c.contact.website}. Customer portal: ${c.contact.customer_portal}. Service status: ${c.contact.status_page}.`,
        `Sales hours: ${c.hours.sales}\nSupport hours: ${c.hours.support}`,
        `Office addresses:\n${bullets(c.offices.map((o) => `${o.city}: ${o.address}`))}`,
      ),
      // U+200E keeps "+249 ..." reading left to right inside Arabic text.
      textAr: sections(
        `الهاتف: \u200e${c.contact.phone}. واتساب: \u200e${c.contact.whatsapp}.`,
        `بريد الدعم: ${c.contact.support_email}. المبيعات: ${c.contact.sales_email}. الفوترة: ${c.contact.billing_email}. الخصوصية: ${c.contact.privacy_email}.`,
        `الموقع: ${c.contact.website}. بوابة العملاء: ${c.contact.customer_portal}. حالة الخدمة: ${c.contact.status_page}.`,
        `ساعات المبيعات: ${c.hours.sales_ar}\nساعات الدعم: ${c.hours.support_ar}`,
        `العناوين:\n${bullets(c.offices.map((o) => `${o.city_ar}: ${o.address_ar}`))}`,
      ),
    },
  ];

  for (const p of kb.products) {
    const en = productEn(p);
    const ar = productAr(p);
    sources.push({
      id: `product.${p.id}`,
      kind: "product",
      title: p.name,
      titleAr: p.name_ar,
      text: en.text,
      textAr: ar.text,
      excerpt: en.excerpt,
      excerptAr: ar.excerpt,
    });
  }

  for (const policy of kb.policies) {
    sources.push({
      id: `policy.${policy.id}`,
      kind: "policy",
      title: policy.title,
      titleAr: policy.title_ar,
      text: bullets(policy.points),
      textAr: bullets(policy.points_ar),
    });
  }

  for (const f of kb.faq) {
    sources.push({
      id: `faq.${f.id}`,
      kind: "faq",
      title: f.q,
      titleAr: f.q_ar,
      text: `Q: ${f.q}\nA: ${f.a}`,
      textAr: `س: ${f.q_ar}\nج: ${f.a_ar}`,
      excerpt: f.a,
      excerptAr: f.a_ar,
    });
  }

  return sources;
}

/**
 * What the browser gets for the knowledge panel. An FAQ shows only its answer,
 * because the panel already uses the question as the heading; the model still
 * sees the full "Q: / A:" text.
 */
export function summarizeSources(sources: Source[]): SourceSummary[] {
  return sources.map(({ id, kind, title, titleAr, text, textAr, excerpt, excerptAr }) => ({
    id,
    kind,
    title,
    titleAr,
    text: kind === "faq" ? (excerpt ?? text) : text,
    textAr: kind === "faq" ? (excerptAr ?? textAr) : textAr,
  }));
}
