"use strict";

// =============================================
// DIGI-TECH SOLUTIONS - ADMIN DASHBOARD
// =============================================

const $ = (selector) => document.querySelector(selector);

const loginScreen = $("#loginScreen");
const dashboardScreen = $("#dashboardScreen");
const loginForm = $("#loginForm");
const loginButton = $("#loginButton");
const loginError = $("#loginError");

const overviewSection = $("#overviewSection");
const quotationsSection = $("#quotationsSection");
const customersSection = $("#customersSection");
const communicationsSection = $("#communicationsSection");
const followupsSection = $("#followupsSection");
const whatsappSection = $("#whatsappSection");

const quotationSearch = $("#quotationSearch");
const quotationStatusFilter = $("#quotationStatusFilter");
const customerSearch = $("#customerSearch");

const allCommunications = $("#allCommunications");

const followupSearch = $("#followupSearch");
const followupStatusFilter = $("#followupStatusFilter");
const allFollowups = $("#allFollowups");
const scheduleFollowupForm = $("#scheduleFollowupForm");

const editFollowupPanel = $("#editFollowupPanel");
const editFollowupForm = $("#editFollowupForm");
const editFollowupId = $("#editFollowupId");
const editFollowupCustomer = $("#editFollowupCustomer");
const editFollowupDate = $("#editFollowupDate");
const editFollowupNotes = $("#editFollowupNotes");
const saveFollowupChangesButton = $("#saveFollowupChangesButton");
const cancelFollowupEditButton = $("#cancelFollowupEditButton");
const editFollowupMessage = $("#editFollowupMessage");

const communicationSearch = $("#communicationSearch");
const communicationMethodFilter = $("#communicationMethodFilter");
const communicationOutcomeFilter = $("#communicationOutcomeFilter");
const clearCommunicationFilters = $("#clearCommunicationFilters");

// WhatsApp dashboard elements
const whatsappConversationList = $("#whatsappConversationList");
const whatsappChatMessages = $("#whatsappChatMessages");
const whatsappChatCustomer = $("#whatsappChatCustomer");
const whatsappChatSubtitle = $("#whatsappChatSubtitle");
const whatsappSearch = $("#whatsappSearch");
const whatsappAdminMessage = $("#whatsappAdminMessage");
const refreshWhatsAppButton = $("#refreshWhatsAppButton");

let quotations = [];
let customers = [];
let communications = [];
let followups = [];

let whatsappConversations = [];
let selectedWhatsAppPhone = "";
let whatsappMessageRequest = 0;

// =============================================
// API HELPER
// =============================================

async function api(url, options = {}) {
  let response;

  try {
    response = await fetch(`/api/admin${url}`, {
      ...options,
      credentials: "same-origin",
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...(options.headers || {})
      }
    });
  } catch (error) {
    throw new Error(
      "Unable to connect to the server. Check your connection and try again."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    showLogin();
    throw new Error("Your session has expired. Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(data.error || "Something went wrong.");
  }

  return data;
}

// =============================================
// SCREEN MANAGEMENT
// =============================================

function showLogin() {
  if (loginScreen) loginScreen.hidden = false;
  if (dashboardScreen) dashboardScreen.hidden = true;
}

function showDashboard() {
  if (loginScreen) loginScreen.hidden = true;
  if (dashboardScreen) dashboardScreen.hidden = false;
}

// =============================================
// UTILITIES
// =============================================

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatDateTime(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function createCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value ?? "—";
  return cell;
}

function createStatusBadge(status) {
  const badge = document.createElement("span");

  const allowedStatuses = [
    "pending",
    "in_review",
    "completed",
    "cancelled"
  ];

  const safeStatus = allowedStatuses.includes(status)
    ? status
    : "pending";

  badge.className = `status-badge status-${safeStatus}`;
  badge.textContent = safeStatus.replace(/_/g, " ");

  return badge;
}

function showEmptyMessage(element, columns, message) {
  if (!element) return;

  const row = document.createElement("tr");
  const cell = document.createElement("td");

  cell.colSpan = columns;
  cell.className = "empty-state";
  cell.textContent = message;

  row.appendChild(cell);
  element.replaceChildren(row);
}

function createButton(text, className, onClick, disabled = false) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.disabled = disabled;

  button.addEventListener("click", onClick);

  return button;
}

function setText(selector, value) {
  const element = $(selector);

  if (element) {
    element.textContent = value ?? 0;
  }
}

// =============================================
// DASHBOARD STATISTICS
// =============================================

async function loadStatistics() {
  const data = await api("/dashboard");
  const stats = data.statistics || {};

  setText("#totalCustomers", stats.total_customers);
  setText("#totalQuotations", stats.total_quotations);
  setText("#pendingQuotations", stats.pending_quotations);
  setText("#completedQuotations", stats.completed_quotations);

  setText("#totalCommunications", stats.total_communications);
  setText("#whatsappCommunications", stats.whatsapp_communications);
  setText("#successfulCommunications", stats.successful_communications);
  setText("#followUpCommunications", stats.follow_up_communications);

  setText("#pendingFollowups", stats.pending_followups);
  setText("#overdueFollowups", stats.overdue_followups);
  setText("#completedFollowups", stats.completed_followups);

  setText("#followupsPendingCount", stats.pending_followups);
  setText("#followupsOverdueCount", stats.overdue_followups);
  setText("#followupsCompletedCount", stats.completed_followups);

  setText("#followupNavCount", stats.pending_followups);
}

// =============================================
// NAVIGATION
// =============================================

function navigateToSection(section) {
  if (!section) return;

  if (overviewSection) overviewSection.hidden = section !== "overview";
  if (quotationsSection) quotationsSection.hidden = section !== "quotations";
  if (customersSection) customersSection.hidden = section !== "customers";

  if (communicationsSection) {
    communicationsSection.hidden = section !== "communications";
  }

  if (followupsSection) {
    followupsSection.hidden = section !== "followups";
  }

  if (whatsappSection) {
    whatsappSection.hidden = section !== "whatsapp";
  }

  const titles = {
    overview: "Dashboard Overview",
    quotations: "Quotation Management",
    customers: "Customer Management",
    communications: "Communication Management",
    followups: "Customer Follow-up Management",
    whatsapp: "WhatsApp Conversations"
  };

  const pageTitle = $("#pageTitle");

  if (pageTitle) {
    pageTitle.textContent = titles[section] || "Dashboard Overview";
  }

  document.querySelectorAll(".nav-item").forEach((item) => {
    const isActive = item.dataset.section === section;

    item.classList.toggle("active", isActive);

    if (isActive) {
      item.setAttribute("aria-current", "page");
    } else {
      item.removeAttribute("aria-current");
    }
  });

  const loaders = {
    overview: loadStatistics,
    quotations: loadQuotations,
    customers: loadCustomers,
    communications: loadCommunications,
    whatsapp: loadWhatsAppConversations
  };

  if (section === "followups") {
    Promise.all([loadCustomers(), loadFollowups()]).catch((error) => {
      console.error("Follow-up loading error:", error);
      alert(error.message);
    });

    return;
  }

  if (loaders[section]) {
    loaders[section]().catch((error) => {
      console.error(`${section} loading error:`, error);
      alert(error.message);
    });
  }
}

// =============================================
// RECENT QUOTATIONS
// =============================================

function renderRecentQuotations(items) {
  const tbody = $("#recentQuotations");

  if (!tbody) return;

  if (!items.length) {
    showEmptyMessage(tbody, 5, "No quotation requests yet.");
    return;
  }

  const rows = items.slice(0, 5).map((item) => {
    const row = document.createElement("tr");

    row.appendChild(createCell(item.customer_name));
    row.appendChild(createCell(item.business_name));
    row.appendChild(createCell(item.service));

    const statusCell = document.createElement("td");
    statusCell.appendChild(createStatusBadge(item.status));
    row.appendChild(statusCell);

    row.appendChild(createCell(formatDate(item.created_at)));

    return row;
  });

  tbody.replaceChildren(...rows);
}

// =============================================
// MODAL DETAILS HELPER
// =============================================

