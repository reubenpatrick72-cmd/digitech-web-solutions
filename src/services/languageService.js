
"use strict";

// =============================================
// DIGI-TECH SOLUTIONS
// LEO - LANGUAGE DETECTION SERVICE
// =============================================

// =============================================
// SWAHILI VOCABULARY
// =============================================

const swahiliWords = [
  "habari",
  "hujambo",
  "mambo",
  "poa",
  "sawa",
  "asante",
  "tafadhali",
  "karibu",
  "ndiyo",
  "hapana",
  "nataka",
  "nahitaji",
  "bei",
  "pesa",
  "gharama",
  "tengeneza",
  "biashara",
  "huduma",
  "nisaidie",
  "naomba",
  "uko",
  "unafanya",
  "vipi",
  "shikamoo",
  "kesho",
  "leo",
  "jana",
  "kwanini",
  "aje",
  "niaje",
  "nipee",
  "unauza",
  "nina",
  "yangu",
  "yako",
  "tunataka",
  "tunaomba",
  "ninahitaji",
  "nataka",
  "ufanye",
  "fanya",
  "nifanyie",
  "bei gani",
  "ni kiasi gani",
  "tovuti",
  "msaada",
  "zungumza",
  "mtu",
  "ndio",
  "sijui",
  "nimeelewa",
  "hapana",
  "asante sana",
  "habari yako",
  "uko aje",
  "unaweza",
  "tafadhali nisaidie"
];

// =============================================
// ENGLISH VOCABULARY
// =============================================

const englishWords = [
  "hello",
  "hi",
  "hey",
  "please",
  "thank",
  "thanks",
  "price",
  "cost",
  "website",
  "business",
  "services",
  "design",
  "logo",
  "marketing",
  "help",
  "need",
  "want",
  "how",
  "what",
  "where",
  "when",
  "quote",
  "quotation",
  "contact",
  "support",
  "portfolio",
  "available",
  "good",
  "morning",
  "afternoon",
  "evening",
  "can",
  "could",
  "would",
  "software",
  "development",
  "system",
  "application",
  "customer",
  "project",
  "service",
  "business",
  "thank you",
  "good morning",
  "good afternoon",
  "good evening",
  "talk",
  "human",
  "agent",
  "information",
  "request",
  "website development",
  "graphic design"
];

// =============================================
// NORMALIZE MESSAGE
// =============================================

function normalizeMessage(message) {
  if (typeof message !== "string") {
    return "";
  }

  return message
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

// =============================================
// COUNT VOCABULARY MATCHES
// =============================================

function countMatches(message, words) {
  const text = normalizeMessage(message);

  if (!text) {
    return 0;
  }

  return words.reduce((count, word) => {
    const escapedWord = word.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const pattern = new RegExp(
      `(?:^|[^a-z])${escapedWord}(?=$|[^a-z])`,
      "gi"
    );

    return count + (text.match(pattern) || []).length;
  }, 0);
}

// =============================================
// DETECT LANGUAGE
// =============================================

function detectLanguage(message, previousLanguage = null) {
  const text = normalizeMessage(message);

  if (!text) {
    return previousLanguage === "sw" ? "sw" : "en";
  }

  const swahiliScore = countMatches(
    text,
    swahiliWords
  );

  const englishScore = countMatches(
    text,
    englishWords
  );

  // Clear Swahili preference.
  if (swahiliScore > englishScore) {
    return "sw";
  }

  // Clear English preference.
  if (englishScore > swahiliScore) {
    return "en";
  }

  // Ambiguous messages retain the previous language.
  if (
    previousLanguage === "sw" ||
    previousLanguage === "en"
  ) {
    return previousLanguage;
  }

  return "en";
}

// =============================================
// GET LANGUAGE SCORES
// =============================================

function getLanguageScores(message) {
  return {
    sw: countMatches(message, swahiliWords),
    en: countMatches(message, englishWords)
  };
}

// =============================================
// EXPORT LANGUAGE SERVICE
// =============================================

module.exports = {
  detectLanguage,
  countMatches,
  normalizeMessage,
  getLanguageScores
};
