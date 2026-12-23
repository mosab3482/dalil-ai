export type Language = "ar" | "en";

const ARABIC_LETTER = /[\u0621-\u064A\u0671-\u06D3]/g;
const LATIN_LETTER = /[A-Za-z]/g;

/** Picks the reply language from the share of Arabic letters in the text. */
export function detectLanguage(text: string): Language {
  const arabic = text.match(ARABIC_LETTER)?.length ?? 0;
  const latin = text.match(LATIN_LETTER)?.length ?? 0;
  if (arabic === 0) return "en";
  return arabic / (arabic + latin) >= 0.25 ? "ar" : "en";
}

/** Folds the spelling variants that Arabic users type interchangeably. */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "") // diacritics
    .replace(/\u0640/g, "") // tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي");
}

const STOP_WORDS = new Set([
  // English
  "a", "an", "the", "is", "are", "was", "be", "do", "does", "did", "i", "you", "we", "my",
  "your", "our", "me", "to", "of", "for", "in", "on", "at", "by", "with", "and", "or", "what",
  "how", "can", "could", "would", "will", "it", "its", "this", "that", "there", "any", "have",
  "has", "get", "if", "as", "from", "so", "please", "hi", "hello", "tell", "about", "which",
  "offer", "provide", "need", "want", "another", "other", "some", "nilora",
  // Arabic (already normalised)
  "في", "من", "علي", "الي", "عن", "هل", "ما", "ماذا", "هو", "هي", "انا", "انت", "نحن", "كم",
  "لي", "لك", "مع", "او", "ثم", "كيف", "هذا", "هذه", "ذلك", "التي", "الذي", "يوجد", "توجد",
  "عندكم", "لديكم", "ممكن", "يمكن", "يمكنني", "اريد", "ابغي", "عايز", "لو", "نيلورا",
]);

/**
 * Small bilingual concept map. Both the question and the knowledge base are
 * expanded with these tags, so "كم الأسعار" and "pricing plans" meet on #price
 * even though they share no words.
 */
const CONCEPTS: Record<string, string[]> = {
  price: ["price", "pricing", "cost", "plan", "fee", "much", "سعر", "اسعار", "تكلفه", "تكاليف", "بكم", "رسوم", "خطه", "خطط", "باقه", "باقات"],
  refund: ["refund", "reimburse", "استرداد", "استرجاع", "ارجاع", "استرد", "ترجيع"],
  cancel: ["cancel", "cancellation", "terminate", "unsubscribe", "الغاء", "الغي", "انهاء"],
  trial: ["trial", "free", "try", "تجربه", "تجريبي", "تجريبيه", "مجان", "مجاني", "مجانا", "مجانيه"],
  internet: ["internet", "fiber", "fibre", "broadband", "انترنت", "نت", "الياف", "فايبر"],
  hosting: ["hosting", "host", "server", "vps", "cloud", "website", "استضافه", "سيرفر", "سيرفرات", "خادم", "خوادم", "سحابه", "سحابي", "كلاود"],
  accounting: ["accounting", "invoice", "invoicing", "book", "bookkeeping", "محاسبه", "فاتوره", "فواتير", "حسابات", "بوكس"],
  support: ["support", "help", "helpdesk", "inbox", "whatsapp", "دعم", "مساعده", "واتساب", "ديسك"],
  hours: ["hour", "open", "opening", "working", "schedule", "ساعات", "مواعيد", "دوام", "توقيت"],
  contact: ["contact", "phone", "call", "email", "number", "reach", "تواصل", "اتصال", "هاتف", "رقم", "ايميل", "بريد"],
  location: ["address", "office", "located", "location", "branch", "عنوان", "مكتب", "مكاتب", "مقر", "فرع", "فروع", "اين"],
  payment: ["pay", "payment", "paying", "card", "cash", "sdg", "pound", "currency", "billing", "دفع", "ادفع", "سداد", "بطاقه", "نقد", "نقدا", "جنيه", "عمله", "فوتره"],
  security: ["security", "secure", "antivirus", "backup", "protection", "virus", "امن", "امان", "حمايه", "فيروس", "فيروسات", "احتياطي", "شيلد"],
  discount: ["discount", "ngo", "nonprofit", "startup", "student", "school", "university", "خصم", "خصومات", "تخفيض", "منظمه", "منظمات", "ناشئه", "طلاب", "مدرسه", "جامعه"],
  outage: ["down", "outage", "offline", "broken", "fault", "عطل", "اعطال", "متوقف", "متوقفه", "انقطاع", "مقطوع"],
  install: ["install", "installation", "setup", "تركيب", "تثبيت", "توصيل"],
  privacy: ["privacy", "stored", "storage", "data", "خصوصيه", "تخزين", "تخزن", "بيانات"],
  upgrade: ["upgrade", "downgrade", "change", "switch", "ترقيه", "تغيير"],
  migration: ["migrate", "migration", "move", "نقل", "انتقال", "ترحيل"],
  static: ["static", "ip", "ثابت"],
  coverage: ["coverage", "cover", "covered", "area", "available", "availability", "neighbourhood", "neighborhood", "تغطيه", "منطقه", "منطقتي", "متاح", "متوفر"],
  credit: ["compensation", "compensate", "credit", "sla", "uptime", "availability", "تعويض", "تعويضات", "رصيد"],
};

/** Two-word phrases that carry a concept their words do not carry alone. */
const PHRASES: Record<string, string> = {
  "money back": "#refund",
  "how much": "#price",
  "not working": "#outage",
  "set up": "#install",
};

const CONCEPT_INDEX = new Map<string, string>();
for (const [concept, words] of Object.entries(CONCEPTS)) {
  for (const word of words) CONCEPT_INDEX.set(word, `#${concept}`);
}

const ARABIC_PREFIXES = ["وال", "بال", "فال", "كال", "لل", "ال"];

function stripArabicPrefix(word: string): string {
  for (const prefix of ARABIC_PREFIXES) {
    if (word.startsWith(prefix) && word.length - prefix.length >= 2) {
      return word.slice(prefix.length);
    }
  }
  return word;
}

function stemEnglish(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/**
 * Turns text into search tokens: normalised words without stop words, plus a
 * "#concept" tag for every word that belongs to a known support topic.
 */
export function tokenize(text: string): string[] {
  const words = normalizeArabic(text.toLowerCase())
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

  const tokens: string[] = [];
  for (const raw of words) {
    const isArabic = /[\u0600-\u06FF]/.test(raw);
    const word = isArabic ? stripArabicPrefix(raw) : stemEnglish(raw);
    if (STOP_WORDS.has(word) || STOP_WORDS.has(raw)) continue;
    if (word.length < 2 && !/\d/.test(word)) continue;
    tokens.push(word);
    const concept = CONCEPT_INDEX.get(word) ?? CONCEPT_INDEX.get(raw);
    if (concept) tokens.push(concept);
  }
  for (let i = 0; i < words.length - 1; i++) {
    const phrase = PHRASES[`${words[i]} ${words[i + 1]}`];
    if (phrase) tokens.push(phrase);
  }
  return tokens;
}
