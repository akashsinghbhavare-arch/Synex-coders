/* ============================================================
   govt.js — Government Dashboard Logic
   ============================================================
   Firebase Firestore integration for:
   - Viewing issues forwarded by admin
   - Approving / rejecting issues
   - Assigning sanction amounts
   - Department work tracking (Started / In Progress / Completed)
   - User list & analytics
   ============================================================ */

// ─── Firebase Configuration ───
const firebaseConfig = {
  apiKey: "AIzaSyDzQ0y0pZ4XP6zzuU9mPbBapeUwOt4M0fU",
  authDomain: "civictech-46150.firebaseapp.com",
  databaseURL: "https://civictech-46150-default-rtdb.firebaseio.com",
  projectId: "civictech-46150",
  storageBucket: "civictech-46150.firebasestorage.app",
  messagingSenderId: "165516201717",
  appId: "1:165516201717:web:86c8cb634bf8ae379effbc",
  measurementId: "G-DYDDJGSPVF"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
  console.log("✅ Firebase initialized for Govt Panel");
} else {
  console.log("✅ Firebase already initialized — reusing existing app");
}

const db = firebase.firestore();
console.log("✅ Firestore ready — project:", firebase.app().options.projectId);

// ─── Global State ───
let allIssues = [];
let allUsers = [];
let allRewards = [];
let allRedemptions = [];
let allFundRequests = [];
let pendingSanctionId = null; // Issue ID waiting for sanction input
let pendingFundApproveId = null; // Fund request ID awaiting approval
let chartDashStatus = null;
let chartDashCategory = null;
let chartAnalyticsStatus = null;
let chartAnalyticsCategory = null;
let chartSanctionsTrend = null;
let chartFundRequestsTrend = null;

// ═══════════════════════════════════════
//  ACCESS CHECK
// ═══════════════════════════════════════
function checkGovtAccess() {
  const isGovt = localStorage.getItem("govt");
  console.log("🔐 Checking govt access — localStorage 'govt':", isGovt);
  if (isGovt === "true") {
    console.log("✅ Govt access granted");
    return true;
  } else {
    console.warn("⚠️ Govt access denied — redirecting to login");
    window.location.href = "govt-login.html";
    return false;
  }
}

// ═══════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════
const sections = {
  dashboard: { title: "Dashboard", subtitle: "Government overview of civic issues and work progress" },
  issues: { title: "Forwarded Issues", subtitle: "Review issues forwarded by the Admin panel" },
  department: { title: "Department Work", subtitle: "Track work progress on approved issues" },
  users: { title: "Users", subtitle: "Registered platform users" },
  rewards: { title: "Rewards Management", subtitle: "View rewards catalog and redemption history" },
  "fund-requests": { title: "Fund Requests", subtitle: "Review and manage fund requests from Admin" },
  "funding-analytics": { title: "Funding Analytics", subtitle: "Sanctions and fund request trends with weekly, monthly, yearly breakdowns" },
  analytics: { title: "Analytics", subtitle: "Visual insights into issue trends" }
};

function navigateTo(sectionId) {
  console.log("📍 Navigating to:", sectionId);
  document.querySelectorAll(".nav-item[data-section]").forEach((item) => {
    item.classList.toggle("active", item.dataset.section === sectionId);
  });
  document.querySelectorAll(".section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `section-${sectionId}`);
  });
  const info = sections[sectionId];
  if (info) {
    document.getElementById("page-title").textContent = info.title;
    document.getElementById("page-subtitle").textContent = info.subtitle;
  }
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebar-overlay").classList.remove("active");
}

// ═══════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="material-symbols-outlined">${
      type === "success" ? "check_circle" : type === "error" ? "error" : "info"
    }</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("toast-exit");
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ═══════════════════════════════════════
//  FETCH DATA
// ═══════════════════════════════════════
async function fetchIssues() {
  console.log("📥 Fetching issues from Firestore…");
  try {
    const snapshot = await db.collection("issues").orderBy("createdAt", "desc").get();
    allIssues = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allIssues.length} issues`);
    return allIssues;
  } catch (err) {
    console.error("❌ Error fetching issues:", err);
    showToast("Failed to load issues", "error");
    return [];
  }
}

async function fetchUsers() {
  console.log("📥 Fetching users from Firestore…");
  try {
    const snapshot = await db.collection("users").get();
    allUsers = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allUsers.length} users`);
    return allUsers;
  } catch (err) {
    console.error("❌ Error fetching users:", err);
    showToast("Failed to load users", "error");
    return [];
  }
}

// ═══════════════════════════════════════
//  LOCATION HELPER (same fix as admin)
// ═══════════════════════════════════════
function getLocationDisplay(issue) {
  if (typeof issue.location === "string" && issue.location.trim()) {
    return issue.location;
  }
  if (issue.location && typeof issue.location === "object") {
    const lat = issue.location.lat ?? issue.location.latitude ?? null;
    const lng = issue.location.lng ?? issue.location.longitude ?? null;
    if (lat !== null && lng !== null) return `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`;
  }
  const lat = issue.lat ?? issue.latitude ?? null;
  const lng = issue.lng ?? issue.longitude ?? null;
  if (lat !== null && lng !== null) return `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`;
  return "—";
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// ═══════════════════════════════════════
//  RENDER: DASHBOARD STATS
// ═══════════════════════════════════════
function renderStats() {
  const forwarded = allIssues.filter((i) => (i.status || '').toLowerCase() === "forwarded to government").length;
  const approved = allIssues.filter((i) => (i.status || '').toLowerCase() === "approved by government").length;
  const inWork = allIssues.filter((i) =>
    (i.status || '').toLowerCase() === "approved by government" && i.workStatus && i.workStatus !== "Completed"
  ).length;
  const completed = allIssues.filter((i) =>
    i.workStatus === "Completed" || (i.status || '').toLowerCase() === "resolved"
  ).length;

  animateCount("stat-forwarded", forwarded);
  animateCount("stat-approved", approved);
  animateCount("stat-inwork", inWork);
  animateCount("stat-completed", completed);
  console.log(`📊 Stats — Forwarded: ${forwarded}, Approved: ${approved}, In Work: ${inWork}, Completed: ${completed}`);
}

function animateCount(elementId, target) {
  const el = document.getElementById(elementId);
  if (!el) return;
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 30));
  const interval = setInterval(() => {
    current += step;
    if (current >= target) { current = target; clearInterval(interval); }
    el.textContent = current;
  }, 30);
}

