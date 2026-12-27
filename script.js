/*
 * CASHDROP TABLE
 * Editable values are stored in localStorage on this device.
 * Status keys: claimed, pending, expired.
 */

const CASHDROP_STORAGE_KEY = "cashdrop_table_data_v1";

const statusConfig = {
  claimed: { label: "Sudah Diklaim", icon: "bi-check-lg", className: "is-claimed" },
  pending: { label: "Menunggu Klaim", icon: "bi-clock", className: "is-pending" },
  expired: { label: "Kadaluwarsa", icon: "bi-x-circle", className: "is-expired" }
};

const defaultPhones = [
  "+62 853-4112-4561",
  "+62 852-6734-1928",
  "+62 812-4567-9031",
  "+62 895-3214-6782",
  "+62 857-9043-2165"
];

const defaultAmounts = [5000000, 3333777, 2500000, 1888000, 1000000];
const defaultStatuses = ["claimed", "pending", "claimed", "claimed", "expired"];

function toLocalDateTimeInput(date) {
  const pad = value => String(value).padStart(2, "0");
  return [
    date.getFullYear(),
    "-",
    pad(date.getMonth() + 1),
    "-",
    pad(date.getDate()),
    "T",
    pad(date.getHours()),
    ":",
    pad(date.getMinutes())
  ].join("");
}

function formatDisplayDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak valid";
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
                  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const pad = number => String(number).padStart(2, "0");
  return `${pad(date.getDate())} ${months[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createDefaultData() {
  const now = Date.now();
  return defaultPhones.map((whatsapp, index) => ({
    whatsapp,
    amount: defaultAmounts[index],
    // Initial sample times follow the device's current local date/time.
    date: toLocalDateTimeInput(new Date(now - index * 15 * 60 * 1000)),
    status: defaultStatuses[index]
  }));
}

function loadCashdropData() {
  try {
    const saved = localStorage.getItem(CASHDROP_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === 5) return parsed;
    }
  } catch (error) {
    console.warn("Data Cashdrop tersimpan tidak dapat dibaca:", error);
  }
  return createDefaultData();
}

let cashdropData = loadCashdropData();

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0
});

function formatRupiah(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "Rp 0";
  return `Rp ${rupiahFormatter.format(numericValue)}`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function renderCashdropTable(rows) {
  const tbody = document.getElementById("cashdropRows");
  if (!tbody) return;

  tbody.innerHTML = rows.map((item, index) => {
    const status = statusConfig[item.status] || statusConfig.pending;
    return `
      <tr>
        <td>${index + 1}</td>
        <td><span class="cashdrop-phone-badge">${escapeHTML(item.whatsapp)}</span></td>
        <td><span class="cashdrop-amount">${formatRupiah(item.amount)}</span></td>
        <td><span class="cashdrop-date">${escapeHTML(formatDisplayDate(item.date))}</span></td>
        <td>
          <span class="cashdrop-status ${status.className}">
            <i class="bi ${status.icon}" aria-hidden="true"></i>
            <span>${status.label}</span>
          </span>
        </td>
      </tr>
    `;
  }).join("");
}

function renderEditorRows() {
  const editor = document.getElementById("cashdropEditorRows");
  if (!editor) return;

  editor.innerHTML = cashdropData.map((item, index) => `
    <fieldset class="cashdrop-editor-card" data-editor-index="${index}">
      <legend>Data nomor ${index + 1}</legend>
      <label class="cashdrop-field">
        <span>Nomor Terpilih / WhatsApp</span>
        <input type="text" name="whatsapp-${index}" value="${escapeHTML(item.whatsapp)}"
               placeholder="+62 8xx-xxxx-xxxx" autocomplete="off" required>
      </label>
      <div class="cashdrop-editor-grid">
        <label class="cashdrop-field">
          <span>Nominal Klaim (Rp)</span>
          <input type="number" name="amount-${index}" min="0" step="1"
                 value="${Number(item.amount) || 0}" required>
        </label>
        <label class="cashdrop-field">
          <span>Status Klaim</span>
          <select name="status-${index}">
            <option value="claimed" ${item.status === "claimed" ? "selected" : ""}>Sudah Diklaim</option>
            <option value="pending" ${item.status === "pending" ? "selected" : ""}>Menunggu Klaim</option>
            <option value="expired" ${item.status === "expired" ? "selected" : ""}>Kadaluwarsa</option>
          </select>
        </label>
      </div>
      <label class="cashdrop-field">
        <span>Tanggal & Waktu Terpilih</span>
        <input type="datetime-local" name="date-${index}" value="${escapeHTML(item.date)}" required>
      </label>
    </fieldset>
  `).join("");
}

function openSettings() {
  renderEditorRows();
  const modal = document.getElementById("cashdropSettingsModal");
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("cashdrop-modal-open");
}

function closeSettings() {
  const modal = document.getElementById("cashdropSettingsModal");
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("cashdrop-modal-open");
}

function saveSettings(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const nextData = cashdropData.map((item, index) => {
    const whatsapp = form.elements[`whatsapp-${index}`].value.trim();
    const amount = Number(form.elements[`amount-${index}`].value);
    const date = form.elements[`date-${index}`].value;
    const status = form.elements[`status-${index}`].value;

    if (!whatsapp) throw new Error(`Nomor terpilih pada baris ${index + 1} belum diisi.`);
    if (!Number.isFinite(amount) || amount < 0) throw new Error(`Nominal baris ${index + 1} tidak valid.`);
    if (!date || Number.isNaN(new Date(date).getTime())) throw new Error(`Tanggal baris ${index + 1} tidak valid.`);

    return { whatsapp, amount, date, status };
  });

  cashdropData = nextData;
  try {
    localStorage.setItem(CASHDROP_STORAGE_KEY, JSON.stringify(cashdropData));
  } catch (error) {
    console.warn("Tidak dapat menyimpan data ke localStorage:", error);
  }

  renderCashdropTable(cashdropData);
  closeSettings();
}

function resetSettings() {
  if (!window.confirm("Kembalikan data ke contoh awal? Tanggal akan mengikuti waktu perangkat saat ini.")) return;
  cashdropData = createDefaultData();
  try {
    localStorage.removeItem(CASHDROP_STORAGE_KEY);
  } catch (error) {
    console.warn("Tidak dapat menghapus data tersimpan:", error);
  }
  renderCashdropTable(cashdropData);
  renderEditorRows();
}

document.addEventListener("DOMContentLoaded", () => {
  renderCashdropTable(cashdropData);

  document.getElementById("openCashdropSettings")?.addEventListener("click", openSettings);
  document.querySelectorAll("[data-close-settings]").forEach(element => {
    element.addEventListener("click", closeSettings);
  });
  document.getElementById("cashdropSettingsForm")?.addEventListener("submit", event => {
    try {
      saveSettings(event);
    } catch (error) {
      window.alert(error.message);
    }
  });
  document.getElementById("resetCashdropData")?.addEventListener("click", resetSettings);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeSettings();
  });
});
