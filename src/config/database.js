
"use strict";

// =============================================
// DIGI-TECH SOLUTIONS
// POSTGRESQL DATABASE CONFIGURATION
// =============================================

require("dotenv").config();

const { Pool } = require("pg");

// =============================================
// DATABASE CONFIGURATION
// =============================================

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is missing. Please configure it in your .env file."
  );
}

const isProduction = process.env.NODE_ENV === "production";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: isProduction
    ? { rejectUnauthorized: false }
    : false,

  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  keepAlive: true
});

// =============================================
// DATABASE ERROR HANDLING
// =============================================

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

// =============================================
// TEST DATABASE CONNECTION
// =============================================

async function testDatabaseConnection() {
  let client;

  try {
    client = await pool.connect();

    const result = await client.query(
      "SELECT NOW() AS current_time"
    );

    console.log("PostgreSQL database connection successful.");

    return {
      success: true,
      message: "Database connection successful.",
      time: result.rows[0].current_time
    };

  } catch (error) {
    console.error("Database connection failed:", error.message);

    return {
      success: false,
      message: error.message
    };

  } finally {
    if (client) {
      client.release();
    }
  }
}

// =============================================
// EXPORT DATABASE CONNECTION
// =============================================

pool.testDatabaseConnection = testDatabaseConnection;

module.exports = pool;