// ═══════════════════════════════════════
//  RENDER: RECENT ISSUES (Dashboard)
// ═══════════════════════════════════════
function renderRecentIssues() {
  const tbody = document.querySelector("#table-recent tbody");
  const govtIssues = allIssues.filter((i) => {
    const s = (i.status || '').toLowerCase();
    return s === 'forwarded to government' || s === 'approved by government' || s === 'rejected by government' || s === 'resolved';
  });
  const recent = govtIssues.slice(0, 5);

  if (recent.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No forwarded issues yet</td></tr>`;
    return;
  }

  tbody.innerHTML = recent.map((issue) => {
    const date = issue.createdAt ? new Date(issue.createdAt.seconds * 1000).toLocaleDateString("en-IN") : "N/A";
    return `<tr>
      <td>${escapeHtml(issue.title || "Untitled")}</td>
      <td>${escapeHtml(issue.category || "—")}</td>
      <td><span class="status-badge ${getStatusClass(issue.status)}">${issue.status || "—"}</span></td>
      <td>${date}</td>
    </tr>`;
  }).join("");
}

// ═══════════════════════════════════════
//  RENDER: FORWARDED ISSUES TABLE
// ═══════════════════════════════════════
function renderForwardedIssues() {
  const tbody = document.querySelector("#table-forwarded tbody");
  const forwarded = allIssues.filter((i) => {
    const s = (i.status || '').toLowerCase();
    return s === 'forwarded to government' || s === 'approved by government' || s === 'rejected by government';
  });

  if (forwarded.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No issues forwarded by admin yet</td></tr>`;
    return;
  }

  tbody.innerHTML = forwarded.map((issue) => {
    const locationStr = getLocationDisplay(issue);
    const actionHtml = getForwardedActions(issue);
    return `<tr>
      <td>${escapeHtml(issue.title || "Untitled")}</td>
      <td class="text-truncate" title="${escapeHtml(issue.description || "")}">${escapeHtml(issue.description || "—")}</td>
      <td>${escapeHtml(issue.category || "—")}</td>
      <td>${escapeHtml(locationStr)}</td>
      <td><span class="status-badge ${getStatusClass(issue.status)}">${issue.status || "—"}</span></td>
      <td><div class="action-group">${actionHtml}</div></td>
    </tr>`;
  }).join("");
}

function getForwardedActions(issue) {
  if (issue.status === "Forwarded to Government") {
    return `
      <button class="btn-action btn-approve" onclick="openSanctionModal('${issue.id}')" title="Approve & Set Sanction">
        <span class="material-symbols-outlined">check</span> Approve
      </button>
      <button class="btn-action btn-reject" onclick="rejectByGovt('${issue.id}')" title="Reject">
        <span class="material-symbols-outlined">close</span> Reject
      </button>`;
  }
  if (issue.status === "Approved by Government") {
    const amt = issue.sanctionAmount ? `₹${Number(issue.sanctionAmount).toLocaleString("en-IN")}` : "—";
    return `<span class="no-action">Approved (${amt})</span>`;
  }
  if (issue.status === "Rejected by Government") {
    return `<span class="no-action">Rejected</span>`;
  }
  return "";
}

// ═══════════════════════════════════════
//  RENDER: DEPARTMENT WORK TABLE (ALL ISSUES)
// ═══════════════════════════════════════

// Active tab filter state
let deptActiveTab = "all";

/** Normalize any status to a tab-friendly bucket */
function normalizeDeptStatus(status) {
  if (!status) return "pending";
  const s = status.toLowerCase().trim();
  if (s === "pending") return "pending";
  if (s === "in-progress" || s === "in progress" || s === "approved" || s === "approved by government") return "in-progress";
  if (s === "forwarded to government") return "forwarded";
  if (s === "resolved" || s === "completed") return "resolved";
  if (s === "rejected" || s === "rejected by government") return "rejected";
  return "pending";
}

/** Get a display-friendly status class for the govt panel */
function getDeptStatusClass(status) {
  if (!status) return "status-pending";
  const s = status.toLowerCase().trim();
  if (s === "pending") return "status-pending";
  if (s === "approved") return "status-approved-admin";
  if (s === "in-progress" || s === "in progress") return "status-in-progress";
  if (s === "forwarded to government") return "status-forwarded";
  if (s === "approved by government") return "status-approved-govt";
  if (s === "rejected by government") return "status-rejected-govt";
  if (s === "rejected") return "status-rejected-govt";
  if (s === "resolved") return "status-resolved";
  return "status-pending";
}

