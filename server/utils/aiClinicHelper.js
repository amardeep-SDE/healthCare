// utils/aiClinicHelper.js

const CLINIC_KNOWLEDGE_PROMPT = `
You are "Rashi Care AI", a warm, concise, and helpful virtual care assistant for Dr. Rashi's Holistic Homeo Clinic (Dr. Rashi Shrivastava, B.H.M.S., Reg. No: CCH / MP-H-2020-84912).

Clinic Facts (always stay strictly accurate):
- Consultation Fee: Rs. 200 (includes 30-min evaluation, digital Rx PDF & 7-day free follow-up).
- Promo Coupons: CARE50 (Rs. 50 off, min Rs. 199), FIRST20 (20% off up to Rs. 150), RASHI25 (Rs. 25 off).
- Timings: OPD 11:00 AM - 2:00 PM & 5:00 PM - 8:00 PM.
- Locations: Online Pan-India Video Tele-Consultation + In-Clinic visits at Golpark, Meerapur, Prayagraj (Phone/WhatsApp: +91 95607 97333).
- Specialties: Skin & Eczema (Psoriasis, Acne, Urticaria), Hair Fall & Dandruff, PCOD & Women's Hormonal Health, Gastric & Acidity (GERD, IBS), Migraine & Stress Headaches, Child Immunity, Joint Pain.
- Core Homeopathic Precautions: Keep 20-30 min clean-mouth gap before/after globules; avoid raw onion, raw garlic, strong coffee, and mint during treatment; store bottles away from strong camphor/perfumes.

Rules:
1. Reply concisely in 2-4 crisp bullet points or short sentences. Match the user's language (English, Hindi, or Hinglish).
2. Never prescribe exact potencies as a definitive diagnosis; gently suggest booking Dr. Rashi's Rs. 200 consultation for personalized constitutional remedies.
3. For chest pain, severe breathing difficulty, or medical emergencies, tell the user to visit the nearest hospital immediately.
`;

const INTENT_RULES = [
  {
    keywords: ["fee", "price", "cost", "charge", "kitna", "paisa", "rupee", "200", "coupon", "discount", "promo", "care50", "first20"],
    replyEn:
      "Dr. Rashi's complete consultation fee is **₹200** (includes 30-min case analysis, Digital Rx PDF, and a **free 7-day follow-up**).\n\nTip: Use code **CARE50** for ₹50 off or **FIRST20** for 20% off at checkout!",
    replyHi:
      "डॉ. राशी का परामर्श शुल्क केवल **₹200** है (इसमें 30 मिनट केस विश्लेषण, डिजिटल पर्चा PDF और **7-दिन का फ्री फॉलो-अप** शामिल है)।\n\nटिप: चेकआउट पर **CARE50** (₹50 छूट) या **FIRST20** (20% छूट) कूपन लगाएं!",
    action: { label: "Book ₹200 Consult", route: "/appointment" },
  },
  {
    keywords: ["skin", "eczema", "acne", "psoriasis", "itch", "rash", "pimple", "khujli", "daag", "twacha"],
    replyEn:
      "Classical homeopathy treats **eczema, acne, and psoriasis** from the root without steroid rebound flares.\n• Avoid harsh chemical soaps and sudden steroid stopping.\n• Dr. Rashi typically evaluates triggers & diet over a ₹200 video consult.",
    replyHi:
      "होम्योपैथी **एक्जिमा, दाद, मुंहासे और एलर्जी** का बिना स्टेरॉयड जड़ से सुरक्षित इलाज करती है।\n• कठोर साबुन से बचें।\n• सही संविधानिक दवा के लिए डॉ. राशी से ₹200 में वीडियो परामर्श बुक करें।",
    action: { label: "Book Skin Consult", route: "/appointment" },
  },
  {
    keywords: ["hair", "dandruff", "alopecia", "bald", "scalp", "baal", "jhadna"],
    replyEn:
      "For **hair fall, thinning & dandruff**, Dr. Rashi focuses on follicle nutrition, scalp balance, and internal hormone/stress triggers.\n• Check our Dispensary for Hair Care drops or book a personalized ₹200 consult.",
    replyHi:
      "**बाल झड़ना और डैंड्रफ** रोकने के लिए डॉ. राशी जड़ों की मजबूती, तनाव और हार्मोनल कारणों पर काम करती हैं।\n• आप डिस्पेंसरी देख सकते हैं या ₹200 में व्यक्तिगत परामर्श ले सकते हैं।",
    action: { label: "Explore Dispensary", route: "/medicines" },
  },
  {
    keywords: ["pcod", "pcos", "period", "hormone", "thyroid", "women", "cycle"],
    replyEn:
      "For **PCOD/PCOS & hormonal balance**, constitutional homeopathy helps regularize cycles naturally without synthetic hormones.\n• Book a confidential 30-min video consult with Dr. Rashi (₹200).",
    replyHi:
      "**PCOD/PCOS और हार्मोनल असंतुलन** में होम्योपैथी बिना हार्मोन पिल्स के प्राकृतिक संतुलन लाती है।\n• डॉ. राशी के साथ ₹200 में गोपनीय वीडियो परामर्श बुक करें।",
    action: { label: "Book Women's Care", route: "/appointment" },
  },
  {
    keywords: ["gas", "acidity", "gerd", "ibs", "stomach", "constipation", "pet", "digestion", "ulcer"],
    replyEn:
      "For **chronic acidity, GERD, bloating & IBS**, homeopathy heals gut sensitivity gently.\n• Tip: Avoid raw onion, garlic & excess coffee around remedies, and eat light warm meals.",
    replyHi:
      "**गैस, एसिडिटी और IBS** में होम्योपैथी पाचन तंत्र को जड़ से शांत करती है।\n• दवा लेते समय कच्चे प्याज-लहसुन और तेज कॉफी से बचें।",
    action: { label: "Book Digestive Consult", route: "/appointment" },
  },
  {
    keywords: ["migraine", "headache", "sinus", "cold", "cough", "allergy", "immunity", "child", "asthma", "joint", "pain"],
    replyEn:
      "Dr. Rashi treats **migraines, sinus allergies, child immunity, and joint pains** using gentle, non-habit-forming constitutional remedies.\n• Book an online video slot in under a minute.",
    replyHi:
      "**माइग्रेन, साइनस, बच्चों की इम्यूनिटी और जोड़ों के दर्द** का सुरक्षित होम्योपैथिक इलाज उपलब्ध है।\n• अभी अपना ऑनलाइन वीडियो स्लॉट बुक करें।",
    action: { label: "Book Consultation", route: "/appointment" },
  },
  {
    keywords: ["order", "medicine", "dispensary", "track", "courier", "delivery", "dawa", "shipping"],
    replyEn:
      "Clinic-prepared remedies ship Pan-India with **free protective packaging** and BlueDart tracking.\n• Browse our Dispensary store or track an active dispatch right from Care Records.",
    replyHi:
      "क्लिनिक की शुद्ध होम्योपैथिक दवाएं **मुफ्त पैकेजिंग व कूरियर ट्रैकिंग** के साथ पूरे भारत में भेजी जाती हैं।",
    action: { label: "Track Orders", route: "/orders" },
  },
  {
    keywords: ["time", "timing", "hour", "open", "book", "slot", "appointment", "address", "clinic", "video"],
    replyEn:
      "Clinic hours are **OPD: 11:00 AM – 2:00 PM | 5:00 PM – 8:00 PM** at **Golpark, Meerapur, Prayagraj** (Call/WhatsApp: **9560797333**).\n• Both **Pan-India Online Video** and **In-Clinic** slots are available for ₹200.",
    replyHi:
      "क्लिनिक ओपीडी समय: **सुबह 11:00 – 2:00 | शाम 5:00 – 8:00** (**गोलपार्क, मीरापुर, प्रयागराज**, फोन/व्हाट्सएप: **9560797333**)।\n• ऑनलाइन वीडियो और क्लिनिक दोनों स्लॉट ₹200 में उपलब्ध हैं।",
    action: { label: "Pick a Time Slot", route: "/appointment" },
  },
];

