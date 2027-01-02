
"use strict";

require("dotenv").config();

const pool = require("../config/database");
const whatsappRouter = require("../routes/whatsapp");

async function testWhatsAppBot() {
  const testPhone = "254700000000";

  const testMessageId = `test-incoming-${Date.now()}`;
  const testOutgoingId = `test-outgoing-${Date.now()}`;

  try {
    console.log("DIGI-TECH SOLUTIONS");
    console.log("WHATSAPP BOT SIMULATION");
    console.log("--------------------------------");

    const simulatedMessage = {
      id: testMessageId,
      from: testPhone,
      timestamp: String(Math.floor(Date.now() / 1000)),
      type: "text",
      text: {
        body: "HI"
      }
    };

    let generatedReply = "";

    // Simulate Meta's send-message response.
    const mockSendMessage = async (to, message) => {
      generatedReply = message;

      console.log("\nSIMULATED BOT REPLY:");
      console.log("--------------------------------");
      console.log(message);

      return {
        success: true,
        data: {
          messages: [
            {
              id: testOutgoingId
            }
          ]
        }
      };
    };

    // Run the actual WhatsApp bot.
    await whatsappRouter.handleIncomingMessage(
      simulatedMessage,
      mockSendMessage
    );

    // Retrieve only records created by this test.
    const result = await pool.query(
      `
      SELECT
        id,
        whatsapp_message_id,
        phone_number,
        direction,
        message_type,
        message_text,
        status,
        created_at
      FROM public.whatsapp_messages
      WHERE whatsapp_message_id IN ($1, $2)
      ORDER BY id ASC;
      `,
      [testMessageId, testOutgoingId]
    );

    const incoming = result.rows.find(
      row => row.direction === "incoming"
    );

    const outgoing = result.rows.find(
      row => row.direction === "outgoing"
    );

    console.log("\nDATABASE VERIFICATION:");
    console.log("--------------------------------");

    console.log("Incoming message saved:", Boolean(incoming));
    console.log("Outgoing reply saved:", Boolean(outgoing));
    console.log("Bot generated reply:", Boolean(generatedReply));

    console.log("\nDATABASE RECORDS:");
    console.table(result.rows);

    if (incoming && outgoing && generatedReply) {
      console.log("\nSUCCESS: WhatsApp simulation completed.");
      console.log("Your test conversation is saved in PostgreSQL.");
    } else {
      throw new Error("One or more test messages were not saved.");
    }

  } catch (error) {
    console.error("\nWHATSAPP BOT TEST FAILED:");
    console.error(error.message);
    process.exitCode = 1;

  } finally {
    await pool.end();
  }
}

testWhatsAppBot();