function showDetailsModal(title, fields) {
  const modal = $("#quotationModal");
  const container = $("#quotationDetails");

  if (!modal || !container) return;

  const heading = modal.querySelector(".modal-header h2");

  if (heading) heading.textContent = title;

  const grid = document.createElement("div");
  grid.className = "quotation-detail-grid";

  fields.forEach(([label, value, fullWidth]) => {
    const detail = document.createElement("div");

    detail.className = "quotation-detail-item";

    if (fullWidth) detail.classList.add("full-width");

    const small = document.createElement("small");
    small.textContent = label;

    const paragraph = document.createElement("p");
    paragraph.textContent = value ?? "—";

    if (
      label === "Requested Service" ||
      label === "Current Status" ||
      label === "Total Quotations"
    ) {
      paragraph.classList.add("gold-text");
    }

    detail.append(small, paragraph);
    grid.appendChild(detail);
  });

  container.replaceChildren(grid);
  modal.hidden = false;
}

// =============================================
// QUOTATION DETAILS
// =============================================

function showQuotationDetails(item) {
  const fields = [
    ["Customer ID", item.customer_id],
    ["Customer Name", item.customer_name],
    ["Business Name", item.business_name],
    ["Phone Number", item.phone_number],
    ["Requested Service", item.service],
    ["Submission Date", formatDate(item.created_at)],
    ["Current Status", (item.status || "pending").replace(/_/g, " ")],
    ["Project Description", item.project_details, true]
  ];

  showDetailsModal("Quotation Details", fields);
}

// =============================================
// CUSTOMER DETAILS AND COMMUNICATION
// =============================================

function normalizeKenyanPhone(phone) {
  const number = String(phone || "").replace(/\D/g, "");

  if (/^0[17]\d{8}$/.test(number)) return "254" + number.substring(1);
  if (/^[17]\d{8}$/.test(number)) return "254" + number;
  if (/^254[17]\d{8}$/.test(number)) return number;

  return "";
}

