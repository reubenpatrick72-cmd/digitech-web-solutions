
"use strict";

require("dotenv").config();

const pool = require("../config/database");

async function testWhatsAppDatabase() {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) AS total_messages,
        COUNT(*) FILTER (
          WHERE direction = 'incoming'
        ) AS incoming_messages,
        COUNT(*) FILTER (
          WHERE direction = 'outgoing'
        ) AS outgoing_messages
      FROM public.whatsapp_messages;
    `);

    console.log("WHATSAPP DATABASE TEST");
    console.log("----------------------");
    console.log(result.rows[0]);
    console.log("Database connection: SUCCESS");

  } catch (error) {
    console.error("Database test failed:", error.message);

  } finally {
    await pool.end();
  }
}

testWhatsAppDatabase();
