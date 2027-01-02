
"use strict";

// =============================================
// DIGI-TECH SOLUTIONS
// LEO WHATSAPP BOT
// POSTGRESQL CONVERSATION INTEGRATION
// =============================================

const express = require("express");
const router = express.Router();

const pool = require("../config/database");

const {
  sendWhatsAppMessage
} = require("../services/whatsappService");

const {
  getConversationReply
} = require("../bot/conversation");

const business = require("../config/services");

// =============================================
// META WEBHOOK VERIFICATION
// =============================================

router.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (
    mode === "subscribe" &&
    verifyToken &&
    token === verifyToken &&
    challenge
  ) {
    console.log("WhatsApp webhook verified.");

    return res.status(200).send(challenge);
  }

  console.error("WhatsApp webhook verification failed.");

  return res.sendStatus(403);
});

// =============================================
// EXTRACT MESSAGE TEXT
// =============================================

function extractMessageText(message) {
  if (!message) {
    return "";
  }

  if (message.text && message.text.body) {
    return message.text.body.trim();
  }

  if (message.interactive && message.interactive.button_reply) {
    const reply = message.interactive.button_reply;

    return String(reply.title || reply.id || "").trim();
  }

  if (message.interactive && message.interactive.list_reply) {
    const reply = message.interactive.list_reply;

    return String(reply.title || reply.id || "").trim();
  }

  if (message.button && message.button.text) {
    return message.button.text.trim();
  }

  return "";
}

// =============================================
// SAVE INCOMING MESSAGE
// =============================================

async function saveIncomingMessage(message) {
  if (!message || !message.from) {
    throw new Error("Invalid incoming WhatsApp message.");
  }

  if (!message.id) {
    throw new Error("Incoming WhatsApp message ID is missing.");
  }

  const result = await pool.query(
    `
    INSERT INTO public.whatsapp_messages (
      whatsapp_message_id,
      phone_number,
      direction,
      message_type,
      message_text,
      status,
      metadata
    )
    VALUES ($1, $2, 'incoming', $3, $4, 'received', $5)
    ON CONFLICT DO NOTHING
    RETURNING id;
    `,
    [
      message.id,
      message.from,
      message.type || "unknown",
      extractMessageText(message) || null,
      JSON.stringify(message)
    ]
  );

  return result.rowCount > 0;
}

// =============================================
// SEND AND SAVE BOT REPLY
// =============================================

async function sendAndSaveReply(
  to,
  messageText,
  sendMessage = sendWhatsAppMessage
) {
  let result;
  let status = "failed";
  let whatsappMessageId = null;
  let metadata = {};

  try {
    result = await sendMessage(to, messageText);

    if (result && result.success === true) {
      status = "sent";
    }

    whatsappMessageId =
      result && result.messageId
        ? result.messageId
        : result &&
          result.data &&
          result.data.messages &&
          result.data.messages[0]
          ? result.data.messages[0].id
          : null;

    const responseData =
      result && result.data
        ? result.data
        : result && result.error
          ? result.error
          : {};

    metadata =
      responseData &&
      typeof responseData === "object"
        ? responseData
        : {};

    if (status !== "sent") {
      metadata = {
        ...metadata,
        error:
          result && result.message
            ? result.message
            : "WhatsApp message delivery failed."
      };
    }

  } catch (error) {
    result = {
      success: false,
      message: error.message
    };

    metadata = {
      error: error.message
    };
  }

  // ---------------------------------------------
  // SAVE OUTGOING MESSAGE
  // ---------------------------------------------

  try {
    await pool.query(
      `
      INSERT INTO public.whatsapp_messages (
        whatsapp_message_id,
        phone_number,
        direction,
        message_type,
        message_text,
        status,
        metadata
      )
      VALUES ($1, $2, 'outgoing', 'text', $3, $4, $5)
      ON CONFLICT DO NOTHING;
      `,
      [
        whatsappMessageId,
        to,
        messageText,
        status,
        JSON.stringify(metadata)
      ]
    );

  } catch (error) {
    console.error(
      "Failed to save outgoing WhatsApp message:",
      error.message
    );
  }

  if (status !== "sent") {
    console.error(
      "WhatsApp reply failed:",
      result && result.message
        ? result.message
        : "Unknown sending error."
    );
  }

  return result;
}

// =============================================
// FIND OR CREATE CUSTOMER
// =============================================

async function getOrCreateCustomer(phoneNumber) {
  const result = await pool.query(
    `
    INSERT INTO public.whatsapp_customers (
      phone_number
    )
    VALUES ($1)

    ON CONFLICT (phone_number)
    DO UPDATE SET
      updated_at = NOW()

    RETURNING
      id,
      phone_number,
      customer_name,
      preferred_language,
      is_blocked;
    `,
    [phoneNumber]
  );

  return result.rows[0] || null;
}