function showCustomerDetails(customer) {
  const fields = [
    ["Customer ID", customer.customer_id],
    ["Customer Name", customer.customer_name],
    ["Business Name", customer.business_name],
    ["Phone Number", customer.phone_number],
    ["Registration Date", formatDate(customer.created_at)],
    ["Total Quotations", customer.quotation_count || 0]
  ];

  showDetailsModal("Customer Details", fields);

  const container = $("#quotationDetails");
  if (!container) return;

  const phone = String(customer.phone_number || "").trim();
  const whatsappNumber = normalizeKenyanPhone(phone);

  const actions = document.createElement("div");

  actions.style.display = "flex";
  actions.style.flexWrap = "wrap";
  actions.style.gap = "10px";
  actions.style.marginTop = "20px";

  const whatsappButton = createButton(
    "WhatsApp Customer",
    "primary-button",
    () => {
      if (!whatsappNumber) return;

      const message =
        `Hello ${customer.customer_name || "Customer"}, ` +
        "this is DIGI-TECH SOLUTIONS. How can we assist you today?";

      const url =
        `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

      window.open(url, "_blank", "noopener,noreferrer");
    },
    !whatsappNumber
  );

  const callButton = createButton(
    "Call Customer",
    "secondary-button",
    () => {
      if (phone) window.location.href = `tel:${phone}`;
    },
    !phone
  );

  const copyButton = createButton(
    "Copy Phone Number",
    "secondary-button",
    async () => {
      try {
        await navigator.clipboard.writeText(phone);
        alert("Phone number copied successfully.");
      } catch (error) {
        alert("Unable to copy. Please copy the number manually.");
      }
    },
    !phone
  );

  const editButton = createButton(
    "Edit Customer",
    "primary-button",
    () => showCustomerEditForm(customer)
  );

  const historyButton = createButton(
    "View Quotation History",
    "primary-button",
    () => showCustomerQuotationHistory(customer)
  );

  const recordCommunicationButton = createButton(
    "＋ Record Communication",
    "primary-button",
    () => showCustomerCommunicationForm(customer)
  );

  const communicationHistoryButton = createButton(
    "View Communication History",
    "secondary-button",
    () => showCustomerCommunicationHistory(customer)
  );

  actions.append(
    whatsappButton,
    callButton,
    copyButton,
    editButton,
    historyButton,
    recordCommunicationButton,
    communicationHistoryButton
  );

  container.appendChild(actions);
}

// =============================================
// CUSTOMER COMMUNICATION FORM
// =============================================

function showCustomerCommunicationForm(customer) {
  const container = $("#quotationDetails");
  const modal = $("#quotationModal");

  if (!container || !modal) return;

  const heading = modal.querySelector(".modal-header h2");
  if (heading) heading.textContent = "Record Customer Communication";

  const form = document.createElement("form");
  form.id = "communicationForm";
  form.style.marginTop = "15px";

  function createFormField(labelText, name, type, options = []) {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "16px";

    const label = document.createElement("label");
    label.textContent = labelText;
    label.htmlFor = name;
    label.style.display = "block";
    label.style.marginBottom = "7px";
    label.style.fontWeight = "600";

    let input;

    if (type === "select") {
      input = document.createElement("select");

      options.forEach((optionData) => {
        const option = document.createElement("option");
        option.value = optionData.value;
        option.textContent = optionData.label;
        input.appendChild(option);
      });
    } else if (type === "textarea") {
      input = document.createElement("textarea");
      input.rows = 4;
      input.maxLength = 2000;
      input.placeholder = "Write details about the conversation...";
    } else {
      input = document.createElement("input");
      input.type = type;
    }

    input.id = name;
    input.name = name;
    input.style.width = "100%";
    input.style.padding = "12px";
    input.style.borderRadius = "6px";
    input.style.boxSizing = "border-box";

    wrapper.append(label, input);
    form.appendChild(wrapper);

    return input;
  }

  const customerInfo = document.createElement("div");
  customerInfo.className = "quotation-detail-item";
  customerInfo.style.marginBottom = "18px";

  const customerName = document.createElement("p");
  customerName.textContent = `Customer: ${customer.customer_name || "Unknown"}`;

  const customerPhone = document.createElement("p");
  customerPhone.textContent = `Phone: ${customer.phone_number || "Not provided"}`;

  customerInfo.append(customerName, customerPhone);

  const communicationType = createFormField(
    "Communication Method",
    "communication_type",
    "select",
    [
      { value: "WhatsApp", label: "WhatsApp" },
      { value: "Call", label: "Phone Call" },
      { value: "SMS", label: "SMS" },
      { value: "Email", label: "Email" },
      { value: "Other", label: "Other" }
    ]
  );

  const outcome = createFormField(
    "Communication Outcome",
    "outcome",
    "select",
    [
      { value: "Successful", label: "Successful" },
      { value: "No response", label: "No Response" },
      { value: "Follow-up needed", label: "Follow-up Needed" },
      { value: "Not interested", label: "Not Interested" },
      { value: "Other", label: "Other" }
    ]
  );

  const notes = createFormField("Conversation Notes", "notes", "textarea");

  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.flexWrap = "wrap";
  actions.style.gap = "10px";
  actions.style.marginTop = "18px";

  const saveButton = createButton(
    "Save Communication",
    "primary-button",
    () => {}
  );

  saveButton.type = "submit";

  const cancelButton = createButton(
    "Cancel",
    "secondary-button",
    () => showCustomerDetails(customer)
  );

  actions.append(saveButton, cancelButton);
  form.append(actions);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const communicationData = {
      communication_type: communicationType.value,
      outcome: outcome.value,
      notes: notes.value.trim()
    };

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
      await api(
        `/customers/${encodeURIComponent(customer.customer_id)}/communications`,
        {
          method: "POST",
          body: JSON.stringify(communicationData)
        }
      );

      alert("Customer communication saved successfully.");

      try {
        await Promise.all([
          loadStatistics(),
          loadCommunications()
        ]);
      } catch (refreshError) {
        console.error("Communication refresh error:", refreshError);
      }

      await showCustomerCommunicationHistory(customer);

    } catch (error) {
      alert(error.message);

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save Communication";
    }
  });

  container.replaceChildren(customerInfo, form);
}

// =============================================
// CUSTOMER COMMUNICATION HISTORY
// =============================================

async function showCustomerCommunicationHistory(customer) {
  const modal = $("#quotationModal");
  const container = $("#quotationDetails");

  if (!modal || !container) return;

  showDetailsModal("Communication History", [
    ["Customer Name", customer.customer_name],
    ["Business Name", customer.business_name],
    ["Customer ID", customer.customer_id]
  ]);

  const loadingMessage = document.createElement("p");
  loadingMessage.textContent = "Loading communication history...";
  loadingMessage.style.marginTop = "20px";

  container.appendChild(loadingMessage);

  try {
    const data = await api(
      `/customers/${encodeURIComponent(customer.customer_id)}/communications`
    );

    const items = Array.isArray(data.communications)
      ? data.communications
      : [];

    const historyContainer = document.createElement("div");
    historyContainer.style.marginTop = "20px";

    const title = document.createElement("h3");
    title.textContent = `Communication Records (${items.length})`;
    title.style.color = "#d6ad60";
    title.style.marginBottom = "15px";

    historyContainer.appendChild(title);

    if (!items.length) {
      const message = document.createElement("p");
      message.textContent =
        "No communication records have been saved for this customer yet.";
      message.className = "empty-state";
      historyContainer.appendChild(message);
    } else {
      items.forEach((item) => {
        const card = document.createElement("div");

        card.className = "quotation-detail-item";
        card.style.marginBottom = "14px";
        card.style.padding = "15px";

        const date = document.createElement("small");
        date.textContent = formatDateTime(item.contacted_at);

        const method = document.createElement("p");
        method.textContent = `Method: ${item.communication_type || "—"}`;
        method.style.color = "#d6ad60";
        method.style.fontWeight = "600";
        method.style.marginTop = "8px";

        const result = document.createElement("p");
        result.textContent = `Outcome: ${item.outcome || "—"}`;

        const note = document.createElement("p");
        note.textContent = `Notes: ${item.notes || "No notes provided."}`;
        note.style.whiteSpace = "pre-wrap";
        note.style.overflowWrap = "anywhere";
        note.style.marginTop = "8px";

        card.append(date, method, result, note);
        historyContainer.appendChild(card);
      });
    }

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.flexWrap = "wrap";
    actions.style.gap = "10px";
    actions.style.marginTop = "18px";

    const addButton = createButton(
      "＋ Record Another Communication",
      "primary-button",
      () => showCustomerCommunicationForm(customer)
    );

    const backButton = createButton(
      "← Back to Customer Profile",
      "secondary-button",
      () => showCustomerDetails(customer)
    );

    actions.append(addButton, backButton);
    historyContainer.appendChild(actions);

    container.replaceChildren(container.firstChild, historyContainer);

    const modalHeading = modal.querySelector(".modal-header h2");
    if (modalHeading) modalHeading.textContent = "Customer Communication History";

  } catch (error) {
    container.replaceChildren();

    const errorMessage = document.createElement("p");
    errorMessage.textContent = error.message;
    errorMessage.style.color = "#ff7777";

    const backButton = createButton(
      "← Back to Customer Profile",
      "secondary-button",
      () => showCustomerDetails(customer)
    );

    container.append(errorMessage, backButton);
  }
}

// =============================================
// EDIT CUSTOMER
// =============================================

function showCustomerEditForm(customer) {
  const container = $("#quotationDetails");
  const modal = $("#quotationModal");

  if (!container || !modal) return;

  const heading = modal.querySelector(".modal-header h2");
  if (heading) heading.textContent = "Edit Customer";

  const form = document.createElement("form");
  form.id = "customerEditForm";
  form.style.marginTop = "15px";

  const fields = [
    { label: "Customer Name", name: "customer_name", value: customer.customer_name },
    { label: "Business Name", name: "business_name", value: customer.business_name },
    { label: "Phone Number", name: "phone_number", value: customer.phone_number }
  ];

  fields.forEach((field) => {
    const wrapper = document.createElement("div");
    wrapper.style.marginBottom = "15px";

    const label = document.createElement("label");
    label.textContent = field.label;
    label.htmlFor = field.name;
    label.style.display = "block";
    label.style.marginBottom = "6px";

    const input = document.createElement("input");
    input.type = "text";
    input.name = field.name;
    input.value = field.value || "";
    input.required = field.name !== "business_name";
    input.style.width = "100%";
    input.style.padding = "12px";
    input.style.borderRadius = "6px";
    input.style.boxSizing = "border-box";

    wrapper.append(label, input);
    form.appendChild(wrapper);
  });

  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.flexWrap = "wrap";
  actions.style.gap = "10px";

  const saveButton = createButton(
    "Save Changes",
    "primary-button",
    () => {}
  );

  saveButton.type = "submit";

  const cancelButton = createButton(
    "Cancel",
    "secondary-button",
    () => showCustomerDetails(customer)
  );

  actions.append(saveButton, cancelButton);
  form.appendChild(actions);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(form);

    const updatedData = {
      customer_name: String(formData.get("customer_name") || "").trim(),
      business_name: String(formData.get("business_name") || "").trim(),
      phone_number: String(formData.get("phone_number") || "").trim()
    };

    if (!updatedData.customer_name || !updatedData.phone_number) {
      alert("Customer name and phone number are required.");
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
      const result = await api(
        `/customers/${encodeURIComponent(customer.customer_id)}`,
        {
          method: "PATCH",
          body: JSON.stringify(updatedData)
        }
      );

      const updatedCustomer = result.customer || {
        ...customer,
        ...updatedData
      };

      customers = customers.map((item) =>
        String(item.customer_id) === String(customer.customer_id)
          ? { ...item, ...updatedCustomer }
          : item
      );

      quotations = quotations.map((item) =>
        String(item.customer_id) === String(customer.customer_id)
          ? {
              ...item,
              customer_name: updatedCustomer.customer_name,
              business_name: updatedCustomer.business_name,
              phone_number: updatedCustomer.phone_number
            }
          : item
      );

      filterCustomers();
      filterQuotations();
      populateFollowupCustomers();

      alert("Customer details updated successfully.");

      showCustomerDetails({
        ...customer,
        ...updatedCustomer
      });

    } catch (error) {
      alert(error.message);

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save Changes";
    }
  });

  container.replaceChildren(form);
}

// =============================================
// CUSTOMER QUOTATION HISTORY
// =============================================

async function showCustomerQuotationHistory(customer) {
  const modal = $("#quotationModal");
  const container = $("#quotationDetails");

  if (!modal || !container) return;

  showDetailsModal("Quotation History", [
    ["Customer Name", customer.customer_name],
    ["Business Name", customer.business_name],
    ["Customer ID", customer.customer_id]
  ]);

  const loadingMessage = document.createElement("p");
  loadingMessage.textContent = "Loading quotation history...";
  loadingMessage.style.marginTop = "20px";

  container.appendChild(loadingMessage);

  try {
    const data = await api(
      `/customers/${encodeURIComponent(customer.customer_id)}/quotations`
    );

    const items = Array.isArray(data.quotations)
      ? data.quotations
      : [];

    const historyContainer = document.createElement("div");
    historyContainer.style.marginTop = "20px";

    const title = document.createElement("h3");
    title.textContent = `Quotation Requests (${items.length})`;
    title.style.color = "#d6ad60";
    title.style.marginBottom = "15px";

    historyContainer.appendChild(title);

    if (!items.length) {
      const message = document.createElement("p");
      message.textContent =
        "This customer has not submitted any quotations yet.";
      message.className = "empty-state";
      historyContainer.appendChild(message);
    } else {
      items.forEach((item, index) => {
        const card = document.createElement("div");

        card.className = "quotation-detail-item";
        card.style.marginBottom = "14px";

        const heading = document.createElement("small");
        heading.textContent =
          `Quotation ${index + 1} • ${formatDate(item.created_at)}`;

        const service = document.createElement("p");
        service.textContent = `Service: ${item.service || "—"}`;
        service.style.color = "#d6ad60";
        service.style.fontWeight = "600";

        const status = document.createElement("p");
        status.textContent =
          `Status: ${(item.status || "pending").replace(/_/g, " ")}`;

        const project = document.createElement("p");
        project.textContent = `Project: ${item.project_details || "—"}`;
        project.style.whiteSpace = "pre-wrap";

        card.append(heading, service, status, project);
        historyContainer.appendChild(card);
      });
    }

    const backButton = createButton(
      "← Back to Customer Profile",
      "secondary-button",
      () => showCustomerDetails(customer)
    );

    backButton.style.marginTop = "18px";
    historyContainer.appendChild(backButton);

    container.replaceChildren(container.firstChild, historyContainer);

    const modalHeading = modal.querySelector(".modal-header h2");
    if (modalHeading) modalHeading.textContent = "Customer Quotation History";

  } catch (error) {
    container.replaceChildren();

    const errorMessage = document.createElement("p");
    errorMessage.textContent = error.message;
    errorMessage.style.color = "#ff7777";

    const backButton = createButton(
      "← Back to Customer Profile",
      "secondary-button",
      () => showCustomerDetails(customer)
    );

    container.append(errorMessage, backButton);
  }
}

// =============================================
// CUSTOMER SEARCH
// =============================================

function filterCustomers() {
  if (!customerSearch) return;

  const searchTerm = customerSearch.value.trim().toLowerCase();

  const filtered = customers.filter((customer) => {
    const searchableText = [
      customer.customer_id,
      customer.customer_name,
      customer.business_name,
      customer.phone_number
    ].filter(Boolean).join(" ").toLowerCase();

    return searchableText.includes(searchTerm);
  });

  renderCustomers(filtered);
}

// =============================================
// RENDER CUSTOMERS
// =============================================

function renderCustomers(items) {
  const tbody = $("#allCustomers");

  if (!tbody) return;

  if (!items.length) {
    showEmptyMessage(tbody, 6, "No matching customers found.");
    return;
  }

  const rows = items.map((customer) => {
    const row = document.createElement("tr");

    row.appendChild(createCell(customer.customer_id));
    row.appendChild(createCell(customer.customer_name));
    row.appendChild(createCell(customer.business_name));
    row.appendChild(createCell(customer.phone_number));
    row.appendChild(createCell(formatDate(customer.created_at)));

    const actionCell = document.createElement("td");

    const viewButton = createButton(
      "View Details",
      "text-button",
      () => showCustomerDetails(customer)
    );

    actionCell.appendChild(viewButton);
    row.appendChild(actionCell);

    return row;
  });

  tbody.replaceChildren(...rows);
}

// =============================================
// LOAD CUSTOMERS
// =============================================

async function loadCustomers() {
  const tbody = $("#allCustomers");

  if (tbody) showEmptyMessage(tbody, 6, "Loading customers...");

  const data = await api("/customers");

  customers = Array.isArray(data.customers)
    ? data.customers
    : [];

  filterCustomers();
  populateFollowupCustomers();
}

// =============================================
// POPULATE FOLLOW-UP CUSTOMER SELECTS
// =============================================

function populateFollowupCustomers() {
  const selects = [
    $("#customerFollowupCustomer"),
    editFollowupCustomer
  ].filter(Boolean);

  selects.forEach((select) => {
    const previousValue = select.value;

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a customer";

    const options = customers.map((customer) => {
      const option = document.createElement("option");

      option.value = String(customer.customer_id);

      const name = customer.customer_name || "Unnamed customer";
      const business = customer.business_name
        ? ` - ${customer.business_name}`
        : "";

      option.textContent = `${name}${business}`;

      return option;
    });

    select.replaceChildren(placeholder, ...options);

    if (customers.some(
      (customer) => String(customer.customer_id) === previousValue
    )) {
      select.value = previousValue;
    }
  });
}

// =============================================
// CUSTOMER FOLLOW-UP MANAGEMENT
// =============================================

function isOverdueFollowup(item) {
  const date = new Date(item.follow_up_date);

  return (
    item.status === "pending" &&
    !Number.isNaN(date.getTime()) &&
    date.getTime() < Date.now()
  );
}

async function updateFollowupStatus(item, newStatus) {
  const allowedStatuses = ["pending", "completed", "cancelled"];

  if (!allowedStatuses.includes(newStatus)) {
    throw new Error("Invalid follow-up status.");
  }

  return api(
    `/followups/${encodeURIComponent(item.followup_id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status: newStatus
      })
    }
  );
}

