import type { ApiErrorCode } from "./chat-types";

export type Locale = "ar" | "en";
export const LOCALES: Locale[] = ["ar", "en"];
export const LOCALE_COOKIE = "dalil-locale";
/** Set by `src/proxy.ts` when a page is opened with `?lang=ar|en` (the embed widget does this). */
export const LOCALE_HEADER = "x-dalil-locale";

export const dir = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

export function pickLocale(cookie: string | undefined, acceptLanguage: string | null): Locale {
  if (cookie === "ar" || cookie === "en") return cookie;
  return acceptLanguage?.trim().toLowerCase().startsWith("ar") ? "ar" : "en";
}

const en = {
  productTagline: "Support assistant",
  demoFor: "Demo for",
  fictional: "fictional company",
  switchLanguage: "العربية",
  switchLanguageLabel: "Switch to Arabic",
  newChat: "New chat",
  about: "How it works",
  sourceCode: "Source code",
  knowledge: "Knowledge base",
  openKnowledge: "Open knowledge base",
  closeKnowledge: "Close knowledge base",
  filterPlaceholder: "Filter entries",
  noMatches: "No entries match this filter.",
  groups: { company: "Company", product: "Products", policy: "Policies", faq: "Questions" },
  backToIndex: "All entries",
  citedHere: "Cited in this conversation",
  entries: (n: number) => `${n} entries`,
  emptyTitle: (company: string) => `Ask ${company} about plans, billing or coverage.`,
  conversationTitle: (name: string) => `Conversation with ${name}`,
  emptyBody:
    "Every answer comes only from the knowledge base and links each fact to its source. If something is not in there, the assistant says so.",
  suggestions: [
    "Is there a free trial?",
    "How much is Fiber 300 and how long does installation take?",
    "Can I pay in Sudanese pounds?",
    "What happens to my data if I cancel?",
  ],
  inputLabel: "Your question",
  inputPlaceholder: "Ask a question in Arabic or English",
  inputHint: "Enter to send, Shift + Enter for a new line",
  send: "Send",
  stop: "Stop",
  copy: "Copy answer",
  copied: "Copied",
  retry: "Try again",
  you: "You",
  sources: "Sources",
  answeredBy: "Answered by",
  offlineNote: "Offline mode: excerpt from the knowledge base",
  failedOver: "after a failover",
  thinking: "Looking through the knowledge base",
  charsLeft: (n: number) => `${n} characters left`,
  status: {
    llm: (label: string) => `Connected to ${label}`,
    offline: "Offline mode: no AI key configured, answers are knowledge-base excerpts",
    checking: "Checking the assistant",
  },
  errors: {
    invalid_request: "That message could not be sent. Please try again.",
    invalid_json: "That message could not be sent. Please try again.",
    message_too_long: "That message is too long. Please keep it under 2,000 characters.",
    payload_too_large: "That conversation is too long. Start a new chat and try again.",
    forbidden_origin: "This site is not allowed to use the assistant.",
    rate_limited: "You are sending messages quickly. Wait a moment and try again.",
    server_error: "The assistant could not answer just now. Please try again.",
    network: "Could not reach the assistant. Check your connection and try again.",
  } satisfies Record<ApiErrorCode | "network", string>,
  aboutTitle: "How Dalil works",
  aboutIntro:
    "Dalil is an open-source support assistant. It answers customers in Arabic or English using only a company's own knowledge base, and shows where every fact came from.",
  aboutSteps: [
    "The company's products, prices, policies and FAQ live in one validated JSON file.",
    "Each question is sent with that knowledge to a free LLM (Google Gemini, with Groq and OpenRouter as backups).",
    "The model must cite an entry for every fact. Citations to entries that do not exist are removed.",
    "If every model is unavailable, Dalil still answers with the closest knowledge-base entry.",
  ],
  aboutDemo:
    "Nilora Technologies is a fictional company made up for this demo. Its prices, phone numbers and addresses are invented.",
  aboutStack: "Built with",
  close: "Close",
};

export type Dictionary = typeof en;

