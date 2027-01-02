
"use strict";

const express = require("express");
const crypto = require("crypto");
const router = express.Router();

const pool = require("../config/database");

// =====================================
// ADMIN CONFIGURATION
// =====================================

const COOKIE_NAME = "digitech_admin_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

const loginAttempts = new Map();

const FOLLOWUP_STATUSES = [
  "pending",
  "completed",
  "cancelled"
];

// =====================================
// SECURITY HELPERS
// =====================================

function safeCompare(value1, value2) {
  const first = Buffer.from(String(value1));
  const second = Buffer.from(String(value2));

  if (first.length !== second.length) {
    return false;
  }

  return crypto.timingSafeEqual(first, second);
}

function createSession(username) {
  const payload = Buffer.from(
    JSON.stringify({
      username,
      expiresAt: Date.now() + SESSION_DURATION
    })
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", process.env.SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function verifySession(token) {
  if (!token || !process.env.SESSION_SECRET) {
    return null;
  }

  try {
    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [payload, signature] = parts;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.SESSION_SECRET)
      .update(payload)
      .digest("base64url");

    if (!safeCompare(signature, expectedSignature)) {
      return null;
    }

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      session.username !== process.env.ADMIN_USERNAME ||
      !Number.isFinite(session.expiresAt) ||
      session.expiresAt <= Date.now()
    ) {
      return null;
    }

    return session;
  } catch (error) {
    return null;
  }
}

function getCookie(req, name) {
  const cookies = req.headers.cookie || "";

  for (const cookie of cookies.split(";")) {
    const separator = cookie.indexOf("=");

    if (separator === -1) continue;

    const key = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();

    if (key === name) {
      return value;
    }
  }

  return null;
}

function setSessionCookie(res, token) {
  const secure =
    process.env.NODE_ENV === "production"
      ? "; Secure"
      : "";

  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}`
  );
}

function clearSessionCookie(res) {
  const secure =
    process.env.NODE_ENV === "production"
      ? "; Secure"
      : "";

  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`
  );
}

function requireAdmin(req, res, next) {
  const token = getCookie(req, COOKIE_NAME);
  const session = verifySession(token);

  if (!session) {
    clearSessionCookie(res);

    return res.status(401).json({
      success: false,
      error: "Administrator login required."
    });
  }

  req.admin = session;

  return next();
}

function handleApiError(res, message, error) {
  console.error(message, error);

  return res.status(500).json({
    success: false,
    error:
      process.env.NODE_ENV === "development"
        ? error.message
        : "An unexpected server error occurred."
  });
}

// =====================================
// AUTHENTICATION STATUS
// =====================================

router.get("/auth/status", (req, res) => {
  const session = verifySession(
    getCookie(req, COOKIE_NAME)
  );

  return res.json({
    success: true,
    authenticated: Boolean(session),
    username: session ? session.username : null
  });
});

// =====================================
// ADMINISTRATOR LOGIN
// =====================================

router.post("/login", (req, res) => {
  const username = req.body?.username;
  const password = req.body?.password;

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      error: "Username and password are required."
    });
  }

  if (
    !process.env.ADMIN_USERNAME ||
    !process.env.ADMIN_PASSWORD ||
    !process.env.SESSION_SECRET
  ) {
    return res.status(503).json({
      success: false,
      error: "Administrator authentication is not configured."
    });
  }

  const ip = req.ip;
  const now = Date.now();

  let attempts = loginAttempts.get(ip);

  if (
    attempts &&
    now - attempts.startedAt >= LOGIN_WINDOW
  ) {
    loginAttempts.delete(ip);
    attempts = null;
  }

  if (
    attempts &&
    attempts.count >= MAX_LOGIN_ATTEMPTS
  ) {
    return res.status(429).json({
      success: false,
      error: "Too many login attempts. Try again in 15 minutes."
    });
  }

  const validUsername = safeCompare(
    username,
    process.env.ADMIN_USERNAME
  );

  const validPassword = safeCompare(
    password,
    process.env.ADMIN_PASSWORD
  );

  if (!validUsername || !validPassword) {
    const current = attempts || {
      count: 0,
      startedAt: now
    };

    current.count += 1;
    loginAttempts.set(ip, current);

    return res.status(401).json({
      success: false,
      error: "Invalid username or password."
    });
  }

  loginAttempts.delete(ip);

  const token = createSession(username);

  setSessionCookie(res, token);

  return res.json({
    success: true,
    message: "Administrator login successful.",
    username
  });
});