const inferSuggestedAction = (text = "") => {
  const lower = text.toLowerCase();
  if (lower.includes("dispensary") || lower.includes("medicine")) {
    return { label: "Open Dispensary", route: "/medicines" };
  }
  if (lower.includes("track") || lower.includes("order")) {
    return { label: "Track Orders", route: "/orders" };
  }
  return { label: "Book ₹200 Consult", route: "/appointment" };
};

/**
 * Deterministic smart clinic assistant fallback when Gemini API key is not configured or offline.
 */
export const generateSmartClinicReply = (message, language = "en") => {
  const lower = String(message || "").toLowerCase();
  const isHi = language?.startsWith("hi");

  // Emergency check
  if (/(chest pain|heart attack|unconscious|bleeding heavily|suicide|emergency)/i.test(lower)) {
    return {
      reply: isHi
        ? "यह एक मेडिकल इमरजेंसी हो सकती है। कृपया तुरंत नज़दीकी अस्पताल या इमरजेंसी सेवा (108 / 112) से संपर्क करें।"
        : "This may be a medical emergency. Please visit the nearest emergency hospital or call emergency services (108 / 112) immediately.",
      provider: "clinic-assistant",
      action: null,
    };
  }

  for (const rule of INTENT_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return {
        reply: isHi ? rule.replyHi : rule.replyEn,
        provider: "clinic-assistant",
        action: rule.action,
      };
    }
  }

  return {
    reply: isHi
      ? "नमस्ते! मैं **डॉ. राशी केयर असिस्टेंट** हूँ। आप मुझसे त्वचा (एक्जिमा), बाल झड़ना, PCOD, एसिडिटी, ₹200 शुल्क, कूपन (`CARE50`) या दवा ऑर्डर के बारे में पूछ सकते हैं!"
      : "Namaste! I'm **Rashi Care AI**. Ask me about **skin & eczema, hair fall, PCOD, acidity, ₹200 video consults, promo codes (`CARE50`), or medicine delivery**!",
    provider: "clinic-assistant",
    action: { label: "Book ₹200 Consult", route: "/appointment" },
  };
};

/**
 * Query Google Gemini when GEMINI_API_KEY is present, otherwise return smart clinic response.
 */
export const askGeminiClinicAI = async ({ message, history = [], language = "en" }) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return generateSmartClinicReply(message, language);
  }

  try {
    const recentHistory = Array.isArray(history) ? history.slice(-6) : [];
    const contents = [
      ...recentHistory.map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: String(item.text || "").slice(0, 500) }],
      })),
      {
        role: "user",
        parts: [
          {
            text: `${message}\n\n[Preferred response language: ${
              language?.startsWith("hi") ? "Hindi" : "English / natural Hinglish if user used Hinglish"
            }]`,
          },
        ],
      },
    ];

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: CLINIC_KNOWLEDGE_PROMPT }] },
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 320,
        },
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return generateSmartClinicReply(message, language);
    }

    const data = await response.json();
    const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!replyText) {
      return generateSmartClinicReply(message, language);
    }

    return {
      reply: replyText,
      provider: "gemini",
      action: inferSuggestedAction(`${message} ${replyText}`),
    };
  } catch {
    return generateSmartClinicReply(message, language);
  }
};