function createFollowupStatusSelect(item) {
  const select = document.createElement("select");

  select.className = "status-select followup-status-select";
  select.setAttribute(
    "aria-label",
    `Change follow-up status for ${item.customer_name || "customer"}`
  );

  const statuses = [
    ["pending", "Pending"],
    ["completed", "Completed"],
    ["cancelled", "Cancelled"]
  ];

  statuses.forEach(([value, label]) => {
    const option = document.createElement("option");

    option.value = value;
    option.textContent = label;
    option.selected = value === item.status;

    select.appendChild(option);
  });

  select.value = item.status || "pending";

  select.addEventListener("change", async () => {
    const previousStatus = item.status || "pending";
    const newStatus = select.value;

    if (newStatus === previousStatus) return;

    const customerName = item.customer_name || "this customer";
    const confirmed = confirm(
      `Change the follow-up status for ${customerName} from ` +
      `${previousStatus} to ${newStatus}?`
    );

    if (!confirmed) {
      select.value = previousStatus;
      return;
    }

    select.disabled = true;

    try {
      await updateFollowupStatus(item, newStatus);

      item.status = newStatus;

      await Promise.all([
        loadFollowups(),
        loadStatistics()
      ]);

      alert(`Follow-up status changed to ${newStatus}.`);

    } catch (error) {
      console.error("Follow-up status update error:", error);

      select.value = previousStatus;
      alert(error.message || "Unable to update follow-up status.");

    } finally {
      select.disabled = false;
    }
  });

  return select;
}

function renderFollowups(items) {
  if (!allFollowups) return;

  if (!items.length) {
    showEmptyMessage(allFollowups, 7, "No matching follow-ups found.");
    return;
  }

  const rows = items.map((item) => {
    const row = document.createElement("tr");

    row.appendChild(createCell(item.customer_name));
    row.appendChild(createCell(item.business_name));
    row.appendChild(createCell(item.phone_number));
    row.appendChild(createCell(formatDateTime(item.follow_up_date)));

    const notesCell = createCell(item.notes || "No notes provided.");
    notesCell.style.maxWidth = "250px";
    notesCell.style.whiteSpace = "pre-wrap";
    notesCell.style.overflowWrap = "anywhere";

    row.appendChild(notesCell);

    const statusCell = document.createElement("td");
    const statusSelect = createFollowupStatusSelect(item);

    statusCell.appendChild(statusSelect);

    if (isOverdueFollowup(item)) {
      const overdueBadge = document.createElement("span");

      overdueBadge.className = "status-badge status-cancelled";
      overdueBadge.textContent = "Overdue";
      overdueBadge.style.display = "inline-block";
      overdueBadge.style.marginTop = "6px";

      statusCell.appendChild(overdueBadge);
    }

    row.appendChild(statusCell);

    const actionCell = document.createElement("td");

    if (item.status === "pending") {
      const editButton = createButton(
        "Edit",
        "secondary-button",
        () => editFollowup(item)
      );

      const completeButton = createButton(
        "Complete",
        "primary-button",
        () => completeFollowup(item, completeButton)
      );

      actionCell.append(editButton, completeButton);
    } else {
      actionCell.textContent = "—";
    }

    row.appendChild(actionCell);

    return row;
  });

  allFollowups.replaceChildren(...rows);
}

// =============================================
// FILTER FOLLOW-UPS
// =============================================

function filterFollowups() {
  const searchTerm = followupSearch
    ? followupSearch.value.trim().toLowerCase()
    : "";

  const selectedStatus = followupStatusFilter
    ? followupStatusFilter.value
    : "all";

  const filtered = followups.filter((item) => {
    const searchableText = [
      item.customer_name,
      item.business_name,
      item.phone_number,
      item.notes,
      item.status
    ].filter(Boolean).join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(searchTerm);

    let matchesStatus = true;

    if (selectedStatus === "overdue") {
      matchesStatus = isOverdueFollowup(item);
    } else if (selectedStatus !== "all") {
      matchesStatus = item.status === selectedStatus;
    }

    return matchesSearch && matchesStatus;
  });

  renderFollowups(filtered);
}

// =============================================
// LOAD FOLLOW-UPS
// =============================================

async function loadFollowups() {
  if (allFollowups) {
    showEmptyMessage(allFollowups, 7, "Loading follow-ups...");
  }

  const data = await api("/followups");

  followups = Array.isArray(data.followups)
    ? data.followups
    : [];

  filterFollowups();

  const pendingCount = followups.filter(
    (item) => item.status === "pending"
  ).length;

  setText("#followupNavCount", pendingCount);
}