// =====================================
// ADMINISTRATOR LOGOUT
// =====================================

router.post("/logout", (req, res) => {
  clearSessionCookie(res);

  return res.json({
    success: true,
    message: "Logged out successfully."
  });
});

// =====================================
// DASHBOARD STATISTICS
// =====================================

router.get("/dashboard", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT

        (SELECT COUNT(*)::INTEGER
         FROM public.customers)
          AS total_customers,

        (SELECT COUNT(*)::INTEGER
         FROM public.quotation_requests)
          AS total_quotations,

        (SELECT COUNT(*)::INTEGER
         FROM public.quotation_requests
         WHERE status = 'pending')
          AS pending_quotations,

        (SELECT COUNT(*)::INTEGER
         FROM public.quotation_requests
         WHERE status = 'in_review')
          AS in_review_quotations,

        (SELECT COUNT(*)::INTEGER
         FROM public.quotation_requests
         WHERE status = 'completed')
          AS completed_quotations,

        (SELECT COUNT(*)::INTEGER
         FROM public.quotation_requests
         WHERE status = 'cancelled')
          AS cancelled_quotations,

        (SELECT COUNT(*)::INTEGER
         FROM public.customer_communications)
          AS total_communications,

        (SELECT COUNT(*)::INTEGER
         FROM public.customer_communications
         WHERE communication_type = 'WhatsApp')
          AS whatsapp_communications,

        (SELECT COUNT(*)::INTEGER
         FROM public.customer_communications
         WHERE outcome = 'Successful')
          AS successful_communications,

        (SELECT COUNT(*)::INTEGER
         FROM public.customer_communications
         WHERE outcome = 'Follow-up needed')
          AS follow_up_communications,

        (SELECT COUNT(*)::INTEGER
         FROM public.customer_followups
         WHERE status = 'pending')
          AS pending_followups,

        (SELECT COUNT(*)::INTEGER
         FROM public.customer_followups
         WHERE status = 'pending'
         AND follow_up_date < NOW())
          AS overdue_followups,

        (SELECT COUNT(*)::INTEGER
         FROM public.customer_followups
         WHERE status = 'completed')
          AS completed_followups
    `);

    return res.json({
      success: true,
      statistics: result.rows[0]
    });

  } catch (error) {
    return handleApiError(
      res,
      "Dashboard statistics error:",
      error
    );
  }
});

// =====================================
// QUOTATION MANAGEMENT
// =====================================

router.get("/quotations", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        q.id,
        q.customer_id,
        c.customer_name,
        c.business_name,
        c.phone_number,
        q.service,
        q.project_details,
        q.status,
        q.created_at

      FROM public.quotation_requests q

      LEFT JOIN public.customers c
        ON c.customer_id = q.customer_id

      ORDER BY q.created_at DESC

      LIMIT 100
    `);

    return res.json({
      success: true,
      total: result.rows.length,
      quotations: result.rows
    });

  } catch (error) {
    return handleApiError(
      res,
      "Quotation retrieval error:",
      error
    );
  }
});

router.patch(
  "/quotations/:id/status",
  requireAdmin,
  async (req, res) => {
    const status = req.body?.status;

    const allowedStatuses = [
      "pending",
      "in_review",
      "completed",
      "cancelled"
    ];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid quotation status."
      });
    }

    try {
      const result = await pool.query(
        `
        UPDATE public.quotation_requests

        SET status = $1

        WHERE id = $2

        RETURNING id, status
        `,
        [status, req.params.id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          error: "Quotation request not found."
        });
      }

      return res.json({
        success: true,
        message: "Quotation status updated.",
        quotation: result.rows[0]
      });

    } catch (error) {
      return handleApiError(
        res,
        "Quotation update error:",
        error
      );
    }
  }
);