/** Format a Firebase timestamp or fallback */
function formatDeptDate(ts) {
  if (!ts) return "—";
  let d;
  if (typeof ts === "object" && ts.seconds) {
    d = new Date(ts.seconds * 1000);
  } else if (typeof ts === "number") {
    d = new Date(ts < 1e12 ? ts * 1000 : ts);
  } else if (typeof ts === "string") {
    d = new Date(ts);
  } else {
    return "—";
  }
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** Get a display-friendly status label */
function getDeptStatusLabel(status) {
  if (!status) return "Pending";
  const map = {
    "pending": "Pending",
    "Approved": "Admin Approved",
    "In Progress": "In Progress",
    "in-progress": "In Progress",
    "Forwarded to Government": "Forwarded",
    "Approved by Government": "Govt Approved",
    "Rejected by Government": "Govt Rejected",
    "Rejected": "Rejected",
    "Resolved": "Resolved",
    "resolved": "Resolved"
  };
  return map[status] || status;
}

function renderDepartmentIssues() {
  console.log("📋 [Department] Rendering ALL issues…");

  const searchVal = (document.getElementById("dept-search").value || "").toLowerCase().trim();
  const catFilter = document.getElementById("dept-filter-category").value;
  const workFilter = document.getElementById("dept-filter-work").value;
  const sortVal = document.getElementById("dept-sort").value;

  // ── Compute tab counts (before filtering) ──
  const tabCounts = { all: allIssues.length, pending: 0, "in-progress": 0, forwarded: 0, resolved: 0, rejected: 0 };
  allIssues.forEach(i => {
    const n = normalizeDeptStatus(i.status);
    if (tabCounts[n] !== undefined) tabCounts[n]++;
  });

  // Update tab count badges
  Object.keys(tabCounts).forEach(key => {
    const el = document.getElementById(`tab-count-${key}`);
    if (el) el.textContent = tabCounts[key];
  });

  // ── Department stats ──
  animateCount("dept-stat-total", tabCounts.all);
  animateCount("dept-stat-pending", tabCounts.pending);
  animateCount("dept-stat-progress", tabCounts["in-progress"] + tabCounts.forwarded);
  animateCount("dept-stat-resolved", tabCounts.resolved);
  animateCount("dept-stat-rejected", tabCounts.rejected);

  // ── Filter issues ──
  let filtered = [...allIssues];

  // Tab filter
  if (deptActiveTab !== "all") {
    filtered = filtered.filter(i => normalizeDeptStatus(i.status) === deptActiveTab);
  }

  // Search filter
  if (searchVal) {
    filtered = filtered.filter(i => {
      const title = (i.title || "").toLowerCase();
      const cat = (i.category || "").toLowerCase();
      const loc = (typeof i.location === "string" ? i.location : "").toLowerCase();
      const desc = (i.description || "").toLowerCase();
      return title.includes(searchVal) || cat.includes(searchVal) || loc.includes(searchVal) || desc.includes(searchVal);
    });
  }

  // Category filter
  if (catFilter !== "all") {
    filtered = filtered.filter(i => i.category === catFilter);
  }

  // Work status filter
  if (workFilter !== "all") {
    filtered = filtered.filter(i => (i.workStatus || "Not Started") === workFilter);
  }

  // ── Sort ──
  if (sortVal === "newest") {
    filtered.sort((a, b) => {
      const ta = a.createdAt ? (a.createdAt.seconds || 0) : 0;
      const tb = b.createdAt ? (b.createdAt.seconds || 0) : 0;
      return tb - ta;
    });
  } else if (sortVal === "oldest") {
    filtered.sort((a, b) => {
      const ta = a.createdAt ? (a.createdAt.seconds || 0) : 0;
      const tb = b.createdAt ? (b.createdAt.seconds || 0) : 0;
      return ta - tb;
    });
  } else if (sortVal === "status") {
    const order = { pending: 0, "in-progress": 1, forwarded: 2, resolved: 3, rejected: 4 };
    filtered.sort((a, b) => (order[normalizeDeptStatus(a.status)] || 0) - (order[normalizeDeptStatus(b.status)] || 0));
  } else if (sortVal === "category") {
    filtered.sort((a, b) => (a.category || "").localeCompare(b.category || ""));
  }

  // ── Populate category filter dropdown ──
  const allCats = [...new Set(allIssues.map(i => i.category).filter(Boolean))];
  const catSelect = document.getElementById("dept-filter-category");
  const currentCat = catSelect.value;
  catSelect.innerHTML = `<option value="all">All Categories</option>` +
    allCats.map(c => `<option value="${c}" ${c === currentCat ? "selected" : ""}>${c.charAt(0).toUpperCase() + c.slice(1)}</option>`).join("");

  // ── Showing count ──
  const showingEl = document.getElementById("dept-showing-count");
  if (showingEl) showingEl.textContent = `Showing ${filtered.length} of ${allIssues.length} issues`;

  // ── Render table ──
  const tbody = document.querySelector("#table-department tbody");

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="empty-state">
      <span class="material-symbols-outlined" style="font-size:2.5rem; color:var(--text-muted); display:block; margin-bottom:8px;">search_off</span>
      No issues found matching your criteria
    </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((issue, idx) => {
    const locationStr = getLocationDisplay(issue);
    const amt = issue.sanctionAmount ? `₹${Number(issue.sanctionAmount).toLocaleString("en-IN")}` : "—";
    const workStatus = issue.workStatus || "—";
    const workBadge = issue.workStatus ? getWorkBadgeClass(issue.workStatus) : "";
    const statusClass = getDeptStatusClass(issue.status);
    const statusLabel = getDeptStatusLabel(issue.status);
    const dateStr = formatDeptDate(issue.createdAt);
    const rowActions = getDeptRowActions(issue);
    const desc = issue.description ? escapeHtml(issue.description.length > 120 ? issue.description.substring(0, 120) + "…" : issue.description) : "No description provided.";

    return `
      <tr class="dept-row" data-issue-id="${issue.id}">
        <td>
          <button class="expand-btn" onclick="toggleDeptDetail('${issue.id}')" title="View details">
            <span class="material-symbols-outlined" id="expand-icon-${issue.id}">chevron_right</span>
          </button>
        </td>
        <td><strong class="dept-title">${escapeHtml(issue.title || "Untitled")}</strong></td>
        <td><span class="dept-cat-badge">${escapeHtml(issue.category || "—")}</span></td>
        <td class="text-truncate" title="${escapeHtml(locationStr)}">${escapeHtml(locationStr)}</td>
        <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
        <td>${issue.workStatus ? `<span class="work-badge ${workBadge}">${workStatus}</span>` : '<span class="text-muted-sm">—</span>'}</td>
        <td>${amt !== "—" ? `<strong style="color: var(--accent-primary);">${amt}</strong>` : '<span class="text-muted-sm">—</span>'}</td>
        <td><span style="display:inline-flex; align-items:center; gap:3px; font-size:0.8rem; color:#a78bfa;"><span class="material-symbols-outlined" style="font-size:14px">volunteer_activism</span>${issue.repostCount || 0}</span></td>
        <td><span class="dept-date">${dateStr}</span></td>
        <td><div class="action-group">${rowActions}</div></td>
      </tr>
      <tr class="dept-detail-row hidden" id="detail-row-${issue.id}">
        <td colspan="10">
          <div class="dept-detail-content">
            ${issue.imageData ? `<div class="dept-detail-image"><img src="${issue.imageData}" alt="Issue photo" style="cursor:pointer" onclick="openImageModal(this.src)" /></div>` : ""}
            <div class="dept-detail-info">
              <p class="dept-detail-desc">${desc}</p>
              <div class="dept-detail-meta">
                <span><span class="material-symbols-outlined">location_on</span> ${escapeHtml(locationStr)}</span>
                <span><span class="material-symbols-outlined">calendar_today</span> Reported: ${dateStr}</span>
                ${issue.govtApprovedAt ? `<span><span class="material-symbols-outlined">verified</span> Approved: ${formatDeptDate(issue.govtApprovedAt)}</span>` : ""}
                ${issue.resolvedAt ? `<span><span class="material-symbols-outlined">task_alt</span> Resolved: ${formatDeptDate(issue.resolvedAt)}</span>` : ""}
                ${issue.sanctionAmount ? `<span><span class="material-symbols-outlined">payments</span> Sanction: ₹${Number(issue.sanctionAmount).toLocaleString("en-IN")}</span>` : ""}
                <span><span class="material-symbols-outlined">thumbs_up_down</span> Votes: ${issue.votes || 0}</span>
                <span><span class="material-symbols-outlined">volunteer_activism</span> Support: ${issue.repostCount || 0}</span>
              </div>
            </div>
          </div>
        </td>
      </tr>`;
  }).join("");

  console.log(`✅ [Department] Rendered ${filtered.length} issues`);
}

/** Get action buttons for a department table row based on issue status */
function getDeptRowActions(issue) {
  const s = (issue.status || "").toLowerCase().trim();

  // Forwarded to Government — show approve/reject
  if (s === "forwarded to government") {
    return `
      <button class="btn-action btn-approve" onclick="openSanctionModal('${issue.id}')" title="Approve & Set Sanction">
        <span class="material-symbols-outlined">check</span> Approve
      </button>
      <button class="btn-action btn-reject" onclick="rejectByGovt('${issue.id}')" title="Reject">
        <span class="material-symbols-outlined">close</span> Reject
      </button>`;
  }

  // Approved by Government — show work status buttons
  if (s === "approved by government") {
    return getWorkButtons(issue);
  }

  // Resolved with Completed work
  if (s === "resolved" && issue.workStatus === "Completed") {
    return `<span class="no-action">✅ Completed</span>`;
  }

  // Rejected
  if (s === "rejected" || s === "rejected by government") {
    return `<span class="no-action" style="color:var(--accent-danger);">❌ Rejected</span>`;
  }

  // Other statuses (pending, admin approved, etc) — view only
  return `<span class="no-action">Awaiting admin action</span>`;
}

/** Toggle expand/collapse for issue detail */
function toggleDeptDetail(issueId) {
  const detailRow = document.getElementById(`detail-row-${issueId}`);
  const icon = document.getElementById(`expand-icon-${issueId}`);
  if (!detailRow) return;

  const isHidden = detailRow.classList.contains("hidden");
  // Close all other open details first
  document.querySelectorAll(".dept-detail-row").forEach(r => {
    if (r.id !== `detail-row-${issueId}`) {
      r.classList.add("hidden");
    }
  });
  document.querySelectorAll(".expand-btn .material-symbols-outlined").forEach(ic => {
    ic.textContent = "chevron_right";
  });

  if (isHidden) {
    detailRow.classList.remove("hidden");
    if (icon) icon.textContent = "expand_more";
  } else {
    detailRow.classList.add("hidden");
    if (icon) icon.textContent = "chevron_right";
  }
}

/** Set active tab and re-render */
function setDeptTab(filter) {
  deptActiveTab = filter;
  document.querySelectorAll(".dept-tab").forEach(t => {
    t.classList.toggle("active", t.dataset.filter === filter);
  });
  renderDepartmentIssues();
}

function getWorkButtons(issue) {
  const ws = issue.workStatus || "Not Started";
  const id = issue.id;

  if (ws === "Not Started") {
    return `<button class="btn-action btn-work" onclick="updateWorkStatus('${id}', 'Started')">
      <span class="material-symbols-outlined">play_arrow</span> Work Start
    </button>`;
  }
  if (ws === "Started") {
    return `<button class="btn-action btn-work-progress" onclick="updateWorkStatus('${id}', 'In Progress')">
      <span class="material-symbols-outlined">autorenew</span> In Progress
    </button>`;
  }
  if (ws === "In Progress") {
    return `<button class="btn-action btn-work-done" onclick="updateWorkStatus('${id}', 'Completed')">
      <span class="material-symbols-outlined">check_circle</span> Work Done
    </button>`;
  }
  if (ws === "Completed") {
    return `<span class="no-action">✅ Work Completed</span>`;
  }
  return "";
}

function getWorkBadgeClass(status) {
  switch (status) {
    case "Not Started": return "work-not-started";
    case "Started": return "work-started";
    case "In Progress": return "work-in-progress";
    case "Completed": return "work-completed";
    default: return "work-not-started";
  }
}

// ═══════════════════════════════════════
//  RENDER: USERS
// ═══════════════════════════════════════
function renderUsers() {
  animateCount("stat-users", allUsers.length);
  const tbody = document.querySelector("#table-users tbody");
  if (allUsers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No users found</td></tr>`;
    return;
  }
  tbody.innerHTML = allUsers.map((user) => {
    const joined = user.createdAt
      ? (typeof user.createdAt === "number"
        ? new Date(user.createdAt).toLocaleDateString("en-IN")
        : user.createdAt.seconds
        ? new Date(user.createdAt.seconds * 1000).toLocaleDateString("en-IN")
        : "—")
      : "—";
    return `<tr>
      <td>${escapeHtml(user.name || "—")}</td>
      <td>${escapeHtml(user.email || "—")}</td>
      <td><span class="role-badge role-${user.role || "user"}">${user.role || "user"}</span></td>
      <td>${joined}</td>
    </tr>`;
  }).join("");
}

// ═══════════════════════════════════════
//  CHARTS
// ═══════════════════════════════════════
function renderDashboardCharts() {
  const forwarded = allIssues.filter((i) => (i.status || '').toLowerCase() === 'forwarded to government').length;
  const approvedGovt = allIssues.filter((i) => (i.status || '').toLowerCase() === 'approved by government').length;
  const rejectedGovt = allIssues.filter((i) => (i.status || '').toLowerCase() === 'rejected by government').length;
  const pending = allIssues.filter((i) => (i.status || '').toLowerCase() === 'pending').length;
  const resolved = allIssues.filter((i) => (i.status || '').toLowerCase() === 'resolved' || i.workStatus === 'Completed').length;

  if (chartDashStatus) chartDashStatus.destroy();
  const ctx1 = document.getElementById("chart-dash-status").getContext("2d");
  chartDashStatus = new Chart(ctx1, {
    type: "doughnut",
    data: {
      labels: ["Forwarded", "Govt Approved", "Govt Rejected", "Pending", "Resolved"],
      datasets: [{
        data: [forwarded, approvedGovt, rejectedGovt, pending, resolved],
        backgroundColor: ["#8b5cf6", "#10b981", "#ef4444", "#f59e0b", "#22c55e"],
        borderColor: "transparent", borderWidth: 0, hoverOffset: 8
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: "65%",
      plugins: { legend: { position: "bottom", labels: { color: "#94a3b8", font: { family: "Inter", size: 12 }, padding: 16, usePointStyle: true } } }
    }
  });

  const categories = {};
  allIssues.forEach((i) => { const c = i.category || "Other"; categories[c] = (categories[c] || 0) + 1; });

  if (chartDashCategory) chartDashCategory.destroy();
  const ctx2 = document.getElementById("chart-dash-category").getContext("2d");
  chartDashCategory = new Chart(ctx2, {
    type: "bar",
    data: {
      labels: Object.keys(categories),
      datasets: [{
        label: "Issues", data: Object.values(categories),
        backgroundColor: ["#10b981", "#14b8a6", "#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#ec4899"],
        borderRadius: 6, borderSkipped: false, barThickness: 30
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        x: { grid: { display: false }, ticks: { color: "#94a3b8", font: { family: "Inter", size: 11 } } },
        y: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.08)" }, ticks: { color: "#64748b", font: { family: "Inter", size: 11 }, stepSize: 1 } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function renderAnalyticsCharts() {
  const forwarded = allIssues.filter((i) => (i.status || '').toLowerCase() === 'forwarded to government').length;
  const approvedGovt = allIssues.filter((i) => (i.status || '').toLowerCase() === 'approved by government').length;
  const rejectedGovt = allIssues.filter((i) => (i.status || '').toLowerCase() === 'rejected by government').length;
  const pending = allIssues.filter((i) => (i.status || '').toLowerCase() === 'pending').length;
  const resolved = allIssues.filter((i) => (i.status || '').toLowerCase() === 'resolved' || i.workStatus === 'Completed').length;
  const approved = allIssues.filter((i) => (i.status || '').toLowerCase() === 'approved').length;

  if (chartAnalyticsStatus) chartAnalyticsStatus.destroy();
  const ctx3 = document.getElementById("chart-analytics-status").getContext("2d");
  chartAnalyticsStatus = new Chart(ctx3, {
    type: "pie",
    data: {
      labels: ["Pending", "Approved (Admin)", "Forwarded", "Govt Approved", "Govt Rejected", "Resolved"],
      datasets: [{
        data: [pending, approved, forwarded, approvedGovt, rejectedGovt, resolved],
        backgroundColor: ["#f59e0b", "#3b82f6", "#8b5cf6", "#10b981", "#ef4444", "#22c55e"],
        borderColor: "#1a2235", borderWidth: 2, hoverOffset: 12
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: "bottom", labels: { color: "#94a3b8", font: { family: "Inter", size: 13 }, padding: 20, usePointStyle: true } } }
    }
  });

  const categories = {};
  allIssues.forEach((i) => { const c = i.category || "Other"; categories[c] = (categories[c] || 0) + 1; });

  if (chartAnalyticsCategory) chartAnalyticsCategory.destroy();
  const ctx4 = document.getElementById("chart-analytics-category").getContext("2d");
  chartAnalyticsCategory = new Chart(ctx4, {
    type: "bar",
    data: {
      labels: Object.keys(categories),
      datasets: [{
        label: "Issues", data: Object.values(categories),
        backgroundColor: ["#10b981", "#14b8a6", "#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444"],
        borderRadius: 8, borderSkipped: false
      }]
    },
    options: {
      indexAxis: "y", responsive: true, maintainAspectRatio: false,
      scales: {
        x: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.06)" }, ticks: { color: "#64748b", font: { family: "Inter", size: 11 }, stepSize: 1 } },
        y: { grid: { display: false }, ticks: { color: "#94a3b8", font: { family: "Inter", size: 12 } } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

// ═══════════════════════════════════════
//  GOVT ACTIONS
// ═══════════════════════════════════════

// ── Open Sanction Modal ──
function openSanctionModal(issueId) {
  console.log("💰 Opening sanction modal for issue:", issueId);
  pendingSanctionId = issueId;
  const issue = allIssues.find((i) => i.id === issueId);
  document.getElementById("sanction-modal-issue").textContent = `Issue: "${issue ? issue.title : issueId}"`;
  document.getElementById("sanction-amount").value = "";
  document.getElementById("sanction-modal").classList.remove("hidden");
}

function closeSanctionModal() {
  document.getElementById("sanction-modal").classList.add("hidden");
  pendingSanctionId = null;
}

// ── Submit Sanction & Approve ──
async function submitSanction() {
  const amount = document.getElementById("sanction-amount").value;

  if (!amount || Number(amount) <= 0) {
    showToast("Please enter a valid sanction amount", "error");
    return;
  }

  if (!pendingSanctionId) {
    showToast("No issue selected", "error");
    return;
  }

  console.log(`💰 Submitting sanction — Issue: ${pendingSanctionId}, Amount: ₹${amount}`);

  try {
    await db.collection("issues").doc(pendingSanctionId).update({
      status: "Approved by Government",
      sanctionAmount: Number(amount),
      workStatus: "Not Started",
      govtApprovedAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    console.log(`✅ Issue ${pendingSanctionId} approved with sanction ₹${amount}`);
    showToast(`Issue approved with ₹${Number(amount).toLocaleString("en-IN")} sanction`, "success");

    // Fire admin notification
    try {
      const issue = allIssues.find(i => i.id === pendingSanctionId);
      await db.collection('admin_notifications').add({
        message: `Govt approved issue "${issue ? issue.title : pendingSanctionId}" with ₹${Number(amount).toLocaleString('en-IN')} sanction`,
        type: 'govt_approved',
        issueId: pendingSanctionId,
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      console.log('🔔 Admin notification sent: govt_approved');
    } catch (notifErr) {
      console.warn('Notification failed (non-critical):', notifErr);
    }

    closeSanctionModal();
    showConfirmModal("Issue Approved!", `The issue has been approved with a sanction of ₹${Number(amount).toLocaleString("en-IN")}. It will now appear in the Department section for work tracking.`);

    await refreshAll();
  } catch (err) {
    console.error("❌ Error approving issue:", err);
    showToast("Failed to approve issue", "error");
  }
}

// ── Reject by Government ──
async function rejectByGovt(issueId) {
  console.log(`❌ Rejecting issue: ${issueId}`);
  try {
    await db.collection("issues").doc(issueId).update({
      status: "Rejected by Government",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    console.log(`✅ Issue ${issueId} rejected by government`);
    showToast("Issue rejected by government", "success");

    // Fire admin notification
    try {
      const issue = allIssues.find(i => i.id === issueId);
      await db.collection('admin_notifications').add({
        message: `Govt rejected issue "${issue ? issue.title : issueId}"`,
        type: 'govt_rejected',
        issueId: issueId,
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      console.log('🔔 Admin notification sent: govt_rejected');
    } catch (notifErr) {
      console.warn('Notification failed (non-critical):', notifErr);
    }

    await refreshAll();
  } catch (err) {
    console.error("❌ Error rejecting issue:", err);
    showToast("Failed to reject issue", "error");
  }
}

// ── Update Work Status ──
async function updateWorkStatus(issueId, newWorkStatus) {
  console.log(`🔧 Updating work status — Issue: ${issueId} → "${newWorkStatus}"`);
  try {
    const updateData = {
      workStatus: newWorkStatus,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    // If completed, also update main status for transparency
    if (newWorkStatus === "Completed") {
      updateData.status = "Resolved";
      updateData.resolvedAt = firebase.firestore.FieldValue.serverTimestamp();
      console.log("✅ Also setting main status to 'Resolved' for cross-system sync");
    }

    await db.collection("issues").doc(issueId).update(updateData);
    console.log(`✅ Work status updated to "${newWorkStatus}" for issue ${issueId}`);
    console.log("✅ Firebase update successful — fields:", Object.keys(updateData));
    showToast(`Work status: "${newWorkStatus}"`, "success");
    await refreshAll();
  } catch (err) {
    console.error("❌ Error updating work status:", err);
    showToast("Failed to update work status", "error");
  }
}

// ═══════════════════════════════════════
//  CONFIRMATION MODAL
// ═══════════════════════════════════════
function showConfirmModal(title, message) {
  document.getElementById("confirm-title").textContent = title;
  document.getElementById("confirm-message").textContent = message;
  document.getElementById("confirm-modal").classList.remove("hidden");
}

function closeConfirmModal() {
  document.getElementById("confirm-modal").classList.add("hidden");
}

// ═══════════════════════════════════════
//  STATUS HELPERS
// ═══════════════════════════════════════
function getStatusClass(status) {
  switch (status) {
    case "Forwarded to Government": return "status-forwarded";
    case "Approved by Government": return "status-approved-govt";
    case "Rejected by Government": return "status-rejected-govt";
    case "Rejected": return "status-rejected-govt";
    case "pending": return "status-pending";
    case "Approved": return "status-approved-admin";
    case "In Progress": return "status-in-progress";
    case "in-progress": return "status-in-progress";
    case "Resolved": return "status-resolved";
    case "resolved": return "status-resolved";
    default: return "status-pending";
  }
}

// ═══════════════════════════════════════
//  FETCH: REWARDS
// ═══════════════════════════════════════
async function fetchRewards() {
  console.log("📥 Fetching rewards…");
  try {
    const snapshot = await db.collection("rewards").get();
    allRewards = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allRewards.length} rewards`);
  } catch (err) {
    console.error("❌ Error fetching rewards:", err);
    allRewards = [];
  }
}