// =============================================
// FIND OR CREATE CONVERSATION
// =============================================

async function getOrCreateConversation(customerId) {
  const result = await pool.query(
    `
    INSERT INTO public.whatsapp_conversations (
      customer_id
    )
    VALUES ($1)

    ON CONFLICT (customer_id)
    DO UPDATE SET
      updated_at = NOW()

    RETURNING *;
    `,
    [customerId]
  );

  return result.rows[0] || null;
}

// =============================================
// UPDATE CUSTOMER LANGUAGE
// =============================================

async function updateCustomerLanguage(customerId, language) {
  if (!["en", "sw"].includes(language)) {
    return;
  }

  await pool.query(
    `
    UPDATE public.whatsapp_customers
    SET
      preferred_language = $1,
      updated_at = NOW()
    WHERE id = $2;
    `,
    [language, customerId]
  );
}

// =============================================
// UPDATE CONVERSATION MEMORY
// =============================================

async function updateConversationMemory(
  conversationId,
  conversation
) {
  if (!conversationId || !conversation) {
    throw new Error("Conversation information is required.");
  }

  const intent = conversation.intent || "conversation";

  const selectedService =
    typeof conversation.selectedService === "string"
      ? conversation.selectedService
      : null;

  const serviceId = conversation.serviceId || null;

  const quotationRequested =
    Boolean(conversation.quotationRequested);

  const handoverRequested =
    Boolean(conversation.handoverRequested);

  const stage = handoverRequested
    ? "human_handover"
    : quotationRequested
      ? "quotation"
      : selectedService
        ? "service_selected"
        : intent;

  const memory = {
    lastIntent: intent,
    lastUpdated: new Date().toISOString()
  };

  if (selectedService) {
    memory.selectedService = selectedService;
  }

  if (serviceId) {
    memory.serviceId = serviceId;
  }

  if (conversation.language) {
    memory.language = conversation.language;
  }

  if (conversation.customerName) {
    memory.customerName = conversation.customerName;
  }

  if (conversation.projectDescription) {
    memory.projectDescription = conversation.projectDescription;
  }

  if (conversation.budget) {
    memory.budget = conversation.budget;
  }

  await pool.query(
    `
    UPDATE public.whatsapp_conversations
    SET
      conversation_stage = $1,

      selected_service_id =
        COALESCE($2, selected_service_id),

      selected_service_name =
        COALESCE($3, selected_service_name),

      quotation_requested =
        quotation_requested OR $4::boolean,

      handover_requested =
        handover_requested OR $5::boolean,

      conversation_data =
        COALESCE(conversation_data, '{}'::jsonb)
        || $6::jsonb,

      last_message_at = NOW(),
      updated_at = NOW()

    WHERE id = $7;
    `,
    [
      stage,
      serviceId,
      selectedService,
      quotationRequested,
      handoverRequested,
      JSON.stringify(memory),
      conversationId
    ]
  );
}

// =============================================
// UPDATE CONVERSATION ACTIVITY
// =============================================

async function updateConversationActivity(conversationId) {
  await pool.query(
    `
    UPDATE public.whatsapp_conversations
    SET
      last_message_at = NOW(),
      updated_at = NOW()
    WHERE id = $1;
    `,
    [conversationId]
  );
}

// =============================================
// NON-TEXT MESSAGE RESPONSE
// =============================================

function getNonTextResponse(language) {
  if (language === "sw") {
    return (
      "Asante kwa kuwasiliana na " +
      business.name +
      ". 👋\n\n" +
      "Tumepokea ujumbe wako.\n\n" +
      "Tafadhali eleza ombi lako kwa maandishi au andika MENU kuona huduma zetu."
    );
  }

  return (
    "Thank you for contacting " +
    business.name +
    ". 👋\n\n" +
    "We have received your message.\n\n" +
    "Please describe your enquiry in text or type MENU to view our services."
  );
}

// =============================================
// PROCESS INCOMING WHATSAPP MESSAGE
// =============================================

