
const express = require("express");
const router = express.Router();

const pool = require("../config/database");
const { getConversationReply } = require("../bot/conversation");

// Save or update a customer's conversation progress in PostgreSQL.
async function saveSession(client, customerId, data) {
  await client.query(
    `INSERT INTO public.conversation_sessions (
      customer_id,
      language,
      stage,
      selected_service,
      customer_name,
      business_name,
      project_details,
      updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
    ON CONFLICT (customer_id)
    DO UPDATE SET
      language = EXCLUDED.language,
      stage = EXCLUDED.stage,
      selected_service = EXCLUDED.selected_service,
      customer_name = EXCLUDED.customer_name,
      business_name = EXCLUDED.business_name,
      project_details = EXCLUDED.project_details,
      updated_at = NOW()`,
    [
      customerId,
      data.language || "en",
      data.stage || null,
      data.selectedService || null,
      data.customerName || null,
      data.businessName || null,
      data.projectDetails || null
    ]
  );
}

// Retrieve the customer's saved conversation.
async function getSession(client, customerId) {
  const result = await client.query(
    `SELECT
      language,
      stage,
      selected_service,
      customer_name,
      business_name,
      project_details
    FROM public.conversation_sessions
    WHERE customer_id = $1`,
    [customerId]
  );

  if (!result.rows.length) return {};

  const row = result.rows[0];

  return {
    language: row.language,
    stage: row.stage,
    selectedService: row.selected_service,
    customerName: row.customer_name,
    businessName: row.business_name,
    projectDetails: row.project_details
  };
}

function getNextQuestion(stage, language) {
  const questions = {
    en: {
      customerName: "May I know your name?",
      businessName: "Thank you! What is your business or brand name?",
      projectDetails:
        "Great! Please briefly describe what you would like us to create or help you with."
    },
    sw: {
      customerName: "Tafadhali, naweza kujua jina lako?",
      businessName: "Asante! Biashara au jina la brand yako inaitwaje?",
      projectDetails:
        "Vizuri! Tafadhali eleza kwa ufupi unahitaji tutengeneze nini au tukusaidie vipi."
    }
  };

  return questions[language]?.[stage] || questions.en[stage];
}

