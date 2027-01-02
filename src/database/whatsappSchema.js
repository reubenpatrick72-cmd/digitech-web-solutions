
"use strict";

// =============================================
// DIGI-TECH SOLUTIONS
// WHATSAPP DATABASE INITIALIZATION
// =============================================

require("dotenv").config();

const pool = require("../config/database");

// =============================================
// INITIALIZE WHATSAPP DATABASE
// =============================================

async function initializeWhatsAppDatabase() {
  let client;

  try {
    console.log("------------------------------------");
    console.log("DIGI-TECH SOLUTIONS");
    console.log("Initializing WhatsApp database...");
    console.log("------------------------------------");

    client = await pool.connect();

    console.log("PostgreSQL connection successful.");

    await client.query("BEGIN");

    // =============================================
    // 1. WHATSAPP CUSTOMERS
    // =============================================

    await client.query(`
      CREATE TABLE IF NOT EXISTS public.whatsapp_customers (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        phone_number VARCHAR(20) NOT NULL UNIQUE,
        customer_name VARCHAR(150),
        preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
        is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Add missing columns to existing installations.

    await client.query(`
      ALTER TABLE public.whatsapp_customers
        ADD COLUMN IF NOT EXISTS customer_name VARCHAR(150),
        ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
        ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    `);

    // =============================================
    // 2. WHATSAPP CONVERSATIONS
    // =============================================

    await client.query(`
      CREATE TABLE IF NOT EXISTS public.whatsapp_conversations (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

        customer_id BIGINT NOT NULL UNIQUE
          REFERENCES public.whatsapp_customers(id)
          ON DELETE CASCADE,

        conversation_stage VARCHAR(50) NOT NULL DEFAULT 'welcome',

        selected_service_id INTEGER,
        selected_service_name VARCHAR(200),

        quotation_requested BOOLEAN NOT NULL DEFAULT FALSE,
        handover_requested BOOLEAN NOT NULL DEFAULT FALSE,
        bot_enabled BOOLEAN NOT NULL DEFAULT TRUE,

        conversation_data JSONB NOT NULL DEFAULT '{}'::jsonb,

        last_message_at TIMESTAMPTZ,

        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Add missing columns to existing installations.

    await client.query(`
      ALTER TABLE public.whatsapp_conversations
        ADD COLUMN IF NOT EXISTS conversation_stage VARCHAR(50) NOT NULL DEFAULT 'welcome',
        ADD COLUMN IF NOT EXISTS selected_service_id INTEGER,
        ADD COLUMN IF NOT EXISTS selected_service_name VARCHAR(200),
        ADD COLUMN IF NOT EXISTS quotation_requested BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS handover_requested BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS bot_enabled BOOLEAN NOT NULL DEFAULT TRUE,
        ADD COLUMN IF NOT EXISTS conversation_data JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS last_message_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    `);

    // =============================================
    // 3. WHATSAPP MESSAGES
    // =============================================

    await client.query(`
      CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

        whatsapp_message_id TEXT UNIQUE,

        phone_number VARCHAR(20) NOT NULL,

        direction VARCHAR(10) NOT NULL
          CHECK (direction IN ('incoming', 'outgoing')),

        message_type VARCHAR(30) NOT NULL DEFAULT 'text',

        message_text TEXT,

        status VARCHAR(20) NOT NULL DEFAULT 'received',

        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Add missing columns to existing installations.

    await client.query(`
      ALTER TABLE public.whatsapp_messages
        ADD COLUMN IF NOT EXISTS whatsapp_message_id TEXT,
        ADD COLUMN IF NOT EXISTS message_type VARCHAR(30) NOT NULL DEFAULT 'text',
        ADD COLUMN IF NOT EXISTS message_text TEXT,
        ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'received',
        ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    `);

    // =============================================
    // 4. UNIQUE CONSTRAINT FOR MESSAGE IDS
    // =============================================

    // Prevent duplicate WhatsApp messages.
    // This supports ON CONFLICT (whatsapp_message_id).

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_whatsapp_message_id_unique
      ON public.whatsapp_messages (whatsapp_message_id)
      WHERE whatsapp_message_id IS NOT NULL;
    `);

    // =============================================
    // 5. PERFORMANCE INDEXES
    // =============================================

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_whatsapp_phone
      ON public.whatsapp_messages (phone_number);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_whatsapp_created
      ON public.whatsapp_messages (created_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_whatsapp_direction
      ON public.whatsapp_messages (direction);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_whatsapp_customer_phone
      ON public.whatsapp_customers (phone_number);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_whatsapp_conversation_stage
      ON public.whatsapp_conversations (conversation_stage);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_whatsapp_conversation_activity
      ON public.whatsapp_conversations (last_message_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_whatsapp_conversation_customer
      ON public.whatsapp_conversations (customer_id);
    `);

    // =============================================
    // 6. COMMIT TRANSACTION
    // =============================================

    await client.query("COMMIT");

    console.log("------------------------------------");
    console.log("WHATSAPP DATABASE READY");
    console.log("------------------------------------");
    console.log("Tables:");
    console.log("- whatsapp_customers");
    console.log("- whatsapp_conversations");
    console.log("- whatsapp_messages");
    console.log("------------------------------------");
    console.log("Indexes: Created or already exist");
    console.log("Existing tables: Checked for missing columns");
    console.log("Status: SUCCESS");
    console.log("------------------------------------");

    return true;

  } catch (error) {

    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Database rollback failed:",
          rollbackError.message
        );
      }
    }

    console.error("------------------------------------");
    console.error("WHATSAPP DATABASE ERROR");
    console.error("------------------------------------");
    console.error("Message:", error.message);
    console.error("Code:", error.code || "Unknown");
    console.error("------------------------------------");

    throw error;

  } finally {

    if (client) {
      client.release();
    }
  }
}

// =============================================
// RUN INITIALIZATION DIRECTLY
// =============================================

if (require.main === module) {
  initializeWhatsAppDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async () => {
      try {
        await pool.end();
      } catch (error) {
        console.error("Database shutdown error:", error.message);
      }

      process.exit(1);
    });
}

// =============================================
// EXPORT
// =============================================

module.exports = initializeWhatsAppDatabase;