async function handleIncomingMessage(
  message,
  sendMessage = sendWhatsAppMessage
) {
  const sender = message && message.from;

  if (!sender) {
    console.error("WhatsApp message has no sender.");
    return null;
  }

  // ---------------------------------------------
  // SAVE MESSAGE AND PREVENT DUPLICATES
  // ---------------------------------------------

  const isNewMessage = await saveIncomingMessage(message);

  if (!isNewMessage) {
    console.log(
      "Duplicate WhatsApp message ignored:",
      message.id
    );

    return null;
  }

  const originalText = extractMessageText(message);
  const messageType = message.type || "unknown";

  console.log("Incoming WhatsApp message:", {
    sender,
    messageType,
    messageText: originalText
  });

  // ---------------------------------------------
  // FIND OR CREATE CUSTOMER
  // ---------------------------------------------

  const customer = await getOrCreateCustomer(sender);

  if (!customer) {
    throw new Error("Unable to retrieve WhatsApp customer.");
  }

  // ---------------------------------------------
  // CHECK CUSTOMER STATUS
  // ---------------------------------------------

  if (customer.is_blocked) {
    console.log(
      "Message received from blocked customer:",
      sender
    );

    return null;
  }

  // ---------------------------------------------
  // FIND OR CREATE CONVERSATION
  // ---------------------------------------------

  const conversation = await getOrCreateConversation(customer.id);

  if (!conversation) {
    throw new Error("Unable to retrieve customer conversation.");
  }

  // ---------------------------------------------
  // CHECK BOT STATUS
  // ---------------------------------------------

  if (!conversation.bot_enabled) {
    console.log(
      "Automated replies disabled for:",
      sender
    );

    await updateConversationActivity(conversation.id);

    return null;
  }

  const previousLanguage =
    customer.preferred_language || "en";

  let responseData = {};
  let reply = "";

  // ---------------------------------------------
  // HANDLE NON-TEXT MESSAGES
  // ---------------------------------------------

  if (!originalText) {
    reply = getNonTextResponse(previousLanguage);

    responseData = {
      intent: "non_text",
      language: previousLanguage
    };

  } else {

    // ---------------------------------------------
    // LEO CONVERSATION ENGINE
    // ---------------------------------------------

    responseData = await getConversationReply(
      originalText,
      previousLanguage
    );

    if (
      !responseData ||
      typeof responseData.reply !== "string" ||
      !responseData.reply.trim()
    ) {
      throw new Error(
        "LEO conversation engine returned an invalid response."
      );
    }

    reply = responseData.reply.trim();
  }

  // ---------------------------------------------
  // SAVE CUSTOMER LANGUAGE
  // ---------------------------------------------

  if (responseData.language) {
    await updateCustomerLanguage(
      customer.id,
      responseData.language
    );
  }

  // ---------------------------------------------
  // SAVE CONVERSATION MEMORY
  // ---------------------------------------------

  await updateConversationMemory(
    conversation.id,
    responseData
  );

  // ---------------------------------------------
  // SEND LEO RESPONSE
  // ---------------------------------------------

  const sendResult = await sendAndSaveReply(
    sender,
    reply,
    sendMessage
  );

  // ---------------------------------------------
  // UPDATE ACTIVITY
  // ---------------------------------------------

  await updateConversationActivity(conversation.id);

  // ---------------------------------------------
  // LOG PROCESSING RESULT
  // ---------------------------------------------

  console.log("LEO response processed:", {
    sender,
    intent: responseData.intent || "conversation",
    language: responseData.language || previousLanguage,
    service: responseData.selectedService || null,
    handoverRequested: Boolean(responseData.handoverRequested),
    replySent: Boolean(sendResult && sendResult.success)
  });

  return sendResult;
}

// =============================================
// RECEIVE WHATSAPP WEBHOOK EVENTS
// =============================================

router.post("/webhook", (req, res) => {
  const body = req.body;

  if (
    !body ||
    body.object !== "whatsapp_business_account"
  ) {
    return res.sendStatus(404);
  }

  // Acknowledge Meta immediately.
  res.sendStatus(200);

  const entries = Array.isArray(body.entry)
    ? body.entry
    : [];

  for (const entry of entries) {
    const changes = Array.isArray(entry.changes)
      ? entry.changes
      : [];

    for (const change of changes) {
      const value = change.value || {};

      const messages = Array.isArray(value.messages)
        ? value.messages
        : [];

      for (const message of messages) {
        handleIncomingMessage(message).catch(error => {
          console.error(
            "WhatsApp message processing error:",
            error.message
          );
        });
      }
    }
  }
});

// =============================================
// LOCAL TEST ACCESS
// =============================================

router.handleIncomingMessage = handleIncomingMessage;
router.saveIncomingMessage = saveIncomingMessage;
router.sendAndSaveReply = sendAndSaveReply;
router.extractMessageText = extractMessageText;
router.getOrCreateCustomer = getOrCreateCustomer;
router.getOrCreateConversation = getOrCreateConversation;
router.updateCustomerLanguage = updateCustomerLanguage;
router.updateConversationMemory = updateConversationMemory;

// =============================================
// EXPORT ROUTER
// =============================================

module.exports = router;
