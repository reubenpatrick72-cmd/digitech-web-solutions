
"use strict";

// =============================================
// DIGI-TECH SOLUTIONS
// LEO - WHATSAPP CONVERSATION ENGINE
// =============================================

const business = require("../config/services");
const { detectLanguage } = require("../services/languageService");

const ASSISTANT_NAME = "LEO";

// =============================================
// RESPONSE TEMPLATES
// =============================================

const replies = {
  en: {
    welcome: `Hello! 👋 I'm ${ASSISTANT_NAME} from ${business.name}.

${business.tagline}

How can I help you today?

1. Website Design & Development
2. Logo & Branding
3. Social Media Marketing
4. Graphic Design
5. Custom Software Solutions
6. Talk to a human.

Type QUOTE to request a quotation.`,

    quote:
      "I'd be happy to help you request a quotation! 📋\n\n" +
      "Please share your name and the service you're interested in.\n\n" +
      "You can also describe your project requirements.",

    human:
      "Certainly! 😊 Your request for human assistance has been received.\n\n" +
      `Our support contact is ${business.contact.support}.\n\n` +
      "You can also reach us through our website:\n" +
      business.website,

    unclear:
      "I'm here to help! 😊\n\n" +
      "Please tell me which digital service you're interested in, or type MENU to view our services.\n\n" +
      "Type QUOTE for a quotation or HUMAN for personal assistance.",

    thanks:
      "You're welcome! 😊 Thank you for considering DIGI-TECH SOLUTIONS.\n\n" +
      "We're happy to help you turn your ideas into powerful digital experiences.",

    contact:
      `You can reach ${business.name} through:\n\n` +
      `Website: ${business.website}\n` +
      `Support: ${business.contact.support}`,

    serviceSelected:
      "Thank you for your interest in our services! 😊",

    quotationReceived:
      "Thank you! Your quotation enquiry has been received.\n\n" +
      "Our team will review your requirements and get back to you."
  },

  sw: {
    welcome: `Habari! 👋 Mimi ni ${ASSISTANT_NAME} kutoka ${business.name}.

${business.tagline}

Naweza kukusaidia vipi leo?

1. Kutengeneza Website
2. Logo na Branding
3. Social Media Marketing
4. Graphic Design
5. Custom Software Solutions
6. Zungumza na mtu.

Andika QUOTE kuomba makadirio ya bei.`,

    quote:
      "Ningependa kukusaidia kupata makadirio ya bei! 📋\n\n" +
      "Tafadhali tuma jina lako na huduma unayohitaji.\n\n" +
      "Unaweza pia kuelezea mahitaji ya mradi wako.",

    human:
      "Sawa! 😊 Ombi lako la kuzungumza na mtu limepokelewa.\n\n" +
      `Unaweza kuwasiliana na ${business.contact.support}.\n\n` +
      "Pia tembelea tovuti yetu:\n" +
      business.website,

    unclear:
      "Niko hapa kukusaidia! 😊\n\n" +
      "Tafadhali chagua huduma kutoka kwenye orodha au niambie huduma unayohitaji.\n\n" +
      "Andika MENU kuona huduma, QUOTE kuomba bei au HUMAN kuzungumza na mtu.",

    thanks:
      "Karibu sana! 😊 Asante kwa kuzingatia DIGI-TECH SOLUTIONS.\n\n" +
      "Tuko tayari kukusaidia kubadilisha mawazo yako kuwa suluhisho bora za kidijitali.",

    contact:
      `Unaweza kuwasiliana na ${business.name} kupitia:\n\n` +
      `Tovuti: ${business.website}\n` +
      `Msaada: ${business.contact.support}`,

    serviceSelected:
      "Asante kwa kuvutiwa na huduma zetu! 😊",

    quotationReceived:
      "Asante! Ombi lako la makadirio ya bei limepokelewa.\n\n" +
      "Timu yetu itapitia mahitaji yako na kuwasiliana nawe."
  }
};

// =============================================
// SERVICE ALIASES
// =============================================

