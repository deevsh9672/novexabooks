export type BuiltInBookLang = "hi" | "en" | "hinglish" | "mr" | "gu";
export type ExtraBookLang = "ta" | "te" | "bn" | "kn" | "pa" | "ml" | "ur";
export type BookLangCode = BuiltInBookLang | ExtraBookLang;

export interface BookLanguageOption {
  code: BookLangCode;
  label: string;
  nativeLabel: string;
  builtIn: boolean;
}

export const BOOK_LANGUAGES: BookLanguageOption[] = [
  { code: "hi", label: "Hindi", nativeLabel: "हिंदी (Original)", builtIn: true },
  { code: "en", label: "English", nativeLabel: "English", builtIn: true },
  { code: "hinglish", label: "Hinglish", nativeLabel: "Hinglish (Easy)", builtIn: true },
  { code: "mr", label: "Marathi", nativeLabel: "मराठी (Marathi)", builtIn: true },
  { code: "gu", label: "Gujarati", nativeLabel: "ગુજરાતી (Gujarati)", builtIn: true },
  { code: "ta", label: "Tamil", nativeLabel: "தமிழ் (Tamil)", builtIn: false },
  { code: "te", label: "Telugu", nativeLabel: "తెలుగు (Telugu)", builtIn: false },
  { code: "bn", label: "Bengali", nativeLabel: "বাংলা (Bengali)", builtIn: false },
  { code: "kn", label: "Kannada", nativeLabel: "ಕನ್ನಡ (Kannada)", builtIn: false },
  { code: "pa", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ (Punjabi)", builtIn: false },
  { code: "ml", label: "Malayalam", nativeLabel: "മലയാളം (Malayalam)", builtIn: false },
  { code: "ur", label: "Urdu", nativeLabel: "اردو (Urdu)", builtIn: false },
];

export type BookBlock =
  | {
      type: "cover";
      badge: string;
      title: string;
      subtitle: string;
      tagline: string;
      intro: string;
      goalPill: string;
    }
  | {
      type: "chapter";
      title: string;
    }
  | {
      type: "subheading";
      text: string;
    }
  | {
      type: "paragraph";
      text: string;
      bold?: boolean;
    }
  | {
      type: "bullets";
      items: Array<{ lead?: string; text: string }>;
    }
  | {
      type: "callout";
      tone: "warm" | "cool" | "dark" | "teal";
      title?: string;
      text: string;
      subtext?: string;
    }
  | {
      type: "table";
      headers: string[];
      rows: Array<{ cells: string[]; highlight?: boolean }>;
    }
  | {
      type: "flow";
      title: string;
      steps: string[];
      tone?: "navy" | "teal";
    }
  | {
      type: "flowCompare";
      heading: string;
      rows: Array<{ label: string; steps: string[]; tone: "navy" | "teal" }>;
    }
  | {
      type: "summaryGrid";
      cards: Array<{ label: string; value: string; featured?: boolean }>;
    }
  | {
      type: "quotes";
      items: Array<{ author: string; quote: string }>;
    };

export interface BookPageData {
  pageNumber: number;
  runningHeader: string;
  blocks: BookBlock[];
}

export interface BookUiLabels {
  previous: string;
  next: string;
  pageLabel: string;
  ofLabel: string;
  languageLabel: string;
  swipeHint: string;
  translating: string;
}

const BOOK_UI_MAP: Record<BookLangCode, BookUiLabels> = {
  hi: {
    previous: "पिछला पन्ना",
    next: "अगला पन्ना",
    pageLabel: "पन्ना",
    ofLabel: "में से",
    languageLabel: "भाषा चुनें",
    swipeHint: "असली किताब की तरह उंगली से स्लाइड करें या बटन दबाएँ",
    translating: "अनुवाद हो रहा है...",
  },
  en: {
    previous: "Previous Page",
    next: "Next Page",
    pageLabel: "Page",
    ofLabel: "of",
    languageLabel: "Language",
    swipeHint: "Swipe with finger or tap page edges / buttons to turn pages",
    translating: "Translating page...",
  },
  hinglish: {
    previous: "Pichla Page",
    next: "Agla Page",
    pageLabel: "Page",
    ofLabel: "of",
    languageLabel: "Language Badlein",
    swipeHint: "Asli book ki tarah swipe karein ya corner/button dabaye",
    translating: "Translate ho raha hai...",
  },
  mr: {
    previous: "मागील पान",
    next: "पुढील पान",
    pageLabel: "पान",
    ofLabel: "पैकी",
    languageLabel: "भाषा निवडा",
    swipeHint: "पुस्तकाप्रमाणे बोटाने पान उलटा किंवा बटण दाबा",
    translating: "भाषांतर सुरू आहे...",
  },
  gu: {
    previous: "પાછલું પાનું",
    next: "આગલું પાનું",
    pageLabel: "પાનું",
    ofLabel: "માંથી",
    languageLabel: "ભાષા બદલો",
    swipeHint: "અસલ પુસ્તકની જેમ આંગળીથી પાનું ફેરવો અથવા બટન દબાવો",
    translating: "ભાષાંતર થઈ રહ્યું છે...",
  },
  ta: {
    previous: "முந்தைய பக்கம்",
    next: "அடுத்த பக்கம்",
    pageLabel: "பக்கம்",
    ofLabel: "/",
    languageLabel: "மொழி",
    swipeHint: "விரலால் ஸ்வைப் செய்யவும் அல்லது பொத்தானை அழுத்தவும்",
    translating: "மொழிபெயர்க்கிறது...",
  },
  te: {
    previous: "మునుపటి పేజీ",
    next: "తర్వాతి పేజీ",
    pageLabel: "పేజీ",
    ofLabel: "/",
    languageLabel: "భాష",
    swipeHint: "వేలితో స్వైప్ చేయండి లేదా బటన్ నొక్కండి",
    translating: "అనువదిస్తోంది...",
  },
  bn: {
    previous: "আগের পাতা",
    next: "পরের পাতা",
    pageLabel: "পাতা",
    ofLabel: "/",
    languageLabel: "ভাষা",
    swipeHint: "আসল বইয়ের মতো সোয়াইপ করুন বা বোতাম চাপুন",
    translating: "অনুবাদ হচ্ছে...",
  },
  kn: {
    previous: "ಹಿಂದಿನ ಪುಟ",
    next: "ಮುಂದಿನ ಪುಟ",
    pageLabel: "ಪುಟ",
    ofLabel: "/",
    languageLabel: "ಭಾಷೆ",
    swipeHint: "ಬೆರಳಿನಿಂದ ಸ್ವೈಪ್ ಮಾಡಿ ಅಥವಾ ಬಟನ್ ಒತ್ತಿ",
    translating: "ಅನುವಾದಿಸಲಾಗುತ್ತಿದೆ...",
  },
  pa: {
    previous: "ਪਿਛਲਾ ਪੰਨਾ",
    next: "ਅਗਲਾ ਪੰਨਾ",
    pageLabel: "ਪੰਨਾ",
    ofLabel: "/",
    languageLabel: "ਭਾਸ਼ਾ",
    swipeHint: "ਉਂਗਲ ਨਾਲ ਸਵਾਈਪ ਕਰੋ ਜਾਂ ਬਟਨ ਦਬਾਓ",
    translating: "ਅਨੁਵਾਦ ਹੋ ਰਿਹਾ ਹੈ...",
  },
  ml: {
    previous: "മുൻ പേജ്",
    next: "അടുത്ത പേജ്",
    pageLabel: "പേജ്",
    ofLabel: "/",
    languageLabel: "ഭാഷ",
    swipeHint: "വിരൽ കൊണ്ട് സ്വൈപ്പ് ചെയ്യുക അല്ലെങ്കിൽ ബട്ടൺ അമർത്തുക",
    translating: "പരിഭാഷപ്പെടുത്തുന്നു...",
  },
  ur: {
    previous: "پچھلا صفحہ",
    next: "اگلا صفحہ",
    pageLabel: "صفحہ",
    ofLabel: "/",
    languageLabel: "زبان",
    swipeHint: "صفحہ پلٹنے کے لیے سوائپ کریں یا بٹن دبائیں",
    translating: "ترجمہ ہو رہا ہے...",
  },
};

export function getBookUiLabels(lang: string): BookUiLabels {
  return BOOK_UI_MAP[lang as BookLangCode] || BOOK_UI_MAP.en;
}
