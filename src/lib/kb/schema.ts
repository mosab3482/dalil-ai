import { z } from "zod";

const text = z.string().trim().min(1);

/** Arabic readers must get the same facts, so every list has a twin of equal length. */
const sameLength = (en: string, ar: string) => ({
  message: `${ar} must have one entry for each entry in ${en}`,
  path: [ar],
});

const planSchema = z
  .object({
    name: text,
    name_ar: text,
    price: z.number().nonnegative(),
    unit: text,
    unit_ar: text,
    includes: z.array(text).min(1),
    includes_ar: z.array(text).min(1),
  })
  .refine((p) => p.includes_ar.length === p.includes.length, sameLength("includes", "includes_ar"));

const productSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: text,
    name_ar: text,
    category: text,
    category_ar: text,
    summary: text,
    summary_ar: text,
    features: z.array(text).min(1),
    features_ar: z.array(text).min(1),
    plans: z.array(planSchema).min(1),
    notes: z.array(text).default([]),
    notes_ar: z.array(text).default([]),
  })
  .refine((p) => p.features_ar.length === p.features.length, sameLength("features", "features_ar"))
  .refine((p) => p.notes_ar.length === p.notes.length, sameLength("notes", "notes_ar"));

const policySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: text,
  title_ar: text,
  points: z.array(text).min(1),
  points_ar: z.array(text).min(1),
});

const faqSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  q: text,
  q_ar: text,
  a: text,
  a_ar: text,
});

const officeSchema = z.object({
  city: text,
  city_ar: text,
  address: text,
  address_ar: text,
  role: text,
  role_ar: text,
});

export const knowledgeBaseSchema = z.object({
  meta: z.object({
    version: text,
    updated: z.iso.date(),
    fictional: z.boolean(),
    notice: z.string().optional(),
  }),
  assistant: z.object({ name: text, name_ar: text }),
  company: z.object({
    name: text,
    name_ar: text,
    short_name: text,
    short_name_ar: text,
    tagline: text,
    tagline_ar: text,
    founded: z.number().int().min(1900),
    headquarters: text,
    headquarters_ar: text,
    team_size: z.number().int().positive(),
    customers: text,
    customers_ar: text,
    about: text,
    about_ar: text,
    offices: z.array(officeSchema).min(1),
    contact: z.object({
      website: z.url(),
      support_email: z.email(),
      sales_email: z.email(),
      billing_email: z.email(),
      privacy_email: z.email(),
      phone: text,
      whatsapp: text,
      status_page: z.url(),
      customer_portal: z.url(),
    }),
    hours: z.object({
      sales: text,
      sales_ar: text,
      support: text,
      support_ar: text,
    }),
  }),
  products: z.array(productSchema).min(1),
  policies: z.array(policySchema),
  faq: z.array(faqSchema),
});

export type KnowledgeBase = z.infer<typeof knowledgeBaseSchema>;
export type Product = KnowledgeBase["products"][number];