// =============================================
// VALIDATE FOLLOW-UP DATE
// =============================================

function getFollowupDate(dateValue, inputType) {
  if (!dateValue || typeof dateValue !== "string") {
    return null;
  }

  if (inputType === "date") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);

    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const date = new Date(year, month - 1, day, 9, 0, 0, 0);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;
  }

  if (inputType === "datetime-local") {
    const match =
      /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(dateValue);

    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);

    const date = new Date(
      year,
      month - 1,
      day,
      hour,
      minute,
      0,
      0
    );

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getHours() !== hour ||
      date.getMinutes() !== minute
    ) {
      return null;
    }

    return date;
  }

  return null;
}

// =============================================
// SCHEDULE A FOLLOW-UP
// =============================================

if (scheduleFollowupForm) {
  scheduleFollowupForm.noValidate = true;

  scheduleFollowupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const customerSelect = $("#customerFollowupCustomer");
    const dateInput = $("#followupDate");
    const notesInput = $("#followupNotes");

    const customerId = customerSelect?.value?.trim() || "";
    const dateValue = dateInput?.value?.trim() || "";
    const notes = notesInput?.value?.trim() || "";

    const message = $("#followupFormMessage");
    const submitButton = $("#scheduleFollowupButton");

    function showFollowupMessage(text, success = false) {
      if (!message) {
        alert(text);
        return;
      }

      message.textContent = text;
      message.style.color = success ? "#4ade80" : "#ff7777";
    }

    showFollowupMessage("");

    if (!customerId) {
      showFollowupMessage("Please select a customer.");
      customerSelect?.focus();
      return;
    }

    if (!dateInput || !dateValue) {
      showFollowupMessage("Please select a follow-up date.");
      dateInput?.focus();
      return;
    }

    const followupDate = getFollowupDate(dateValue, dateInput.type);

    if (!followupDate) {
      showFollowupMessage("Please select a valid calendar date.");
      dateInput.focus();
      return;
    }

    if (followupDate.getTime() <= Date.now()) {
      showFollowupMessage("Please choose a future date.");
      dateInput.focus();
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Scheduling...";
    }

    try {
      await api("/followups", {
        method: "POST",
        body: JSON.stringify({
          customer_id: customerId,
          follow_up_date: followupDate.toISOString(),
          notes
        })
      });

      scheduleFollowupForm.reset();

      const scheduledTime = followupDate.toLocaleTimeString("en-KE", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });

      showFollowupMessage(
        `Follow-up scheduled successfully for ${scheduledTime}.`,
        true
      );

      await Promise.all([
        loadFollowups(),
        loadStatistics()
      ]);

    } catch (error) {
      console.error("Follow-up scheduling error:", error);
      showFollowupMessage(error.message || "Unable to schedule follow-up.");

    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "+ Schedule Follow-up";
      }
    }
  });
}

// =============================================
// OPEN EDIT FOLLOW-UP PANEL
// =============================================

function editFollowup(item) {
  if (
    !editFollowupPanel ||
    !editFollowupForm ||
    !editFollowupId ||
    !editFollowupCustomer ||
    !editFollowupDate ||
    !editFollowupNotes
  ) {
    alert(
      "The edit form was not found. Please add the Edit Follow-up panel to index.html."
    );
    return;
  }

  if (item.status !== "pending") {
    alert("Only pending follow-ups can be edited.");
    return;
  }

  const existingDate = new Date(item.follow_up_date);

  if (Number.isNaN(existingDate.getTime())) {
    alert("The existing follow-up date is invalid.");
    return;
  }

  const pad = (number) => String(number).padStart(2, "0");

  const localDate =
    `${existingDate.getFullYear()}-` +
    `${pad(existingDate.getMonth() + 1)}-` +
    `${pad(existingDate.getDate())}`;

  editFollowupForm.reset();

  editFollowupId.value = String(item.followup_id);
  editFollowupCustomer.value = String(item.customer_id);
  editFollowupDate.value = localDate;
  editFollowupNotes.value = item.notes || "";

  if (editFollowupMessage) {
    editFollowupMessage.textContent = "";
  }

  editFollowupPanel.hidden = false;

  editFollowupPanel.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  editFollowupCustomer.focus();
}

// =============================================
// CLOSE EDIT FOLLOW-UP PANEL
// =============================================

function closeFollowupEditor() {
  if (!editFollowupPanel || !editFollowupForm) return;

  editFollowupForm.reset();
  editFollowupPanel.hidden = true;

  if (editFollowupMessage) {
    editFollowupMessage.textContent = "";
  }

  if (saveFollowupChangesButton) {
    saveFollowupChangesButton.disabled = false;
    saveFollowupChangesButton.textContent = "Save Changes";
  }
}

if (cancelFollowupEditButton) {
  cancelFollowupEditButton.addEventListener(
    "click",
    closeFollowupEditor
  );
}

// =============================================
// SAVE EDITED FOLLOW-UP
// =============================================