const ar: Dictionary = {
  productTagline: "مساعد خدمة العملاء",
  demoFor: "نسخة تجريبية لـ",
  fictional: "شركة خيالية",
  switchLanguage: "English",
  switchLanguageLabel: "التبديل إلى الإنجليزية",
  newChat: "محادثة جديدة",
  about: "كيف يعمل",
  sourceCode: "الكود المصدري",
  knowledge: "قاعدة المعرفة",
  openKnowledge: "فتح قاعدة المعرفة",
  closeKnowledge: "إغلاق قاعدة المعرفة",
  filterPlaceholder: "ابحث في المدخلات",
  noMatches: "لا توجد مدخلات مطابقة.",
  groups: { company: "الشركة", product: "المنتجات", policy: "السياسات", faq: "الأسئلة الشائعة" },
  backToIndex: "كل المدخلات",
  citedHere: "مذكور في هذه المحادثة",
  entries: (n: number) => `${n} مدخلاً`,
  emptyTitle: (company: string) => `اسأل ${company} عن الخطط والفواتير والتغطية.`,
  conversationTitle: (name: string) => `محادثة مع ${name}`,
  emptyBody:
    "كل إجابة مأخوذة من قاعدة المعرفة فقط، وكل معلومة مربوطة بمصدرها. وإن لم تكن المعلومة موجودة، يقول المساعد ذلك بوضوح.",
  suggestions: [
    "هل توجد فترة تجربة مجانية؟",
    "كم سعر فايبر 300 وكم يستغرق التركيب؟",
    "هل يمكنني الدفع بالجنيه السوداني؟",
    "ماذا يحدث لبياناتي إذا ألغيت الاشتراك؟",
  ],
  inputLabel: "سؤالك",
  inputPlaceholder: "اكتب سؤالك بالعربية أو الإنجليزية",
  inputHint: "Enter للإرسال، و Shift + Enter لسطر جديد",
  send: "إرسال",
  stop: "إيقاف",
  copy: "نسخ الإجابة",
  copied: "تم النسخ",
  retry: "أعد المحاولة",
  you: "أنت",
  sources: "المصادر",
  answeredBy: "أجاب",
  offlineNote: "وضع عدم الاتصال: مقتطف من قاعدة المعرفة",
  failedOver: "بعد التحويل لنموذج بديل",
  thinking: "يبحث في قاعدة المعرفة",
  charsLeft: (n: number) => `متبقٍ ${n} حرفاً`,
  status: {
    llm: (label: string) => `متصل بـ ${label}`,
    offline: "وضع عدم الاتصال: لا يوجد مفتاح ذكاء اصطناعي، والإجابات مقتطفات من قاعدة المعرفة",
    checking: "جارٍ التحقق من المساعد",
  },
  errors: {
    invalid_request: "تعذر إرسال الرسالة. حاول مرة أخرى.",
    invalid_json: "تعذر إرسال الرسالة. حاول مرة أخرى.",
    message_too_long: "الرسالة طويلة جداً. اجعلها أقل من 2,000 حرف.",
    payload_too_large: "المحادثة طويلة جداً. ابدأ محادثة جديدة وحاول مرة أخرى.",
    forbidden_origin: "هذا الموقع غير مسموح له باستخدام المساعد.",
    rate_limited: "أرسلت رسائل كثيرة بسرعة. انتظر قليلاً ثم حاول مرة أخرى.",
    server_error: "لم يتمكن المساعد من الإجابة الآن. حاول مرة أخرى.",
    network: "تعذر الوصول إلى المساعد. تحقق من الاتصال وحاول مرة أخرى.",
  },
  aboutTitle: "كيف يعمل دليل",
  aboutIntro:
    "دليل مساعد مفتوح المصدر لخدمة العملاء. يجيب بالعربية أو الإنجليزية من قاعدة معرفة الشركة فقط، ويبيّن مصدر كل معلومة.",
  aboutSteps: [
    "منتجات الشركة وأسعارها وسياساتها وأسئلتها الشائعة موجودة في ملف JSON واحد يُتحقق من صحته.",
    "يُرسل كل سؤال مع هذه المعرفة إلى نموذج لغوي مجاني (Google Gemini، مع Groq و OpenRouter كبديلين).",
    "على النموذج أن يذكر مصدراً لكل معلومة، وتُحذف أي إشارة لمصدر غير موجود.",
    "إذا تعطلت كل النماذج، يجيب دليل بأقرب مدخل من قاعدة المعرفة.",
  ],
  aboutDemo:
    "نيلورا للتقنية شركة خيالية أُنشئت لهذا العرض، وأسعارها وأرقامها وعناوينها غير حقيقية.",
  aboutStack: "مبني باستخدام",
  close: "إغلاق",
};

export const dictionaries: Record<Locale, Dictionary> = { en, ar };
