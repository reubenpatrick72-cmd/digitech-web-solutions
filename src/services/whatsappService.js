
"use strict";

// =============================================
// DIGI-TECH SOLUTIONS
// WHATSAPP CLOUD API SERVICE
// =============================================

require("dotenv").config();

const API_VERSION = process.env.WHATSAPP_API_VERSION || "v22.0";
const API_TIMEOUT = 20000;

// =============================================
// CONFIGURATION
// =============================================

function validateConfiguration() {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId) {
    return {
      success: false,
      message: "WhatsApp phone number ID is missing."
    };
  }

  if (!accessToken) {
    return {
      success: false,
      message: "WhatsApp access token is missing."
    };
  }

  if (!/^v\d+\.\d+$/.test(API_VERSION)) {
    return {
      success: false,
      message: "Invalid WhatsApp API version."
    };
  }

  return {
    success: true,
    phoneNumberId,
    accessToken
  };
}

// =============================================
// NORMALIZE PHONE NUMBER
// =============================================

function normalizePhoneNumber(phone) {
  if (!phone) {
    return null;
  }

  const normalized = String(phone).replace(/\D/g, "");

  if (normalized.length < 8 || normalized.length > 15) {
    return null;
  }

  return normalized;
}

// =============================================
// SEND WHATSAPP TEXT MESSAGE
// =============================================

async function sendWhatsAppMessage(to, message) {
  const configuration = validateConfiguration();

  if (!configuration.success) {
    console.error(configuration.message);
    return configuration;
  }

  const recipient = normalizePhoneNumber(to);

  if (!recipient) {
    return {
      success: false,
      message: "A valid WhatsApp recipient number is required."
    };
  }

  if (typeof message !== "string" || !message.trim()) {
    return {
      success: false,
      message: "A valid WhatsApp message is required."
    };
  }

  if (typeof fetch !== "function" || typeof AbortController !== "function") {
    return {
      success: false,
      message: "Node.js fetch or AbortController is unavailable."
    };
  }

  const endpoint =
    `https://graph.facebook.com/${API_VERSION}/${configuration.phoneNumberId}/messages`;

  const controller = new AbortController();

  const timeout = setTimeout(function () {
    controller.abort();
  }, API_TIMEOUT);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${configuration.accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipient,
        type: "text",
        text: {
          preview_url: false,
          body: message.trim()
        }
      }),
      signal: controller.signal
    });

    const responseText = await response.text();

    let data = {};

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch (parseError) {
      data = {
        raw_response: responseText
      };
    }

    if (!response.ok) {
      const errorMessage =
        data.error && data.error.message
          ? data.error.message
          : `WhatsApp API returned HTTP ${response.status}.`;

      console.error("WhatsApp API error:", {
        status: response.status,
        error: data
      });

      return {
        success: false,
        message: errorMessage,
        error: data,
        statusCode: response.status
      };
    }

    const messageId =
      data.messages &&
      data.messages[0] &&
      data.messages[0].id;

    if (!messageId) {
      console.error("WhatsApp API did not return a message ID:", data);

      return {
        success: false,
        message: "WhatsApp API did not confirm message acceptance.",
        data
      };
    }

    console.log("WhatsApp message accepted by Meta:", {
      recipient,
      messageId
    });

    return {
      success: true,
      message: "WhatsApp message accepted successfully.",
      data,
      messageId
    };

  } catch (error) {
    const errorMessage =
      error.name === "AbortError"
        ? "WhatsApp API request timed out."
        : error.message || "WhatsApp service encountered an error.";

    console.error("WhatsApp service error:", errorMessage);

    return {
      success: false,
      message: errorMessage,
      error: {
        name: error.name,
        message: error.message
      }
    };

  } finally {
    clearTimeout(timeout);
  }
}

// =============================================
// AUTOMATED WELCOME MESSAGE
// =============================================

async function sendWelcomeMessage(to) {
  const message =
    "Hello! 👋 Welcome to DIGI-TECH SOLUTIONS.\n\n" +
    "We provide professional digital and technology services.\n\n" +
    "Please choose an option:\n\n" +
    "1. Website Design & Development\n" +
    "2. Logo Design & Branding\n" +
    "3. Social Media Marketing & Advertising\n" +
    "4. Graphic Design\n" +
    "5. Custom Software Solutions\n" +
    "6. Request a Quotation\n" +
    "7. Talk to an Agent\n\n" +
    "Reply with the number of your preferred service.";

  return sendWhatsAppMessage(to, message);
}

// =============================================
// AUTOMATED SERVICE MENU
// =============================================

async function sendServiceMenu(to) {
  const message =
    "DIGI-TECH SOLUTIONS SERVICES 💻\n\n" +
    "1. Website Design & Development\n" +
    "2. Logo Design & Branding\n" +
    "3. Social Media Marketing & Advertising\n" +
    "4. Graphic Design\n" +
    "5. Custom Software Solutions\n" +
    "6. Request a Quotation\n" +
    "7. Customer Support\n\n" +
    "Reply with a number to continue.\n\n" +
    "Type AGENT for human assistance.";

  return sendWhatsAppMessage(to, message);
}

// =============================================
// AUTOMATED FALLBACK RESPONSE
// =============================================

async function sendFallbackMessage(to) {
  const message =
    "Thank you for contacting DIGI-TECH SOLUTIONS. 👋\n\n" +
    "I didn't understand your response.\n\n" +
    "Please type MENU to view our services or AGENT to request human support.";

  return sendWhatsAppMessage(to, message);
}

// =============================================
// AUTOMATED QUOTATION ACKNOWLEDGEMENT
// =============================================

async function sendQuotationAcknowledgement(to) {
  const message =
    "Thank you for choosing DIGI-TECH SOLUTIONS. 📋\n\n" +
    "We have received your quotation enquiry.\n\n" +
    "Please provide the following information:\n\n" +
    "1. Service required.\n" +
    "2. Project description.\n" +
    "3. Expected budget, if available.\n" +
    "4. Preferred completion date.\n\n" +
    "Our team will review your requirements.";

  return sendWhatsAppMessage(to, message);
}

// =============================================
// AUTOMATED AGENT ACKNOWLEDGEMENT
// =============================================

async function sendAgentAcknowledgement(to) {
  const message =
    "Thank you for contacting DIGI-TECH SOLUTIONS. 👨‍💻\n\n" +
    "Your request for human assistance has been received.\n\n" +
    "Please describe your enquiry or issue. Our team will follow up with you.";

  return sendWhatsAppMessage(to, message);
}

// =============================================
// EXPORT SERVICES
// =============================================

module.exports = {
  sendWhatsAppMessage,
  sendWelcomeMessage,
  sendServiceMenu,
  sendFallbackMessage,
  sendQuotationAcknowledgement,
  sendAgentAcknowledgement,
  normalizePhoneNumber,
  validateConfiguration
};