// =====================================
// CUSTOMER MANAGEMENT
// =====================================

router.get("/customers", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        c.customer_id,
        c.customer_name,
        c.business_name,
        c.phone_number,
        c.created_at,

        (
          SELECT COUNT(*)::INTEGER
          FROM public.quotation_requests q
          WHERE q.customer_id = c.customer_id
        ) AS quotation_count

      FROM public.customers c

      ORDER BY c.created_at DESC NULLS LAST

      LIMIT 500
    `);

    return res.json({
      success: true,
      total: result.rows.length,
      customers: result.rows
    });

  } catch (error) {
    return handleApiError(
      res,
      "Customer retrieval error:",
      error
    );
  }
});

// =====================================
// UPDATE CUSTOMER DETAILS
// =====================================

router.patch(
  "/customers/:customerId",
  requireAdmin,
  async (req, res) => {
    const { customerId } = req.params;

    const {
      customer_name,
      business_name,
      phone_number
    } = req.body || {};

    if (
      typeof customer_name !== "string" ||
      !customer_name.trim()
    ) {
      return res.status(400).json({
        success: false,
        error: "Customer name is required."
      });
    }

    if (
      business_name !== null &&
      business_name !== undefined &&
      typeof business_name !== "string"
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid business name."
      });
    }

    if (
      phone_number !== null &&
      phone_number !== undefined &&
      typeof phone_number !== "string"
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid phone number."
      });
    }

    const cleanName = customer_name.trim();
    const cleanBusiness = business_name?.trim() || null;
    const cleanPhone = phone_number?.trim() || null;

    if (cleanName.length > 150) {
      return res.status(400).json({
        success: false,
        error: "Customer name is too long."
      });
    }

    if (cleanBusiness && cleanBusiness.length > 150) {
      return res.status(400).json({
        success: false,
        error: "Business name is too long."
      });
    }

    if (cleanPhone && cleanPhone.length > 30) {
      return res.status(400).json({
        success: false,
        error: "Phone number is too long."
      });
    }

    try {
      const result = await pool.query(
        `
        UPDATE public.customers

        SET
          customer_name = $1,
          business_name = $2,
          phone_number = $3

        WHERE customer_id = $4

        RETURNING
          customer_id,
          customer_name,
          business_name,
          phone_number,
          created_at
        `,
        [
          cleanName,
          cleanBusiness,
          cleanPhone,
          customerId
        ]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          error: "Customer not found."
        });
      }

      return res.json({
        success: true,
        message: "Customer details updated successfully.",
        customer: result.rows[0]
      });

    } catch (error) {
      return handleApiError(
        res,
        "Customer update error:",
        error
      );
    }
  }
);

// =====================================
// CUSTOMER QUOTATION HISTORY
// =====================================

router.get(
  "/customers/:customerId/quotations",
  requireAdmin,
  async (req, res) => {
    try {
      const { customerId } = req.params;

      const result = await pool.query(
        `
        SELECT
          q.id,
          q.customer_id,
          c.customer_name,
          c.business_name,
          c.phone_number,
          q.service,
          q.project_details,
          q.status,
          q.created_at

        FROM public.quotation_requests q

        LEFT JOIN public.customers c
          ON c.customer_id = q.customer_id

        WHERE q.customer_id = $1

        ORDER BY q.created_at DESC
        `,
        [customerId]
      );

      return res.json({
        success: true,
        total: result.rows.length,
        quotations: result.rows
      });

    } catch (error) {
      return handleApiError(
        res,
        "Customer quotation history error:",
        error
      );
    }
  }
);

// =====================================
// CUSTOMER COMMUNICATION TRACKING
// =====================================

router.post(
  "/customers/:customerId/communications",
  requireAdmin,
  async (req, res) => {
    const { customerId } = req.params;

    const {
      communication_type,
      outcome,
      notes
    } = req.body || {};

    const allowedTypes = [
      "WhatsApp",
      "Call",
      "SMS",
      "Email",
      "Other"
    ];

    const allowedOutcomes = [
      "Successful",
      "No response",
      "Follow-up needed",
      "Not interested",
      "Other"
    ];

    if (
      typeof communication_type !== "string" ||
      !allowedTypes.includes(communication_type)
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid communication type."
      });
    }

    if (
      typeof outcome !== "string" ||
      !allowedOutcomes.includes(outcome)
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid communication outcome."
      });
    }

    if (
      notes !== undefined &&
      notes !== null &&
      typeof notes !== "string"
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid communication notes."
      });
    }

    if (
      typeof notes === "string" &&
      notes.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        error: "Notes cannot exceed 2000 characters."
      });
    }

    try {
      const result = await pool.query(
        `
        INSERT INTO public.customer_communications (
          customer_id,
          communication_type,
          outcome,
          notes
        )

        VALUES ($1, $2, $3, $4)

        RETURNING *
        `,
        [
          customerId,
          communication_type,
          outcome,
          notes?.trim() || null
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Customer communication saved successfully.",
        communication: result.rows[0]
      });

    } catch (error) {
      if (error.code === "23503") {
        return res.status(404).json({
          success: false,
          error: "Customer not found."
        });
      }

      return handleApiError(
        res,
        "Customer communication saving error:",
        error
      );
    }
  }
);

// =====================================
// CUSTOMER COMMUNICATION HISTORY
// =====================================

router.get(
  "/customers/:customerId/communications",
  requireAdmin,
  async (req, res) => {
    try {
      const { customerId } = req.params;

      const result = await pool.query(
        `
        SELECT
          communication_id,
          customer_id,
          communication_type,
          outcome,
          notes,
          contacted_at,
          created_at

        FROM public.customer_communications

        WHERE customer_id = $1

        ORDER BY contacted_at DESC NULLS LAST
        `,
        [customerId]
      );

      return res.json({
        success: true,
        total: result.rows.length,
        communications: result.rows
      });

    } catch (error) {
      return handleApiError(
        res,
        "Customer communication history error:",
        error
      );
    }
  }
);

// =====================================
// ALL CUSTOMER COMMUNICATIONS
// =====================================

router.get(
  "/communications",
  requireAdmin,
  async (req, res) => {
    try {
      const result = await pool.query(
        `
        SELECT
          cc.communication_id,
          cc.customer_id,
          c.customer_name,
          c.business_name,
          c.phone_number,
          cc.communication_type,
          cc.outcome,
          cc.notes,
          cc.contacted_at

        FROM public.customer_communications cc

        LEFT JOIN public.customers c
          ON c.customer_id = cc.customer_id

        ORDER BY cc.contacted_at DESC NULLS LAST

        LIMIT 100
        `
      );

      return res.json({
        success: true,
        total: result.rows.length,
        communications: result.rows
      });

    } catch (error) {
      return handleApiError(
        res,
        "Communication retrieval error:",
        error
      );
    }
  }
);

// =====================================
// CUSTOMER FOLLOW-UP MANAGEMENT
// =====================================

// Retrieve all customer follow-ups.
router.get("/followups", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        f.followup_id,
        f.customer_id,
        c.customer_name,
        c.business_name,
        c.phone_number,
        f.follow_up_date,
        f.notes,
        f.status,
        f.completed_at,
        f.created_at

      FROM public.customer_followups f

      LEFT JOIN public.customers c
        ON c.customer_id = f.customer_id

      ORDER BY
        CASE WHEN f.status = 'pending' THEN 0 ELSE 1 END,
        f.follow_up_date ASC

      LIMIT 500
    `);

    return res.json({
      success: true,
      total: result.rows.length,
      followups: result.rows
    });

  } catch (error) {
    return handleApiError(
      res,
      "Follow-up retrieval error:",
      error
    );
  }
});