if (editFollowupForm) {
  editFollowupForm.noValidate = true;

  editFollowupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = editFollowupId?.value?.trim() || "";
    const customerId = editFollowupCustomer?.value?.trim() || "";
    const dateValue = editFollowupDate?.value?.trim() || "";
    const notes = editFollowupNotes?.value?.trim() || "";

    function showEditMessage(message, success = false) {
      if (!editFollowupMessage) {
        alert(message);
        return;
      }

      editFollowupMessage.textContent = message;
      editFollowupMessage.style.color = success ? "#4ade80" : "#ff7777";
    }

    showEditMessage("");

    if (!id) {
      showEditMessage("The follow-up ID is missing. Close and try again.");
      return;
    }

    if (!customerId) {
      showEditMessage("Please select a customer.");
      editFollowupCustomer?.focus();
      return;
    }

    if (!dateValue) {
      showEditMessage("Please select a follow-up date.");
      editFollowupDate?.focus();
      return;
    }

    const updatedDate = getFollowupDate(dateValue, "date");

    if (!updatedDate) {
      showEditMessage("Please select a valid calendar date.");
      editFollowupDate?.focus();
      return;
    }

    if (updatedDate.getTime() <= Date.now()) {
      showEditMessage("Please choose a future date.");
      editFollowupDate?.focus();
      return;
    }

    if (saveFollowupChangesButton) {
      saveFollowupChangesButton.disabled = true;
      saveFollowupChangesButton.textContent = "Saving...";
    }

    try {
      const updatedData = {
        customer_id: customerId,
        follow_up_date: updatedDate.toISOString(),
        notes
      };

      await api(`/followups/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(updatedData)
      });

      showEditMessage("Follow-up updated successfully.", true);

      closeFollowupEditor();

      await Promise.all([
        loadFollowups(),
        loadStatistics()
      ]);

      alert("Follow-up updated successfully.");

    } catch (error) {
      console.error("Follow-up update error:", error);
      showEditMessage(error.message || "Unable to update follow-up.");

    } finally {
      if (saveFollowupChangesButton) {
        saveFollowupChangesButton.disabled = false;
        saveFollowupChangesButton.textContent = "Save Changes";
      }
    }
  });
}

// =============================================
// COMPLETE FOLLOW-UP
// =============================================

async function completeFollowup(item, button) {
  const confirmed = confirm(
    `Mark the follow-up for ${item.customer_name || "this customer"} as completed?`
  );

  if (!confirmed) return;

  if (button) {
    button.disabled = true;
    button.textContent = "Updating...";
  }

  try {
    await api(
      `/followups/${encodeURIComponent(item.followup_id)}/complete`,
      { method: "PATCH" }
    );

    await Promise.all([
      loadFollowups(),
      loadStatistics()
    ]);

  } catch (error) {
    alert(error.message);

    if (button) {
      button.disabled = false;
      button.textContent = "Complete";
    }
  }
}

// =============================================
// COMMUNICATIONS MANAGEMENT
// =============================================

function normalizeCommunicationValue(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function communicationMatchesFilter(value, filter) {
  if (filter === "all") return true;

  const normalized = normalizeCommunicationValue(value);

  if (filter === "call") {
    return ["call", "phone", "phone_call"].includes(normalized);
  }

  return normalized === filter;
}

function updateCommunicationSummary(items) {
  const total = items.length;

  const whatsapp = items.filter((item) =>
    normalizeCommunicationValue(item.communication_type) === "whatsapp"
  ).length;

  const successful = items.filter((item) =>
    normalizeCommunicationValue(item.outcome) === "successful"
  ).length;

  const followup = items.filter((item) =>
    normalizeCommunicationValue(item.outcome) === "follow_up_needed"
  ).length;

  setText("#communicationRecordsCount", total);
  setText("#communicationWhatsappCount", whatsapp);
  setText("#communicationSuccessfulCount", successful);
  setText("#communicationFollowupCount", followup);
}

function filterCommunications() {
  const searchTerm = communicationSearch
    ? communicationSearch.value.trim().toLowerCase()
    : "";

  const selectedMethod = communicationMethodFilter
    ? communicationMethodFilter.value
    : "all";

  const selectedOutcome = communicationOutcomeFilter
    ? communicationOutcomeFilter.value
    : "all";

  const filtered = communications.filter((item) => {
    const searchableText = [
      item.customer_name,
      item.business_name,
      item.phone_number,
      item.communication_type,
      item.outcome,
      item.notes
    ].filter(Boolean).join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(searchTerm);

    const matchesMethod = communicationMatchesFilter(
      item.communication_type,
      selectedMethod
    );

    const matchesOutcome = communicationMatchesFilter(
      item.outcome,
      selectedOutcome
    );

    return matchesSearch && matchesMethod && matchesOutcome;
  });

  renderCommunications(filtered);
}

function showCommunicationDetails(item) {
  const fields = [
    ["Customer Name", item.customer_name],
    ["Business Name", item.business_name],
    ["Phone Number", item.phone_number],
    ["Communication Method", item.communication_type],
    ["Outcome", item.outcome],
    ["Contact Date", formatDateTime(item.contacted_at)],
    ["Conversation Notes", item.notes || "No notes provided.", true]
  ];

  showDetailsModal("Communication Details", fields);

  const container = $("#quotationDetails");

  if (!container) return;

  const phone = String(item.phone_number || "").trim();
  const whatsappNumber = normalizeKenyanPhone(phone);

  if (!whatsappNumber) return;

  const actions = document.createElement("div");

  actions.style.display = "flex";
  actions.style.flexWrap = "wrap";
  actions.style.gap = "10px";
  actions.style.marginTop = "20px";

  const whatsappButton = createButton(
    "Open WhatsApp",
    "whatsapp-button",
    () => {
      window.open(
        `https://wa.me/${whatsappNumber}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  );

  actions.appendChild(whatsappButton);
  container.appendChild(actions);
}

function renderCommunications(items) {
  const tbody = allCommunications;

  if (!tbody) return;

  if (!items.length) {
    showEmptyMessage(
      tbody,
      8,
      communications.length
        ? "No communications match your filters."
        : "No customer communications have been recorded yet."
    );

    return;
  }

  const rows = items.map((item) => {
    const row = document.createElement("tr");

    row.appendChild(createCell(item.customer_name));
    row.appendChild(createCell(item.business_name));
    row.appendChild(createCell(item.phone_number));
    row.appendChild(createCell(item.communication_type));
    row.appendChild(createCell(item.outcome));

    const notesCell = createCell(item.notes || "No notes provided.");

    notesCell.style.maxWidth = "250px";
    notesCell.style.whiteSpace = "pre-wrap";
    notesCell.style.overflowWrap = "anywhere";

    row.appendChild(notesCell);
    row.appendChild(createCell(formatDateTime(item.contacted_at)));

    const actionCell = document.createElement("td");
    actionCell.className = "communication-actions";

    const viewButton = createButton(
      "View",
      "secondary-button",
      () => showCommunicationDetails(item)
    );

    actionCell.appendChild(viewButton);

    const whatsappNumber = normalizeKenyanPhone(item.phone_number);

    if (whatsappNumber) {
      const whatsappButton = createButton(
        "WhatsApp",
        "whatsapp-button",
        () => {
          window.open(
            `https://wa.me/${whatsappNumber}`,
            "_blank",
            "noopener,noreferrer"
          );
        }
      );

      actionCell.appendChild(whatsappButton);
    }

    row.appendChild(actionCell);

    return row;
  });

  tbody.replaceChildren(...rows);
}

async function loadCommunications() {
  if (!allCommunications) {
    console.error("Communications table was not found in index.html.");
    return;
  }

  showEmptyMessage(
    allCommunications,
    8,
    "Loading customer communications..."
  );

  const data = await api("/communications");

  communications = Array.isArray(data.communications)
    ? data.communications
    : [];

  updateCommunicationSummary(communications);
  filterCommunications();
}

// =============================================
// QUOTATION SEARCH AND FILTER
// =============================================

function filterQuotations() {
  if (!quotationSearch || !quotationStatusFilter) return;

  const searchTerm = quotationSearch.value.trim().toLowerCase();
  const selectedStatus = quotationStatusFilter.value;

  const filtered = quotations.filter((item) => {
    const searchableText = [
      item.customer_id,
      item.customer_name,
      item.business_name,
      item.phone_number,
      item.service,
      item.project_details,
      item.status
    ].filter(Boolean).join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(searchTerm);

    const matchesStatus =
      selectedStatus === "all" || item.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  renderAllQuotations(filtered);
}

// =============================================
// RENDER ALL QUOTATIONS
// =============================================

function renderAllQuotations(items) {
  const tbody = $("#allQuotations");

  if (!tbody) return;

  if (!items.length) {
    showEmptyMessage(tbody, 9, "No matching quotation requests found.");
    return;
  }

  const rows = items.map((item) => {
    const row = document.createElement("tr");

    row.appendChild(createCell(item.customer_id));
    row.appendChild(createCell(item.customer_name));
    row.appendChild(createCell(item.business_name));
    row.appendChild(createCell(item.phone_number));
    row.appendChild(createCell(item.service));

    const details = document.createElement("td");
    details.textContent = item.project_details || "—";
    details.title = item.project_details || "";
    row.appendChild(details);

    row.appendChild(createCell(formatDate(item.created_at)));

    const statusCell = document.createElement("td");
    const select = document.createElement("select");

    select.className = "status-select";

    const statuses = [
      ["pending", "Pending"],
      ["in_review", "In Review"],
      ["completed", "Completed"],
      ["cancelled", "Cancelled"]
    ];

    statuses.forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      option.selected = value === (item.status || "pending");
      select.appendChild(option);
    });

    select.addEventListener("change", async () => {
      const previousStatus = item.status || "pending";
      const newStatus = select.value;

      select.disabled = true;

      try {
        await api(
          `/quotations/${encodeURIComponent(item.id)}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus })
          }
        );

        item.status = newStatus;

        await loadStatistics();

        renderRecentQuotations(quotations);
        filterQuotations();

      } catch (error) {
        alert(error.message);
        select.value = previousStatus;

      } finally {
        select.disabled = false;
      }
    });

    statusCell.appendChild(select);
    row.appendChild(statusCell);

    const actionCell = document.createElement("td");

    const viewButton = createButton(
      "View Details",
      "text-button",
      () => showQuotationDetails(item)
    );

    actionCell.appendChild(viewButton);
    row.appendChild(actionCell);

    return row;
  });

  tbody.replaceChildren(...rows);
}

// =============================================
// LOAD QUOTATIONS
// =============================================

async function loadQuotations() {
  const recentTable = $("#recentQuotations");
  const allTable = $("#allQuotations");

  showEmptyMessage(recentTable, 5, "Loading quotation requests...");
  showEmptyMessage(allTable, 9, "Loading quotation requests...");

  const data = await api("/quotations");

  quotations = Array.isArray(data.quotations)
    ? data.quotations
    : [];

  renderRecentQuotations(quotations);
  filterQuotations();
}

// =============================================
// WHATSAPP CONVERSATION MONITOR
// =============================================

// Display messages in the WhatsApp dashboard.
function showWhatsAppMessage(text, success = false) {
  if (!whatsappAdminMessage) return;

  whatsappAdminMessage.textContent = text;
  whatsappAdminMessage.style.color = success
    ? "#4ade80"
    : "#ff7777";
}

// Format the conversation preview.
function formatWhatsAppPreview(text) {
  if (!text) return "No message content";

  return String(text)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

// Render the conversation list.
function renderWhatsAppConversations(items) {
  if (!whatsappConversationList) return;

  if (!items.length) {
    const empty = document.createElement("p");

    empty.className = "empty-state";
    empty.textContent = whatsappConversations.length
      ? "No conversations match your search."
      : "No WhatsApp conversations found.";

    whatsappConversationList.replaceChildren(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "whatsapp-conversation-item";

    if (String(item.phone_number) === selectedWhatsAppPhone) {
      button.classList.add("active");
    }

    const phone = document.createElement("strong");
    phone.textContent = item.phone_number || "Unknown number";

    const preview = document.createElement("p");
    preview.textContent = formatWhatsAppPreview(item.last_message);

    const details = document.createElement("small");
    details.textContent =
      `${Number(item.message_count) || 0} messages · ` +
      formatDateTime(item.last_activity);

    button.append(phone, preview, details);

    button.addEventListener("click", () => {
      selectWhatsAppConversation(item.phone_number);
    });

    fragment.appendChild(button);
  });

  whatsappConversationList.replaceChildren(fragment);
}

// Filter conversations using the search input.
function filterWhatsAppConversations() {
  const searchTerm = whatsappSearch
    ? whatsappSearch.value.trim().toLowerCase()
    : "";

  const filtered = whatsappConversations.filter((item) => {
    const phone = String(item.phone_number || "").toLowerCase();

    const lastMessage = String(item.last_message || "")
      .toLowerCase();

    return (
      phone.includes(searchTerm) ||
      lastMessage.includes(searchTerm)
    );
  });

  renderWhatsAppConversations(filtered);
}

// Render messages inside the selected conversation.
function renderWhatsAppMessages(messages) {
  if (!whatsappChatMessages) return;

  if (!Array.isArray(messages) || messages.length === 0) {
    const empty = document.createElement("p");

    empty.className = "empty-state";
    empty.textContent = "No messages found in this conversation.";

    whatsappChatMessages.replaceChildren(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  messages.forEach((message) => {
    const direction = String(message.direction || "").toLowerCase();

    const isOutgoing = [
      "outgoing",
      "sent",
      "outbound"
    ].includes(direction);

    const messageWrapper = document.createElement("div");

    messageWrapper.className = isOutgoing
      ? "whatsapp-message outgoing"
      : "whatsapp-message incoming";

    const bubble = document.createElement("div");
    bubble.className = "whatsapp-message-bubble";

    const messageText = document.createElement("p");

    messageText.textContent =
      message.message_text ||
      message.text ||
      message.body ||
      message.caption ||
      (message.message_type
        ? `[${message.message_type} message]`
        : "Message content unavailable.");

    const timestamp = document.createElement("small");

    timestamp.textContent = formatDateTime(
      message.created_at ||
      message.timestamp ||
      message.sent_at
    );

    bubble.append(messageText, timestamp);
    messageWrapper.appendChild(bubble);
    fragment.appendChild(messageWrapper);
  });

  whatsappChatMessages.replaceChildren(fragment);

  // Scroll to the latest message after rendering.
  whatsappChatMessages.scrollTop = whatsappChatMessages.scrollHeight;
}

// Load messages for the selected WhatsApp conversation.
async function loadWhatsAppMessages(phone) {
  if (!phone) return;

  const requestId = ++whatsappMessageRequest;
  const requestedPhone = String(phone);

  if (whatsappChatMessages) {
    const loading = document.createElement("p");

    loading.className = "empty-state";
    loading.textContent = "Loading messages...";

    whatsappChatMessages.replaceChildren(loading);
  }

  try {
    const data = await api(
      `/whatsapp/conversations/${encodeURIComponent(requestedPhone)}/messages`
    );

    // Ignore a response if the user selected another conversation
    // while this request was still loading.
    if (
      requestId !== whatsappMessageRequest ||
      requestedPhone !== selectedWhatsAppPhone
    ) {
      return;
    }

    const messages = Array.isArray(data.messages)
      ? data.messages
      : Array.isArray(data.conversation?.messages)
        ? data.conversation.messages
        : [];

    renderWhatsAppMessages(messages);

    if (whatsappChatCustomer) {
      whatsappChatCustomer.textContent = requestedPhone;
    }

    if (whatsappChatSubtitle) {
      whatsappChatSubtitle.textContent =
        `${messages.length} messages`;
    }

    showWhatsAppMessage("");

  } catch (error) {
    if (
      requestId !== whatsappMessageRequest ||
      requestedPhone !== selectedWhatsAppPhone
    ) {
      return;
    }

    console.error("WhatsApp messages loading error:", error);

    if (whatsappChatMessages) {
      const errorElement = document.createElement("p");

      errorElement.className = "empty-state";
      errorElement.textContent =
        error.message || "Unable to load WhatsApp messages.";

      whatsappChatMessages.replaceChildren(errorElement);
    }

    showWhatsAppMessage(error.message || "Unable to load messages.");
  }
}

// Load all WhatsApp conversations.
async function loadWhatsAppConversations() {
  if (whatsappConversationList) {
    const loading = document.createElement("p");

    loading.className = "empty-state";
    loading.textContent = "Loading WhatsApp conversations...";

    whatsappConversationList.replaceChildren(loading);
  }

  try {
    const data = await api("/whatsapp/conversations");

    whatsappConversations = Array.isArray(data.conversations)
      ? data.conversations
      : [];

    const totalMessages = whatsappConversations.reduce(
      (total, item) => total + (Number(item.message_count) || 0),
      0
    );

    setText(
      "#whatsappConversationCount",
      data.total ?? whatsappConversations.length
    );

    setText("#whatsappMessageCount", totalMessages);
    setText("#whatsappNavCount", whatsappConversations.length);

    filterWhatsAppConversations();

    if (selectedWhatsAppPhone) {
      const exists = whatsappConversations.some(
        (item) => String(item.phone_number) === selectedWhatsAppPhone
      );

      if (exists) {
        await loadWhatsAppMessages(selectedWhatsAppPhone);
      } else {
        // Invalidate any request for the conversation that disappeared.
        whatsappMessageRequest++;
        selectedWhatsAppPhone = "";

        if (whatsappChatCustomer) {
          whatsappChatCustomer.textContent = "Select a conversation";
        }

        if (whatsappChatSubtitle) {
          whatsappChatSubtitle.textContent = "WhatsApp message history";
        }

        if (whatsappChatMessages) {
          const empty = document.createElement("p");

          empty.className = "empty-state";
          empty.textContent =
            "Select a customer conversation to view messages.";

          whatsappChatMessages.replaceChildren(empty);
        }
      }
    } else if (whatsappChatMessages) {
      const empty = document.createElement("p");

      empty.className = "empty-state";
      empty.textContent =
        "Select a customer conversation to view messages.";

      whatsappChatMessages.replaceChildren(empty);
    }

    showWhatsAppMessage("");

  } catch (error) {
    console.error("WhatsApp conversations loading error:", error);

    showWhatsAppMessage(
      error.message || "Unable to load WhatsApp conversations."
    );

    throw error;
  }
}

// Select a conversation and load its messages.
async function selectWhatsAppConversation(phone) {
  if (!phone) return;

  selectedWhatsAppPhone = String(phone);

  // Invalidate requests belonging to the previously selected conversation.
  whatsappMessageRequest++;

  filterWhatsAppConversations();

  if (whatsappChatCustomer) {
    whatsappChatCustomer.textContent = selectedWhatsAppPhone;
  }

  if (whatsappChatSubtitle) {
    whatsappChatSubtitle.textContent = "WhatsApp message history";
  }

  await loadWhatsAppMessages(selectedWhatsAppPhone);
}

// =============================================
// WHATSAPP SEARCH EVENT
// =============================================

if (whatsappSearch) {
  whatsappSearch.addEventListener(
    "input",
    filterWhatsAppConversations
  );
}

// =============================================
// REFRESH WHATSAPP CONVERSATIONS
// =============================================

if (refreshWhatsAppButton) {
  refreshWhatsAppButton.addEventListener("click", async () => {
    refreshWhatsAppButton.disabled = true;
    refreshWhatsAppButton.textContent = "Refreshing...";

    try {
      await loadWhatsAppConversations();
    } catch (error) {
      console.error("WhatsApp refresh error:", error);
    } finally {
      refreshWhatsAppButton.disabled = false;
      refreshWhatsAppButton.textContent = "↻ Refresh";
    }
  });
}

// =============================================
// CLOSE MODAL
// =============================================

function closeQuotationDetails() {
  const modal = $("#quotationModal");

  if (modal) modal.hidden = true;
}

// =============================================
// EXPORT QUOTATIONS TO CSV
// =============================================

function exportQuotationsToCSV() {
  if (!quotations.length) {
    alert("There are no quotations available to export.");
    return;
  }

  const headers = [
    "Customer ID",
    "Customer Name",
    "Business Name",
    "Phone Number",
    "Service",
    "Project Details",
    "Status",
    "Submission Date"
  ];

  const rows = quotations.map((item) => [
    item.customer_id,
    item.customer_name,
    item.business_name,
    item.phone_number,
    item.service,
    item.project_details,
    item.status,
    item.created_at
  ]);

  function escapeCSV(value) {
    let text = String(value ?? "");

    if (/^[\s]*[=+\-@]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(","))
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  const date = new Date().toISOString().split("T")[0];

  link.href = url;
  link.download = `DIGITECH_Quotations_${date}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

// =============================================
// LOAD DASHBOARD
// =============================================

async function loadDashboard() {
  const results = await Promise.allSettled([
    loadStatistics(),
    loadQuotations(),
    loadFollowups()
  ]);

  const errors = results
    .filter((result) => result.status === "rejected")
    .map((result) => result.reason);

  if (errors.length) {
    errors.forEach((error) => {
      console.error("Dashboard loading error:", error);
    });

    alert(
      "Some dashboard information could not be loaded. " +
      "Please check your database connection and refresh."
    );
  }
}

// =============================================
// ADMIN LOGIN
// =============================================

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (loginError) loginError.textContent = "";

    if (loginButton) {
      loginButton.disabled = true;
      loginButton.textContent = "Signing in...";
    }

    const username = $("#username")?.value.trim() || "";
    const password = $("#password")?.value || "";

    try {
      await api("/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
      });

      loginForm.reset();
      showDashboard();

      await loadDashboard();

    } catch (error) {
      if (loginError) loginError.textContent = error.message;

    } finally {
      if (loginButton) {
        loginButton.disabled = false;
        loginButton.textContent = "Sign In";
      }
    }
  });
}

// =============================================
// ADMIN LOGOUT
// =============================================

const logoutButton = $("#logoutButton");

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;

    try {
      await api("/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout error:", error);
    }

    showLogin();
    logoutButton.disabled = false;
  });
}

// =============================================
// SIDEBAR NAVIGATION
// =============================================

document.querySelectorAll("[data-section]").forEach((button) => {
  button.addEventListener("click", () => {
    navigateToSection(button.dataset.section);
  });
});

// =============================================
// CLICKABLE DASHBOARD STATISTICS
// =============================================

document.querySelectorAll("[data-stat-action]").forEach((card) => {
  card.addEventListener("click", () => {
    const action = card.dataset.statAction;

    if (action === "customers") {
      navigateToSection("customers");
      return;
    }

    if (action === "all") {
      if (quotationStatusFilter) quotationStatusFilter.value = "all";
      navigateToSection("quotations");
      return;
    }

    if (action === "pending" || action === "completed") {
      if (quotationStatusFilter) quotationStatusFilter.value = action;
      navigateToSection("quotations");
    }
  });

  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      card.click();
    }
  });
});