const serviceAliases = {
  1: [
    "website",
    "web design",
    "website design",
    "web development",
    "website development",
    "web developer",
    "kutengeneza website",
    "kutengeneza tovuti",
    "tovuti",
    "website creation"
  ],

  2: [
    "logo",
    "branding",
    "logo design",
    "logo and branding",
    "logo branding",
    "brand identity",
    "business logo",
    "kutengeneza logo"
  ],

  3: [
    "social media",
    "social media marketing",
    "social media ads",
    "digital marketing",
    "advertising",
    "online marketing",
    "marketing",
    "facebook ads",
    "instagram marketing",
    "social media management"
  ],

  4: [
    "graphic design",
    "graphics",
    "poster design",
    "flyer design",
    "banner design",
    "posters",
    "flyers",
    "brochure design",
    "business card design"
  ],

  5: [
    "software",
    "custom software",
    "software development",
    "system development",
    "management system",
    "custom system",
    "application development",
    "app development",
    "business system",
    "school management system",
    "inventory system",
    "pos system"
  ]
};

// =============================================
// NORMALIZE CUSTOMER MESSAGE
// =============================================

function normalizeMessage(message) {
  if (typeof message !== "string") {
    return "";
  }

  return message
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// =============================================
// CHECK WHETHER MESSAGE CONTAINS A PHRASE
// =============================================

function containsPhrase(text, phrase) {
  const normalizedText = normalizeMessage(text);
  const normalizedPhrase = normalizeMessage(phrase);

  if (!normalizedText || !normalizedPhrase) {
    return false;
  }

  return (` ${normalizedText} `).includes(
    ` ${normalizedPhrase} `
  );
}

// =============================================
// DETECT CUSTOMER INTENT
// =============================================

function detectIntent(text) {
  const message = normalizeMessage(text);

  if (!message) {
    return "empty";
  }

  // Exact greetings only.
  // This prevents "hello, I need a website"
  // from being treated as just a greeting.

  if (
    /^(hi|hello|hey|habari|mambo|niaje|sasa|good morning|good afternoon|good evening)$/.test(message)
  ) {
    return "greeting";
  }

  if (
    /^(thanks|thank you|thank you very much|asante|shukran|asante sana)$/.test(message)
  ) {
    return "thanks";
  }

  if (
    /^(menu|services|help|start|options|orodha|huduma)$/.test(message)
  ) {
    return "menu";
  }

  if (
    /^(human|person|agent|support|customer care|talk to a human|speak to someone|talk to someone|reuben|mtu|ongea na mtu|zungumza na mtu|nataka kuongea na mtu)$/.test(message)
  ) {
    return "human";
  }

  if (
    /^(contact|contact us|contact details|mawasiliano|wasiliana nasi)$/.test(message)
  ) {
    return "contact";
  }

  if (
    /\b(quote|quotation|estimate|request quote|request quotation|bei|gharama|price|cost|how much|how much does|budget|makadirio)\b/.test(message)
  ) {
    return "quotation";
  }

  return "service_or_unknown";
}

// =============================================
// FIND SELECTED BUSINESS SERVICE
// =============================================

function findSelectedService(text) {
  const message = normalizeMessage(text);

  if (!message) {
    return null;
  }

  const services = Array.isArray(business.services)
    ? business.services
    : [];

  // Match numbered service selections.

  if (/^[1-5]$/.test(message)) {
    return services.find(service =>
      Number(service.id) === Number(message)
    ) || null;
  }

  // Match service names and aliases.

  return services.find(service => {
    const serviceName = normalizeMessage(service.name);

    if (
      serviceName &&
      containsPhrase(message, serviceName)
    ) {
      return true;
    }

    const aliases = serviceAliases[service.id] || [];

    return aliases.some(alias =>
      containsPhrase(message, alias)
    );
  }) || null;
}

// =============================================
// BUILD SERVICE RESPONSE
// =============================================

function buildServiceResponse(service, language) {
  const response = replies[language] || replies.en;

  const description = service.description || "";

  const priceNote = service.priceNote ||
    (
      language === "sw"
        ? "Wasiliana nasi ili kupata makadirio ya bei."
        : "Contact us to request a quotation."
    );

  let reply;

  if (language === "sw") {
    reply =
      `Asante kwa kuhitaji huduma ya ${service.name}. 😊\n\n` +
      `${description}\n\n` +
      `${priceNote}\n\n` +
      "Tafadhali eleza zaidi kuhusu mradi wako ili tuweze kukusaidia.";
  } else {
    reply =
      `Thank you for your interest in ${service.name}. 😊\n\n` +
      `${description}\n\n` +
      `${priceNote}\n\n` +
      "Please tell us more about your project so we can assist you.";
  }

  return {
    reply,
    language,
    intent: "service_selected",
    selectedService: service.name,
    serviceId: service.id
  };
}

// =============================================
// BUILD SERVICE QUOTATION RESPONSE
// =============================================

function buildServiceQuotationResponse(service, language) {
  const response = replies[language] || replies.en;

  if (language === "sw") {
    return {
      reply:
        `Asante kwa kuomba makadirio ya bei ya ${service.name}. 📋\n\n` +
        "Tafadhali tuma taarifa zifuatazo:\n\n" +
        "1. Jina lako.\n" +
        "2. Maelezo ya mradi wako.\n" +
        "3. Mahitaji muhimu ya mradi.\n" +
        "4. Bajeti yako unayokadiria, ikiwa unayo.\n\n" +
        "Timu yetu itapitia maelezo yako na kuwasiliana nawe.",

      language,
      intent: "quotation",
      selectedService: service.name,
      serviceId: service.id,
      quotationRequested: true
    };
  }

  return {
    reply:
      `Thank you for requesting a quotation for ${service.name}. 📋\n\n` +
      "Please share the following information:\n\n" +
      "1. Your name.\n" +
      "2. A description of your project.\n" +
      "3. Your main project requirements.\n" +
      "4. Your estimated budget, if available.\n\n" +
      "Our team will review your information and get back to you.",

    language,
    intent: "quotation",
    selectedService: service.name,
    serviceId: service.id,
    quotationRequested: true
  };
}

// =============================================
// MAIN CONVERSATION ENGINE
// =============================================

function getConversationReply(message, previousLanguage = null) {
  const text = normalizeMessage(message);

  // ---------------------------------------------
  // DETECT LANGUAGE
  // ---------------------------------------------

  let language = "en";

  try {
    language = detectLanguage(
      typeof message === "string" ? message : "",
      previousLanguage
    );
  } catch (error) {
    console.error(
      "Language detection error:",
      error.message
    );
  }

  if (!replies[language]) {
    language = "en";
  }

  const response = replies[language];

  // ---------------------------------------------
  // EMPTY MESSAGE
  // ---------------------------------------------

  if (!text) {
    return {
      reply: response.welcome,
      language,
      intent: "welcome"
    };
  }

  // ---------------------------------------------
  // DETECT INTENT AND SERVICE
  // ---------------------------------------------

  const intent = detectIntent(text);

  // Match the service before handling quotations.
  // This allows messages such as:
  // "How much does website development cost?"

  const selectedService = findSelectedService(text);

  // ---------------------------------------------
  // GREETING
  // ---------------------------------------------

  if (intent === "greeting") {
    return {
      reply: response.welcome,
      language,
      intent: "welcome"
    };
  }

  // ---------------------------------------------
  // THANK YOU
  // ---------------------------------------------

  if (intent === "thanks") {
    return {
      reply: response.thanks,
      language,
      intent: "thanks"
    };
  }

  // ---------------------------------------------
  // MENU REQUEST
  // ---------------------------------------------

  if (intent === "menu") {
    return {
      reply: response.welcome,
      language,
      intent: "menu"
    };
  }

  // ---------------------------------------------
  // HUMAN HANDOVER
  // ---------------------------------------------

  if (intent === "human") {
    return {
      reply: response.human,
      language,
      intent: "human",
      handoverRequested: true
    };
  }

  // ---------------------------------------------
  // CONTACT INFORMATION
  // ---------------------------------------------

  if (intent === "contact") {
    return {
      reply: response.contact,
      language,
      intent: "contact"
    };
  }

  // ---------------------------------------------
  // QUOTATION REQUEST
  // ---------------------------------------------

  if (intent === "quotation") {
    if (selectedService) {
      return buildServiceQuotationResponse(
        selectedService,
        language
      );
    }

    return {
      reply: response.quote,
      language,
      intent: "quotation",
      quotationRequested: true
    };
  }

  // ---------------------------------------------
  // SERVICE SELECTION
  // ---------------------------------------------

  if (selectedService) {
    return buildServiceResponse(
      selectedService,
      language
    );
  }

  // ---------------------------------------------
  // UNKNOWN MESSAGE
  // ---------------------------------------------

  return {
    reply: response.unclear,
    language,
    intent: "unknown"
  };
}

// =============================================
// EXPORT CONVERSATION ENGINE
// =============================================

module.exports = {
  getConversationReply,
  detectIntent,
  findSelectedService,
  normalizeMessage,
  buildServiceResponse,
  buildServiceQuotationResponse
};
