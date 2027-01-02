
"use strict";

// =============================================
// DIGI-TECH SOLUTIONS
// MAIN SERVER
// =============================================

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const pool = require("./config/database");

const chatRoutes = require("./routes/chat");
const adminRoutes = require("./routes/admin");
const whatsappRoutes = require("./routes/whatsapp");

const app = express();

const PORT = Number(process.env.PORT) || 3000;

// =============================================
// SECURITY
// =============================================

app.disable("x-powered-by");

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map(origin => origin.trim())
  : null;

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without an Origin header
    // (e.g. server-to-server requests).
    if (!origin || !allowedOrigins) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS."));
  },

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS"
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization"
  ],

  credentials: true
}));

// =============================================
// BODY PARSING
// =============================================

app.use(express.json({
  limit: "1mb"
}));

app.use(express.urlencoded({
  extended: true,
  limit: "1mb"
}));

// =============================================
// STATIC FRONTEND FILES
// =============================================

app.use(express.static(
  path.join(__dirname, "../public")
));

// =============================================
// HOME ROUTE
// =============================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    business: "DIGI-TECH SOLUTIONS",
    assistant: "LEO",
    message: "DIGI-TECH SOLUTIONS chatbot server is running!",
    website: "https://digitech-web-solutions.netlify.app"
  });
});

// =============================================
// CHAT API
// =============================================

app.use("/api/chat", chatRoutes);

// =============================================
// ADMIN API
// =============================================

app.use("/api/admin", adminRoutes);

// =============================================
// WHATSAPP BUSINESS API
// =============================================

app.use("/api/whatsapp", whatsappRoutes);

// =============================================
// ADMIN DASHBOARD
// =============================================

app.get("/admin", (req, res) => {
  res.sendFile(
    path.join(__dirname, "../public/admin/index.html")
  );
});

// =============================================
// HEALTH CHECK
// =============================================

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      success: true,
      status: "online",
      service: "DIGI-TECH SOLUTIONS BOT",
      assistant: "LEO",
      database: "connected",
      whatsapp: "integration_configured"
    });

  } catch (error) {
    console.error("Health check database error:", error.message);

    res.status(503).json({
      success: false,
      status: "degraded",
      service: "DIGI-TECH SOLUTIONS BOT",
      assistant: "LEO",
      database: "disconnected",
      whatsapp: "integration_configured"
    });
  }
});

// =============================================
// 404 HANDLER
// =============================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found."
  });
});

// =============================================
// GLOBAL ERROR HANDLER
// =============================================

app.use((error, req, res, next) => {
  console.error("Server error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.status || error.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500
      ? "An unexpected server error occurred."
      : error.message
  });
});

// =============================================
// SERVER STARTUP
// =============================================

let server;
let shuttingDown = false;

async function startServer() {
  try {
    console.log("------------------------------------");
    console.log("DIGI-TECH SOLUTIONS");
    console.log("Initializing server...");
    console.log("------------------------------------");

    // Verify PostgreSQL before accepting requests.
    await pool.query("SELECT 1");

    console.log("PostgreSQL: CONNECTED");

    server = app.listen(PORT, () => {
      console.log("------------------------------------");
      console.log("DIGI-TECH SOLUTIONS BOT");
      console.log("------------------------------------");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Admin: http://localhost:${PORT}/admin`);
      console.log(`Chat API: http://localhost:${PORT}/api/chat`);
      console.log(`WhatsApp API: http://localhost:${PORT}/api/whatsapp`);
      console.log(`Health: http://localhost:${PORT}/health`);
      console.log("Assistant: LEO");
      console.log("Status: ONLINE");
      console.log("------------------------------------");
    });

    server.on("error", error => {
      console.error("HTTP server error:", error.message);
      process.exitCode = 1;
    });

  } catch (error) {
    console.error("------------------------------------");
    console.error("SERVER STARTUP FAILED");
    console.error("------------------------------------");
    console.error(error.message);

    process.exitCode = 1;

    try {
      await pool.end();
    } catch (shutdownError) {
      console.error("Database shutdown error:", shutdownError.message);
    }
  }
}

// =============================================
// GRACEFUL SHUTDOWN
// =============================================

async function shutdown(signal) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(`\n${signal} received. Shutting down...`);

  if (server) {
    server.close(async () => {
      try {
        await pool.end();

        console.log("Server and database connections closed.");
        process.exit(0);

      } catch (error) {
        console.error("Shutdown error:", error.message);
        process.exit(1);
      }
    });

    // Prevent hanging indefinitely during shutdown.
    server.closeIdleConnections?.();

  } else {
    try {
      await pool.end();
      process.exit(0);
    } catch (error) {
      console.error("Shutdown error:", error.message);
      process.exit(1);
    }
  }
}

// =============================================
// PROCESS SIGNALS
// =============================================

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

// =============================================
// RUN APPLICATION
// =============================================

startServer();

module.exports = app;