// =============================================
// SEARCH INPUT EVENTS
// =============================================

if (quotationSearch) {
  quotationSearch.addEventListener("input", filterQuotations);
}

if (quotationStatusFilter) {
  quotationStatusFilter.addEventListener("change", filterQuotations);
}

if (customerSearch) {
  customerSearch.addEventListener("input", filterCustomers);
}

if (followupSearch) {
  followupSearch.addEventListener("input", filterFollowups);
}

if (followupStatusFilter) {
  followupStatusFilter.addEventListener("change", filterFollowups);
}

// =============================================
// COMMUNICATION FILTER EVENTS
// =============================================

if (communicationSearch) {
  communicationSearch.addEventListener("input", filterCommunications);
}

if (communicationMethodFilter) {
  communicationMethodFilter.addEventListener("change", filterCommunications);
}

if (communicationOutcomeFilter) {
  communicationOutcomeFilter.addEventListener("change", filterCommunications);
}

if (clearCommunicationFilters) {
  clearCommunicationFilters.addEventListener("click", () => {
    if (communicationSearch) {
      communicationSearch.value = "";
    }

    if (communicationMethodFilter) {
      communicationMethodFilter.value = "all";
    }

    if (communicationOutcomeFilter) {
      communicationOutcomeFilter.value = "all";
    }

    filterCommunications();

    const message = $("#communicationMessage");

    if (message) {
      message.textContent = "Filters cleared.";
    }
  });
}