router.post("/", async (req, res) => {
  let client;

  try {
    const { message, customerId } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      typeof customerId !== "string" ||
      !customerId.trim()
    ) {
      return res.status(400).json({
        success: false,
        error: "Message and customer ID are required."
      });
    }

    const text = message.trim();

    client = await pool.connect();

    const previous = await getSession(client, customerId);

    // Restart conversation.
    if (/^(restart|start over|cancel|anza upya|futa)$/i.test(text)) {
      await client.query(
        "DELETE FROM public.conversation_sessions WHERE customer_id = $1",
        [customerId]
      );

      const result = getConversationReply("hello", null);

      return res.json({
        success: true,
        customerId,
        reply: result.reply,
        language: result.language
      });
    }

    // Continue an existing quotation conversation.
    if (previous.stage) {
      const currentLanguage = previous.language || "en";

      if (previous.stage === "completed") {
        return res.json({
          success: true,
          customerId,
          reply: currentLanguage === "sw"
            ? "Asante tena! 😊 Je, kuna jambo lingine DIGI-TECH SOLUTIONS inaweza kukusaidia?"
            : "Thank you again! 😊 Is there anything else DIGI-TECH SOLUTIONS can help you with?",
          language: currentLanguage
        });
      }

      if (previous.stage === "customerName") {
        previous.customerName = text;
        previous.stage = "businessName";

        await client.query(
          `INSERT INTO public.customers (
            customer_id,
            customer_name
          )
          VALUES ($1, $2)
          ON CONFLICT (customer_id)
          DO UPDATE SET customer_name = EXCLUDED.customer_name`,
          [customerId, text]
        );

        await saveSession(client, customerId, previous);

        return res.json({
          success: true,
          customerId,
          reply: getNextQuestion("businessName", currentLanguage),
          language: currentLanguage
        });
      }

      if (previous.stage === "businessName") {
        previous.businessName = text;
        previous.stage = "projectDetails";

        await client.query(
          `UPDATE public.customers
           SET business_name = $2
           WHERE customer_id = $1`,
          [customerId, text]
        );

        await saveSession(client, customerId, previous);

        return res.json({
          success: true,
          customerId,
          reply: getNextQuestion("projectDetails", currentLanguage),
          language: currentLanguage
        });
      }

      if (previous.stage === "projectDetails") {
        previous.projectDetails = text;
        previous.stage = "completed";

        const confirmation = currentLanguage === "sw"
          ? `Asante ${previous.customerName}! 😊

Ombi lako la makadirio ya bei limehifadhiwa.

Huduma: ${previous.selectedService}
Biashara: ${previous.businessName}
Mahitaji: ${previous.projectDetails}

Timu ya DIGI-TECH SOLUTIONS inathamini kutuchagua. Tutapitia mahitaji yako na tutawasiliana nawe hivi karibuni.

Ikiwa unahitaji msaada zaidi, jisikie huru kuwasiliana nasi kupitia WhatsApp.

Asante kwa kuchagua DIGI-TECH SOLUTIONS.
Turning ideas into powerful digital experiences.`
          : `Thank you, ${previous.customerName}! 😊

Your quotation request has been received.

Service: ${previous.selectedService}
Business: ${previous.businessName}
Requirements: ${previous.projectDetails}

Our team at DIGI-TECH SOLUTIONS appreciates your interest. We will review your requirements and get back to you soon.

If you need any further assistance, feel free to contact us directly via WhatsApp.

Thank you for choosing DIGI-TECH SOLUTIONS.
Turning ideas into powerful digital experiences.`;

        // Save the customer, quotation and completed session together.
        await client.query("BEGIN");

        try {
          await client.query(
            `INSERT INTO public.customers (
              customer_id,
              customer_name,
              business_name
            )
            VALUES ($1, $2, $3)
            ON CONFLICT (customer_id)
            DO UPDATE SET
              customer_name = EXCLUDED.customer_name,
              business_name = EXCLUDED.business_name`,
            [
              customerId,
              previous.customerName,
              previous.businessName
            ]
          );

          await client.query(
            `INSERT INTO public.quotation_requests (
              customer_id,
              service,
              project_details,
              status
            )
            VALUES ($1, $2, $3, 'pending')`,
            [
              customerId,
              previous.selectedService,
              previous.projectDetails
            ]
          );

          await saveSession(client, customerId, previous);

          await client.query("COMMIT");
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        }

        return res.json({
          success: true,
          customerId,
          reply: confirmation,
          language: currentLanguage,
          quotationRequest: {
            customerName: previous.customerName,
            businessName: previous.businessName,
            service: previous.selectedService,
            projectDetails: previous.projectDetails
          }
        });
      }
    }

    // Handle normal conversation.
    const result = getConversationReply(
      text,
      previous.language || null
    );

    // Customer selects a service.
    if (result.selectedService) {
      const newConversation = {
        language: result.language || "en",
        selectedService: result.selectedService,
        stage: "customerName"
      };

      await saveSession(client, customerId, newConversation);

      return res.json({
        success: true,
        customerId,
        reply: `Great choice! 😊 You've selected ${result.selectedService}.

Let's prepare your quotation request.

${getNextQuestion("customerName", newConversation.language)}`,
        language: newConversation.language,
        selectedService: result.selectedService
      });
    }

    // Save normal conversation language and progress.
    await saveSession(client, customerId, {
      ...previous,
      language: result.language || previous.language || "en"
    });

    return res.json({
      success: true,
      customerId,
      ...result
    });

  } catch (error) {
    console.error("Chat error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Something went wrong. Please try again."
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});

module.exports = router;