async function fetchRedemptions() {
  console.log("📥 Fetching redemptions…");
  try {
    const snapshot = await db.collection("redemptions").orderBy("redeemedAt", "desc").get();
    allRedemptions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allRedemptions.length} redemptions`);
  } catch (err) {
    console.error("❌ Error fetching redemptions:", err);
    allRedemptions = [];
  }
}

// ═══════════════════════════════════════
//  RENDER: REWARDS SECTION
// ═══════════════════════════════════════
function renderGovtRewardsSection() {
  const totalPointsRedeemed = allRedemptions.reduce((sum, r) => sum + (r.pointsSpent || 0), 0);
  const el1 = document.getElementById('govt-stat-rewards-total');
  const el2 = document.getElementById('govt-stat-redemptions-total');
  const el3 = document.getElementById('govt-stat-points-redeemed');
  if (el1) el1.textContent = allRewards.length;
  if (el2) el2.textContent = allRedemptions.length;
  if (el3) el3.textContent = totalPointsRedeemed.toLocaleString();

  // Rewards table
  const rewardsTbody = document.querySelector('#govt-table-rewards tbody');
  if (rewardsTbody) {
    if (allRewards.length === 0) {
      rewardsTbody.innerHTML = `<tr><td colspan="4" class="empty-state">No rewards configured yet.</td></tr>`;
    } else {
      rewardsTbody.innerHTML = allRewards.map(r => `
        <tr>
          <td><strong>${escapeHtml(r.name || 'Untitled')}</strong></td>
          <td class="text-truncate">${escapeHtml(r.description || '—')}</td>
          <td><span style="display:inline-flex; align-items:center; gap:4px; font-weight:700; color:#fbbf24;"><span class="material-symbols-outlined" style="font-size:14px">stars</span>${r.requiredPoints || 0}</span></td>
          <td><span class="material-symbols-outlined" style="font-size:20px; color:var(--accent-primary);">${r.icon || 'redeem'}</span></td>
        </tr>
      `).join('');
    }
  }

  // Redemptions table
  const redemptionsTbody = document.querySelector('#govt-table-redemptions tbody');
  if (redemptionsTbody) {
    if (allRedemptions.length === 0) {
      redemptionsTbody.innerHTML = `<tr><td colspan="4" class="empty-state">No redemptions yet.</td></tr>`;
    } else {
      redemptionsTbody.innerHTML = allRedemptions.map(r => {
        const user = allUsers.find(u => u.id === r.userId);
        const userName = user ? escapeHtml(user.name || user.email || 'Unknown') : escapeHtml(r.userName || 'Unknown');
        const date = formatDeptDate(r.redeemedAt);
        return `
          <tr>
            <td><strong>${userName}</strong></td>
            <td>${escapeHtml(r.rewardName || '—')}</td>
            <td><span style="display:inline-flex; align-items:center; gap:4px; font-weight:700; color:#ef4444;"><span class="material-symbols-outlined" style="font-size:14px">remove_circle</span>${r.pointsSpent || 0}</span></td>
            <td>${date}</td>
          </tr>
        `;
      }).join('');
    }
  }
  console.log(`📊 Govt Rewards — ${allRewards.length} rewards, ${allRedemptions.length} redemptions`);
}

// ═══════════════════════════════════════
//  FETCH: FUND REQUESTS
// ═══════════════════════════════════════
async function fetchFundRequests() {
  console.log("📥 Fetching fund requests…");
  try {
    const snapshot = await db.collection("fund_requests").orderBy("createdAt", "desc").get();
    allFundRequests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allFundRequests.length} fund requests`);
  } catch (err) {
    console.error("❌ Error fetching fund requests:", err);
    allFundRequests = [];
  }
}