// Schedule a customer follow-up.
router.post("/followups", requireAdmin, async (req, res) => {
  const {
    customer_id,
    follow_up_date,
    notes
  } = req.body || {};

  if (
    typeof customer_id !== "string" ||
    !customer_id.trim()
  ) {
    return res.status(400).json({
      success: false,
      error: "A valid customer ID is required."
    });
  }

  if (
    typeof follow_up_date !== "string" ||
    !follow_up_date.trim() ||
    !Number.isFinite(Date.parse(follow_up_date))
  ) {
    return res.status(400).json({
      success: false,
      error: "A valid follow-up date is required."
    });
  }

  if (
    notes !== undefined &&
    notes !== null &&
    typeof notes !== "string"
  ) {
    return res.status(400).json({
      success: false,
      error: "Invalid follow-up notes."
    });
  }

  if (typeof notes === "string" && notes.length > 2000) {
    return res.status(400).json({
      success: false,
      error: "Notes cannot exceed 2000 characters."
    });
  }

  try {
    const result = await pool.query(
      `
      INSERT INTO public.customer_followups (
        customer_id,
        follow_up_date,
        notes
      )

      VALUES ($1, $2, $3)

      RETURNING *
      `,
      [
        customer_id.trim(),
        follow_up_date,
        notes?.trim() || null
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Customer follow-up scheduled successfully.",
      followup: result.rows[0]
    });

  } catch (error) {
    if (error.code === "23503") {
      return res.status(404).json({
        success: false,
        error: "Customer not found."
      });
    }

    return handleApiError(
      res,
      "Follow-up scheduling error:",
      error
    );
  }
});