// =============================================
// REFRESH DASHBOARD
// =============================================

const refreshButton = $("#refreshButton");

if (refreshButton) {
  refreshButton.addEventListener("click", async () => {
    refreshButton.disabled = true;
    refreshButton.textContent = "Refreshing...";

    try {
      await loadDashboard();
    } finally {
      refreshButton.disabled = false;
      refreshButton.textContent = "↻ Refresh";
    }
  });
}

// =============================================
// REFRESH CUSTOMERS
// =============================================

const refreshCustomersButton = $("#refreshCustomersButton");

if (refreshCustomersButton) {
  refreshCustomersButton.addEventListener("click", async () => {
    refreshCustomersButton.disabled = true;
    refreshCustomersButton.textContent = "Refreshing...";

    try {
      await loadCustomers();
    } catch (error) {
      alert(error.message);
    } finally {
      refreshCustomersButton.disabled = false;
      refreshCustomersButton.textContent = "↻ Refresh";
    }
  });
}

// =============================================
// REFRESH COMMUNICATIONS
// =============================================

const refreshCommunicationsButton = $("#refreshCommunicationsButton");

if (refreshCommunicationsButton) {
  refreshCommunicationsButton.addEventListener("click", async () => {
    refreshCommunicationsButton.disabled = true;
    refreshCommunicationsButton.textContent = "Refreshing...";

    try {
      await Promise.all([
        loadCommunications(),
        loadStatistics()
      ]);
    } catch (error) {
      console.error("Communications refresh error:", error);
      alert(error.message);
    } finally {
      refreshCommunicationsButton.disabled = false;
      refreshCommunicationsButton.textContent = "↻ Refresh";
    }
  });
}

// =============================================
// REFRESH FOLLOW-UPS
// =============================================

const refreshFollowupsButton = $("#refreshFollowupsButton");

if (refreshFollowupsButton) {
  refreshFollowupsButton.addEventListener("click", async () => {
    refreshFollowupsButton.disabled = true;
    refreshFollowupsButton.textContent = "Refreshing...";

    try {
      await Promise.all([
        loadFollowups(),
        loadStatistics()
      ]);
    } catch (error) {
      alert(error.message);
    } finally {
      refreshFollowupsButton.disabled = false;
      refreshFollowupsButton.textContent = "↻ Refresh";
    }
  });
}

// =============================================
// EXPORT BUTTON
// =============================================

const exportQuotationsButton = $("#exportQuotationsButton");

if (exportQuotationsButton) {
  exportQuotationsButton.addEventListener(
    "click",
    exportQuotationsToCSV
  );
}

// =============================================
// MODAL CONTROLS
// =============================================

const closeModalButton = $("#closeQuotationModal");
const quotationModal = $("#quotationModal");

if (closeModalButton) {
  closeModalButton.addEventListener("click", closeQuotationDetails);
}

if (quotationModal) {
  quotationModal.addEventListener("click", (event) => {
    if (event.target === quotationModal) {
      closeQuotationDetails();
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeQuotationDetails();
  }
});

// =============================================
// CHECK EXISTING ADMIN SESSION
// =============================================

async function initializeDashboard() {
  try {
    const data = await api("/auth/status");

    if (data.authenticated) {
      showDashboard();
      await loadDashboard();
    } else {
      showLogin();
    }

  } catch (error) {
    console.error("Authentication check failed:", error.message);
    showLogin();
  }
}

// =============================================
// START APPLICATION
// =============================================

initializeDashboard();