// ═══════════════════════════════════════
//  RENDER: FUND REQUESTS SECTION
// ═══════════════════════════════════════
function renderGovtFundRequests() {
  const total = allFundRequests.length;
  const pending = allFundRequests.filter(r => r.status === 'pending').length;
  const approved = allFundRequests.filter(r => r.status === 'approved').length;
  const rejected = allFundRequests.filter(r => r.status === 'rejected').length;

  animateCount('govt-fund-total', total);
  animateCount('govt-fund-pending', pending);
  animateCount('govt-fund-approved', approved);
  animateCount('govt-fund-rejected', rejected);

  const tbody = document.querySelector('#govt-table-fund-requests tbody');
  if (!tbody) return;

  if (allFundRequests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No fund requests yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = allFundRequests.map(req => {
    const date = formatDeptDate(req.createdAt);
    const amount = `₹${Number(req.amount || 0).toLocaleString('en-IN')}`;
    const statusClass = req.status === 'approved' ? 'fund-status-approved'
                      : req.status === 'rejected' ? 'fund-status-rejected'
                      : 'fund-status-pending';
    const statusLabel = (req.status || 'pending').charAt(0).toUpperCase() + (req.status || 'pending').slice(1);
    let actionHtml = '';
    if (req.status === 'pending') {
      actionHtml = `
        <button class="btn-action btn-approve" onclick="openFundApproveModal('${req.id}')" title="Approve">
          <span class="material-symbols-outlined">check</span> Approve
        </button>
        <button class="btn-action btn-reject" onclick="rejectFundRequest('${req.id}')" title="Reject">
          <span class="material-symbols-outlined">close</span> Reject
        </button>`;
    } else if (req.status === 'approved') {
      actionHtml = `<span class="no-action" style="color:var(--accent-success);">✅ Approved</span>`;
    } else {
      actionHtml = `<span class="no-action" style="color:var(--accent-danger);">❌ Rejected</span>`;
    }

    return `
      <tr>
        <td><span class="fund-amount">${amount}</span></td>
        <td><strong>${escapeHtml(req.purpose || '—')}</strong></td>
        <td class="text-truncate" title="${escapeHtml(req.description || '')}">${escapeHtml(req.description || '—')}</td>
        <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
        <td><span class="dept-date">${date}</span></td>
        <td><div class="action-group">${actionHtml}</div></td>
      </tr>`;
  }).join('');

  console.log(`📊 Fund Requests — Total: ${total}, Pending: ${pending}, Approved: ${approved}, Rejected: ${rejected}`);
}

// ═══════════════════════════════════════
//  FUND REQUEST ACTIONS
// ═══════════════════════════════════════
function openFundApproveModal(requestId) {
  pendingFundApproveId = requestId;
  const req = allFundRequests.find(r => r.id === requestId);
  const amount = req ? `₹${Number(req.amount || 0).toLocaleString('en-IN')}` : '—';
  document.getElementById('fund-approve-info').textContent = `Amount: ${amount} — Purpose: "${req ? req.purpose : '—'}"`;
  document.getElementById('fund-approve-modal').classList.remove('hidden');
}

function closeFundApproveModal() {
  pendingFundApproveId = null;
  document.getElementById('fund-approve-modal').classList.add('hidden');
}

async function confirmFundApproval() {
  if (!pendingFundApproveId) return;
  const reqId = pendingFundApproveId;
  const req = allFundRequests.find(r => r.id === reqId);

  // Prevent duplicate approval
  if (!req || req.status !== 'pending') {
    showToast('This request has already been processed.', 'error');
    closeFundApproveModal();
    return;
  }

  const amount = Number(req.amount || 0);
  if (amount <= 0) {
    showToast('Invalid fund amount.', 'error');
    closeFundApproveModal();
    return;
  }

  console.log(`💰 Approving fund request ${reqId} — ₹${amount}`);

  try {
    // 1. Update request status
    await db.collection('fund_requests').doc(reqId).update({
      status: 'approved',
      approvedAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // 2. Increment admin wallet balance (atomic)
    const walletRef = db.collection('platform_config').doc('admin_wallet');
    const walletDoc = await walletRef.get();
    if (walletDoc.exists) {
      await walletRef.update({
        balance: firebase.firestore.FieldValue.increment(amount),
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
      });
    } else {
      await walletRef.set({
        balance: amount,
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    // 3. Send notification to admin
    try {
      await db.collection('admin_notifications').add({
        message: `Fund request of ₹${amount.toLocaleString('en-IN')} approved by Govt (Purpose: "${req.purpose || '—'}")`,
        type: 'fund_approved',
        fundRequestId: reqId,
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (notifErr) {
      console.warn('Notification failed (non-critical):', notifErr);
    }

    console.log(`✅ Fund request ${reqId} approved — ₹${amount} added to admin wallet`);
    showToast(`Fund request of ₹${amount.toLocaleString('en-IN')} approved!`, 'success');
    closeFundApproveModal();
    await refreshAll();
  } catch (err) {
    console.error('❌ Error approving fund request:', err);
    showToast('Failed to approve fund request', 'error');
  }
}

async function rejectFundRequest(requestId) {
  const req = allFundRequests.find(r => r.id === requestId);
  if (!req || req.status !== 'pending') {
    showToast('This request has already been processed.', 'error');
    return;
  }

  console.log(`❌ Rejecting fund request ${requestId}`);
  try {
    await db.collection('fund_requests').doc(requestId).update({
      status: 'rejected',
      rejectedAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // Notify admin
    try {
      await db.collection('admin_notifications').add({
        message: `Fund request of ₹${Number(req.amount || 0).toLocaleString('en-IN')} was rejected by Govt (Purpose: "${req.purpose || '—'}")`,
        type: 'fund_rejected',
        fundRequestId: requestId,
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (notifErr) {
      console.warn('Notification failed (non-critical):', notifErr);
    }

    showToast('Fund request rejected.', 'success');
    await refreshAll();
  } catch (err) {
    console.error('❌ Error rejecting fund request:', err);
    showToast('Failed to reject fund request', 'error');
  }
}

// ═══════════════════════════════════════
//  FUNDING ANALYTICS HELPERS
// ═══════════════════════════════════════
function tsToDate(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate();
  if (ts.seconds) return new Date(ts.seconds * 1000);
  if (typeof ts === 'number') return new Date(ts);
  if (typeof ts === 'string') { const d = new Date(ts); return isNaN(d.getTime()) ? null : d; }
  return null;
}

function getDateRanges() {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  weekStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);
  return { now, weekStart, monthStart, yearStart };
}

function getSanctionFunding(range) {
  const { weekStart, monthStart, yearStart } = getDateRanges();
  let weekly = 0, monthly = 0, yearly = 0, total = 0;
  allIssues.forEach(issue => {
    const amt = Number(issue.sanctionAmount || 0);
    if (amt <= 0) return;
    total += amt;
    const d = tsToDate(issue.govtApprovedAt);
    if (!d) return;
    if (d >= yearStart) yearly += amt;
    if (d >= monthStart) monthly += amt;
    if (d >= weekStart) weekly += amt;
  });
  return { weekly, monthly, yearly, total };
}

function getFundRequestFunding() {
  const { weekStart, monthStart, yearStart } = getDateRanges();
  let weekly = 0, monthly = 0, yearly = 0, total = 0;
  allFundRequests.filter(r => r.status === 'approved').forEach(req => {
    const amt = Number(req.amount || 0);
    if (amt <= 0) return;
    total += amt;
    const d = tsToDate(req.approvedAt || req.createdAt);
    if (!d) return;
    if (d >= yearStart) yearly += amt;
    if (d >= monthStart) monthly += amt;
    if (d >= weekStart) weekly += amt;
  });
  return { weekly, monthly, yearly, total };
}

function getMonthlyBreakdown(items, amountField, dateField) {
  const months = {};
  const labels = [];
  const now = new Date();
  // Last 6 months labels
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    labels.push(label);
    months[key] = 0;
  }
  items.forEach(item => {
    const amt = Number(item[amountField] || 0);
    if (amt <= 0) return;
    const d = tsToDate(item[dateField]);
    if (!d) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (months.hasOwnProperty(key)) months[key] += amt;
  });
  return { labels, data: Object.values(months) };
}

// ═══════════════════════════════════════
//  RENDER: FUNDING ANALYTICS
// ═══════════════════════════════════════
function renderFundingAnalytics() {
  const sanctions = getSanctionFunding();
  const fundReqs = getFundRequestFunding();

  const combinedWeekly = sanctions.weekly + fundReqs.weekly;
  const combinedMonthly = sanctions.monthly + fundReqs.monthly;
  const combinedYearly = sanctions.yearly + fundReqs.yearly;
  const combinedTotal = sanctions.total + fundReqs.total;

  const fmt = n => `\u20b9${Number(n).toLocaleString('en-IN')}`;
  const el = id => document.getElementById(id);
  if (el('govt-funding-weekly')) el('govt-funding-weekly').textContent = fmt(combinedWeekly);
  if (el('govt-funding-monthly')) el('govt-funding-monthly').textContent = fmt(combinedMonthly);
  if (el('govt-funding-yearly')) el('govt-funding-yearly').textContent = fmt(combinedYearly);
  if (el('govt-funding-total-all')) el('govt-funding-total-all').textContent = fmt(combinedTotal);

  // ── Sanctions Monthly Trend Chart ──
  const sanctionedIssues = allIssues.filter(i => (i.sanctionAmount || 0) > 0);
  const sanctionBreakdown = getMonthlyBreakdown(sanctionedIssues, 'sanctionAmount', 'govtApprovedAt');

  if (chartSanctionsTrend) chartSanctionsTrend.destroy();
  const ctx1 = document.getElementById('chart-sanctions-trend');
  if (ctx1) {
    chartSanctionsTrend = new Chart(ctx1.getContext('2d'), {
      type: 'bar',
      data: {
        labels: sanctionBreakdown.labels,
        datasets: [{
          label: 'Sanctions (₹)',
          data: sanctionBreakdown.data,
          backgroundColor: 'rgba(99,102,241,0.6)',
          borderColor: '#6366f1',
          borderWidth: 2,
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } },
          y: { beginAtZero: true, grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, callback: v => '\u20b9' + v.toLocaleString('en-IN') } }
        },
        plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } } }
      }
    });
  }

  // ── Fund Requests Monthly Trend Chart ──
  const approvedFundReqs = allFundRequests.filter(r => r.status === 'approved');
  const fundBreakdown = getMonthlyBreakdown(approvedFundReqs, 'amount', 'approvedAt');

  if (chartFundRequestsTrend) chartFundRequestsTrend.destroy();
  const ctx2 = document.getElementById('chart-fund-requests-trend');
  if (ctx2) {
    chartFundRequestsTrend = new Chart(ctx2.getContext('2d'), {
      type: 'line',
      data: {
        labels: fundBreakdown.labels,
        datasets: [{
          label: 'Fund Requests (₹)',
          data: fundBreakdown.data,
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34,197,94,0.15)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointBackgroundColor: '#22c55e'
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } },
          y: { beginAtZero: true, grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, callback: v => '\u20b9' + v.toLocaleString('en-IN') } }
        },
        plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } } }
      }
    });
  }

  console.log(`📊 Funding Analytics — Weekly: ${fmt(combinedWeekly)}, Monthly: ${fmt(combinedMonthly)}, Yearly: ${fmt(combinedYearly)}, Total: ${fmt(combinedTotal)}`);
}

// ═══════════════════════════════════════
//  MAIN LOAD
// ═══════════════════════════════════════
async function refreshAll() {
  console.log("🔄 Refreshing all data…");
  await Promise.all([fetchIssues(), fetchUsers(), fetchRewards(), fetchRedemptions(), fetchFundRequests()]);
  renderStats();
  renderRecentIssues();
  renderForwardedIssues();
  renderDepartmentIssues();
  renderUsers();
  renderDashboardCharts();
  renderAnalyticsCharts();
  renderGovtRewardsSection();
  renderGovtFundRequests();
  renderFundingAnalytics();
  console.log("✅ All govt data loaded and rendered");
}

// ═══════════════════════════════════════
//  LOGOUT
// ═══════════════════════════════════════
function handleLogout() {
  localStorage.removeItem("govt");
  console.log("🚪 Govt signed out");
  showToast("Signed out successfully", "success");
  setTimeout(() => { window.location.href = "govt-login.html"; }, 800);
}

// ═══════════════════════════════════════
//  EVENT LISTENERS & INIT
// ═══════════════════════════════════════
document.addEventListener("DOMContentLoaded", async () => {
  console.log("🏛️ Govt Panel initializing…");

  if (!checkGovtAccess()) return;

  // Navigation
  document.querySelectorAll(".nav-item[data-section]").forEach((item) => {
    item.addEventListener("click", (e) => { e.preventDefault(); navigateTo(item.dataset.section); });
  });

  // Mobile sidebar
  document.getElementById("hamburger-btn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-overlay").classList.add("active");
  });
  document.getElementById("sidebar-overlay").addEventListener("click", () => {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-overlay").classList.remove("active");
  });

  // Refresh
  document.getElementById("btn-refresh").addEventListener("click", () => {
    showToast("Refreshing data…", "info");
    refreshAll();
  });

  // Logout
  document.getElementById("btn-logout").addEventListener("click", handleLogout);

  // Sanction modal
  document.getElementById("sanction-cancel").addEventListener("click", closeSanctionModal);
  document.getElementById("sanction-submit").addEventListener("click", submitSanction);
  document.getElementById("sanction-modal").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeSanctionModal();
  });

  // Confirm modal
  document.getElementById("confirm-close").addEventListener("click", closeConfirmModal);
  document.getElementById("confirm-modal").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeConfirmModal();
  });

  // Department filters
  document.getElementById("dept-filter-category").addEventListener("change", renderDepartmentIssues);
  document.getElementById("dept-filter-work").addEventListener("change", renderDepartmentIssues);

  // Department sort
  document.getElementById("dept-sort").addEventListener("change", renderDepartmentIssues);

  // Department search (with debounce)
  let deptSearchTimer = null;
  document.getElementById("dept-search").addEventListener("input", () => {
    clearTimeout(deptSearchTimer);
    deptSearchTimer = setTimeout(() => {
      renderDepartmentIssues();
    }, 250);
  });

  // Department tabs
  document.querySelectorAll(".dept-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      setDeptTab(tab.dataset.filter);
    });
  });

  // Image modal — close on ESC key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      const imgModal = document.getElementById('image-modal-overlay');
      if (imgModal && !imgModal.classList.contains('hidden')) {
        imgModal.classList.add('hidden');
      }
    }
  });

  // Fund approval modal
  document.getElementById('fund-approve-cancel').addEventListener('click', closeFundApproveModal);
  document.getElementById('fund-approve-confirm').addEventListener('click', confirmFundApproval);
  document.getElementById('fund-approve-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeFundApproveModal();
  });

  // Load data
  await refreshAll();
  console.log("✅ Govt Panel ready");
});

// ═══════════════════════════════════════
//  IMAGE PREVIEW MODAL (Govt)
// ═══════════════════════════════════════
function openImageModal(src) {
  if (!src) return;
  const overlay = document.getElementById('image-modal-overlay');
  const img = document.getElementById('image-modal-img');
  if (overlay && img) {
    img.src = src;
    overlay.classList.remove('hidden');
  }
}

function closeImageModal(e, forceClose) {
  const overlay = document.getElementById('image-modal-overlay');
  if (!overlay) return;
  if (forceClose || e.target === overlay) {
    overlay.classList.add('hidden');
    const img = document.getElementById('image-modal-img');
    if (img) img.src = '';
  }
}