// =====================================
// UPDATE CUSTOMER FOLLOW-UP
// Supports customer, date, notes and status.
// =====================================

router.patch(
  "/followups/:id",
  requireAdmin,
  async (req, res) => {
    const followupId = req.params.id;

    const {
      customer_id,
      follow_up_date,
      notes,
      status
    } = req.body || {};

    const hasCustomer = customer_id !== undefined;
    const hasDate = follow_up_date !== undefined;
    const hasNotes = notes !== undefined;
    const hasStatus = status !== undefined;

    if (!hasCustomer && !hasDate && !hasNotes && !hasStatus) {
      return res.status(400).json({
        success: false,
        error: "Provide at least one follow-up field to update."
      });
    }

    if (
      hasCustomer &&
      (
        typeof customer_id !== "string" ||
        !customer_id.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        error: "A valid customer ID is required."
      });
    }

    if (
      hasDate &&
      (
        typeof follow_up_date !== "string" ||
        !follow_up_date.trim() ||
        !Number.isFinite(Date.parse(follow_up_date))
      )
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid follow-up date."
      });
    }

    if (
      hasNotes &&
      notes !== null &&
      typeof notes !== "string"
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid follow-up notes."
      });
    }

    if (
      typeof notes === "string" &&
      notes.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        error: "Notes cannot exceed 2000 characters."
      });
    }

    if (
      hasStatus &&
      (
        typeof status !== "string" ||
        !FOLLOWUP_STATUSES.includes(status)
      )
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid follow-up status."
      });
    }

    try {
      const result = await pool.query(
        `
        UPDATE public.customer_followups

        SET
          customer_id = CASE
            WHEN $1::BOOLEAN THEN $2::TEXT
            ELSE customer_id
          END,

          follow_up_date = CASE
            WHEN $3::BOOLEAN THEN $4::TIMESTAMPTZ
            ELSE follow_up_date
          END,

          notes = CASE
            WHEN $5::BOOLEAN THEN $6::TEXT
            ELSE notes
          END,

          status = CASE
            WHEN $7::BOOLEAN THEN $8::VARCHAR
            ELSE status
          END,

          completed_at = CASE
            WHEN $7::BOOLEAN AND $8::VARCHAR = 'completed'
              THEN COALESCE(completed_at, NOW())
            WHEN $7::BOOLEAN
              THEN NULL
            ELSE completed_at
          END

        WHERE followup_id = $9

        RETURNING *
        `,
        [
          hasCustomer,
          hasCustomer ? customer_id.trim() : null,

          hasDate,
          hasDate ? follow_up_date : null,

          hasNotes,
          hasNotes ? (notes?.trim() || null) : null,

          hasStatus,
          hasStatus ? status : null,

          followupId
        ]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          error: "Follow-up not found."
        });
      }

      return res.json({
        success: true,
        message: "Follow-up updated successfully.",
        followup: result.rows[0]
      });

    } catch (error) {
      if (error.code === "23503") {
        return res.status(404).json({
          success: false,
          error: "The selected customer was not found."
        });
      }

      if (error.code === "22P02") {
        return res.status(400).json({
          success: false,
          error: "Invalid follow-up ID or field value."
        });
      }

      return handleApiError(
        res,
        "Follow-up update error:",
        error
      );
    }
  }
);

// =====================================
// MARK FOLLOW-UP AS COMPLETED
// =====================================

router.patch(
  "/followups/:id/complete",
  requireAdmin,
  async (req, res) => {
    try {
      const result = await pool.query(
        `
        UPDATE public.customer_followups

        SET
          status = 'completed',
          completed_at = NOW()

        WHERE followup_id = $1
          AND status = 'pending'

        RETURNING *
        `,
        [req.params.id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          error: "Pending follow-up not found."
        });
      }

      return res.json({
        success: true,
        message: "Follow-up marked as completed.",
        followup: result.rows[0]
      });

    } catch (error) {
      return handleApiError(
        res,
        "Follow-up completion error:",
        error
      );
    }
  }
);


 // =====================================
 // WHATSAPP CONVERSATION MONITORING
 // =====================================

// Retrieve WhatsApp conversations grouped by phone number.
router.get(
  "/whatsapp/conversations",
  requireAdmin,
  async (req, res) => {
    try {
      const search = String(req.query.search || "").trim();

      const result = await pool.query(
        `
        SELECT
          phone_number,
          COUNT(*)::INTEGER AS message_count,
          MAX(created_at) AS last_activity,

          (
            SELECT message_text
            FROM public.whatsapp_messages latest
            WHERE latest.phone_number = messages.phone_number
            ORDER BY latest.created_at DESC, latest.id DESC
            LIMIT 1
          ) AS last_message,

          (
            SELECT direction
            FROM public.whatsapp_messages latest
            WHERE latest.phone_number = messages.phone_number
            ORDER BY latest.created_at DESC, latest.id DESC
            LIMIT 1
          ) AS last_direction

        FROM public.whatsapp_messages messages

        WHERE phone_number ILIKE '%' || $1 || '%'

        GROUP BY phone_number

        ORDER BY MAX(created_at) DESC

        LIMIT 100
        `,
        [search]
      );

      return res.json({
        success: true,
        total: result.rows.length,
        conversations: result.rows
      });

    } catch (error) {
      return handleApiError(
        res,
        "WhatsApp conversation retrieval error:",
        error
      );
    }
  }
);

// Retrieve messages belonging to one WhatsApp conversation.
router.get(
  "/whatsapp/conversations/:phone/messages",
  requireAdmin,
  async (req, res) => {
    try {
      const phone = String(req.params.phone || "").trim();

      if (!/^[0-9]{7,20}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          error: "Invalid WhatsApp phone number."
        });
      }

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
          metadata,
          created_at

        FROM (
          SELECT *
          FROM public.whatsapp_messages

          WHERE phone_number = $1

          ORDER BY created_at DESC, id DESC

          LIMIT 200
        ) conversation

        ORDER BY created_at ASC, id ASC
        `,
        [phone]
      );

      return res.json({
        success: true,
        phone_number: phone,
        total: result.rows.length,
        messages: result.rows
      });

    } catch (error) {
      return handleApiError(
        res,
        "WhatsApp message history retrieval error:",
        error
      );
    }
  }
);


// =====================================
// EXPORT ROUTER
// =====================================

module.exports = router;
