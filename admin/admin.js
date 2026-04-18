/* ============================================================
   admin.js — CivicAssembly Admin Dashboard Logic
   ============================================================
   Firebase Firestore integration for:
   - Fetching & managing issues
   - Updating issue status (approve/reject/resolve)
   - Displaying analytics with Chart.js
   - Fetching & listing users
   ============================================================ */

// ─── Firebase Configuration & Initialization ───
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

// Initialize Firebase (avoid re-initialization)
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
  console.log("✅ Firebase initialized for Admin Panel");
} else {
  console.log("✅ Firebase already initialized — reusing existing app");
}

const db = firebase.firestore();
console.log("✅ Firestore instance ready — project:", firebase.app().options.projectId);

// ─── Global State ───
let allIssues = [];
let allUsers = [];
let allRewards = [];
let allRedemptions = [];
let allNotifications = [];
let allFundRequests = [];
let adminBalance = 0;
let chartStatus = null;
let chartCategory = null;
let chartAnalyticsStatus = null;
let chartAnalyticsCategory = null;
let chartPointsBar = null;
let chartAdminSanctionsTrend = null;
let chartAdminFundTrend = null;
let chartAdminRewardsTrend = null;
let chartPointsDoughnut = null;

// ═══════════════════════════════════════
//  ADMIN ACCESS CHECK (localStorage-based)
// ═══════════════════════════════════════
function checkAdminAccess() {
  const isAdmin = localStorage.getItem("admin");
  console.log("🔐 Checking admin access — localStorage 'admin':", isAdmin);

  if (isAdmin === "true") {
    console.log("✅ Admin access granted");
    return true;
  } else {
    console.warn("⚠️ Admin access denied — redirecting to login page");
    window.location.href = "admin-login.html";
    return false;
  }
}

// ═══════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════
const sections = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Overview of civic issues and platform activity"
  },
  issues: {
    title: "Issue Management",
    subtitle: "View, verify, and manage all reported civic issues"
  },
  users: {
    title: "User Management",
    subtitle: "Registered users and roles overview"
  },
  rewards: {
    title: "Rewards Management",
    subtitle: "Manage rewards catalog and track redemptions"
  },
  "fund-requests": {
    title: "Fund Requests",
    subtitle: "Request and track funds from Government"
  },
  "funding-analytics": {
    title: "Funding & Reward Analytics",
    subtitle: "View funding trends and reward distribution (read-only)"
  },
  analytics: {
    title: "Analytics",
    subtitle: "Visual insights into issue trends and categories"
  }
};

function navigateTo(sectionId) {
  console.log("📍 Navigating to:", sectionId);

  // Update nav active state
  document.querySelectorAll(".nav-item[data-section]").forEach((item) => {
    item.classList.toggle("active", item.dataset.section === sectionId);
  });

  // Toggle section visibility
  document.querySelectorAll(".section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `section-${sectionId}`);
  });

  // Update header
  const info = sections[sectionId];
  if (info) {
    document.getElementById("page-title").textContent = info.title;
    document.getElementById("page-subtitle").textContent = info.subtitle;
  }

  // Close mobile sidebar
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebar-overlay").classList.remove("active");
}

// ═══════════════════════════════════════
//  TOAST NOTIFICATIONS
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
//  FETCH ALL ISSUES
// ═══════════════════════════════════════
async function fetchIssues() {
  console.log("📥 Fetching issues from Firestore…");
  try {
    const snapshot = await db.collection("issues").orderBy("createdAt", "desc").get();
    allIssues = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    // Sort by most liked/voted — highest votes first
    allIssues.sort((a, b) => (b.votes || 0) - (a.votes || 0));

    console.log(`✅ Fetched ${allIssues.length} issues (sorted by votes desc)`);
    return allIssues;
  } catch (err) {
    console.error("❌ Error fetching issues:", err);
    showToast("Failed to load issues", "error");
    return [];
  }
}

// ═══════════════════════════════════════
//  FETCH ALL USERS
// ═══════════════════════════════════════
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
//  FETCH ALL REWARDS
// ═══════════════════════════════════════
async function fetchRewards() {
  console.log("📥 Fetching rewards from Firestore…");
  try {
    const snapshot = await db.collection("rewards").get();
    allRewards = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allRewards.length} rewards`);
    return allRewards;
  } catch (err) {
    console.error("❌ Error fetching rewards:", err);
    allRewards = [];
    return [];
  }
}

// ═══════════════════════════════════════
//  FETCH ALL REDEMPTIONS
// ═══════════════════════════════════════
async function fetchRedemptions() {
  console.log("📥 Fetching redemptions from Firestore…");
  try {
    const snapshot = await db.collection("redemptions").orderBy("redeemedAt", "desc").get();
    allRedemptions = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allRedemptions.length} redemptions`);
    return allRedemptions;
  } catch (err) {
    console.error("❌ Error fetching redemptions (collection may not exist yet):", err);
    allRedemptions = [];
    return [];
  }
}

// ═══════════════════════════════════════
//  UPDATE ISSUE STATUS
// ═══════════════════════════════════════
async function updateIssueStatus(issueId, newStatus) {
  console.log(`🔄 Updating issue ${issueId} → "${newStatus}"`);
  try {
    // Build the update payload
    const updateData = {
      status: newStatus,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    // If forwarding to government, add actionMessage field
    if (newStatus === "Forwarded to Government") {
      updateData.actionMessage = "Waiting for Govt Action";
      updateData.forwardedAt = firebase.firestore.FieldValue.serverTimestamp();
      console.log(`🏛️ Adding actionMessage: "Waiting for Govt Action"`);
    }

    // If approving, record approval timestamp
    if (newStatus === "Approved") {
      updateData.approvedAt = firebase.firestore.FieldValue.serverTimestamp();
      console.log(`✅ Recording approval timestamp`);
    }

    await db.collection("issues").doc(issueId).update(updateData);
    console.log(`✅ Issue ${issueId} status updated to "${newStatus}"`);
    console.log(`✅ Firebase update successful — fields:`, Object.keys(updateData));
    showToast(`Issue status changed to "${newStatus}"`, "success");

    // Show modal when forwarding to government
    if (newStatus === "Forwarded to Government") {
      showForwardModal(issueId);
    }

    // Refresh data (real-time UI update without page reload)
    await fetchIssues();
    renderStats();
    renderRecentIssues();
    renderAllIssues();
    renderDashboardCharts();
    renderAnalyticsCharts();

    console.log(`🔄 UI refreshed after status update`);
  } catch (err) {
    console.error("❌ Error updating status:", err);
    showToast("Failed to update status", "error");
  }
}

// ═══════════════════════════════════════
//  "FORWARDED TO AUTHORITY" MODAL
// ═══════════════════════════════════════
function showForwardModal(issueId) {
  const issue = allIssues.find((i) => i.id === issueId);
  const title = issue ? issue.title : "Issue";
  const modal = document.getElementById("modal-overlay");
  document.getElementById("modal-message").textContent =
    `"${title}" has been verified and forwarded to the relevant government department for action. The status is now "Forwarded to Government".`;
  modal.classList.remove("hidden");
  console.log(`🏛️ Forward modal shown for: ${title}`);
}

function closeForwardModal() {
  document.getElementById("modal-overlay").classList.add("hidden");
}

// ═══════════════════════════════════════
//  RENDER: DASHBOARD STATS
// ═══════════════════════════════════════
function renderStats() {
  const total = allIssues.length;

  // Case-insensitive matching for all status values
  const pending = allIssues.filter((i) => {
    const s = (i.status || '').toLowerCase();
    return s === 'pending';
  }).length;

  // In Progress: includes Approved, Forwarded, In Progress, Approved by Government
  const inProgress = allIssues.filter((i) => {
    const s = (i.status || '').toLowerCase();
    return s === 'in progress' || s === 'approved' || s === 'forwarded to government' || s === 'approved by government';
  }).length;

  // Resolved: includes workStatus === 'Completed'
  const resolved = allIssues.filter((i) => {
    const s = (i.status || '').toLowerCase();
    return s === 'resolved' || i.workStatus === 'Completed';
  }).length;

  animateCount("stat-total", total);
  animateCount("stat-pending", pending);
  animateCount("stat-progress", inProgress);
  animateCount("stat-resolved", resolved);

  console.log(`📊 Stats — Total: ${total}, Pending: ${pending}, In Progress: ${inProgress}, Resolved: ${resolved}`);
  console.log(`📊 Status breakdown:`);
  allIssues.forEach(i => console.log(`  - "${i.title}": status="${i.status}", workStatus="${i.workStatus || 'N/A'}"`));
}

// Smooth counting animation
function animateCount(elementId, target) {
  const el = document.getElementById(elementId);
  let current = 0;
  const step = Math.max(1, Math.ceil(target / 30));
  const interval = setInterval(() => {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(interval);
    }
    el.textContent = current;
  }, 30);
}

// ═══════════════════════════════════════
//  USER LOOKUP HELPER (Performance: O(1) by ID)
// ═══════════════════════════════════════
function getUserLookup() {
  const map = {};
  allUsers.forEach(u => { if (u && u.id) map[u.id] = u; });
  return map;
}

// ═══════════════════════════════════════
//  RENDER: RECENT ISSUES TABLE (Dashboard)
// ═══════════════════════════════════════
function renderRecentIssues() {
  const tbody = document.querySelector("#table-recent-issues tbody");
  const recent = allIssues.slice(0, 5);
  const userMap = getUserLookup();

  if (recent.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">No issues found</td></tr>`;
    return;
  }

  tbody.innerHTML = recent
    .map((issue, idx) => {
      const date = formatFirestoreDate(issue.createdAt);
      const thumb = issue.imageData
        ? `<img src="${issue.imageData}" alt="" class="issue-thumb" style="cursor:pointer" onclick="openImageModal('${issue.imageData.replace(/'/g, "\\'").substring(0, 2048)}')" />`
        : `<span class="material-symbols-outlined" style="font-size:20px; color:var(--text-muted)">image_not_supported</span>`;
      const votes = issue.votes || 0;
      const reporter = userMap[issue.userId];
      const reporterName = reporter ? escapeHtml(reporter.name || 'Unknown') : '<span class="text-muted-sm">—</span>';
      const shortId = (issue.id || '').substring(0, 8).toUpperCase();
      return `
      <tr>
        <td><code class="issue-id-code">#${shortId}</code></td>
        <td>${thumb}</td>
        <td><strong>${escapeHtml(issue.title || "Untitled")}</strong></td>
        <td>${reporterName}</td>
        <td>${escapeHtml(issue.category || "—")}</td>
        <td><span class="status-badge ${getStatusClass(issue.status)}">${issue.status || "pending"}</span></td>
        <td><span class="votes-badge"><span class="material-symbols-outlined" style="font-size:14px">thumb_up</span>${votes}</span></td>
        <td>${date}</td>
      </tr>`;
    })
    .join("");
}

// ═══════════════════════════════════════
//  RENDER: ALL ISSUES TABLE
// ═══════════════════════════════════════
function renderAllIssues(issues) {
  const data = issues || allIssues;
  const tbody = document.querySelector("#table-all-issues tbody");
  const userMap = getUserLookup();

  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="11" class="empty-state">No issues match your criteria</td></tr>`;
    return;
  }

  tbody.innerHTML = data
    .map((issue, idx) => {
      if (!issue) return ''; // safety
      const locationStr = getLocationDisplay(issue);
      const actionHtml = getActionButtons(issue);
      const thumb = issue.imageData
        ? `<img src="${issue.imageData}" alt="" class="issue-thumb" style="cursor:pointer" onclick="openImageModal(this.src)" />`
        : `<span class="material-symbols-outlined" style="font-size:20px; color:var(--text-muted)">image_not_supported</span>`;
      const votes = issue.votes || 0;
      const support = issue.repostCount || 0;
      const date = formatFirestoreDate(issue.createdAt);
      const shortId = (issue.id || '').substring(0, 8).toUpperCase();

      // User info lookup (performance-safe via map)
      const reporter = userMap[issue.userId];
      const reporterName = reporter ? escapeHtml(reporter.name || 'Unknown') : '<span class="text-muted-sm">N/A</span>';
      const reporterEmail = reporter ? escapeHtml(reporter.email || '') : '';
      const reporterPhone = reporter && reporter.phone ? escapeHtml(reporter.phone) : '';

      const userInfoHtml = `
        <div class="reporter-info">
          <strong class="reporter-name">${reporterName}</strong>
          ${reporterEmail ? `<span class="reporter-email">${reporterEmail}</span>` : ''}
          ${reporterPhone ? `<span class="reporter-phone"><span class="material-symbols-outlined" style="font-size:11px">call</span>${reporterPhone}</span>` : ''}
        </div>`;

      return `
      <tr>
        <td><code class="issue-id-code">#${shortId}</code></td>
        <td>${thumb}</td>
        <td><strong>${escapeHtml(issue.title || "Untitled")}</strong></td>
        <td>${userInfoHtml}</td>
        <td>${escapeHtml(issue.category || "—")}</td>
        <td><span class="location-text">${escapeHtml(locationStr)}</span></td>
        <td><span class="votes-badge"><span class="material-symbols-outlined" style="font-size:14px">thumb_up</span>${votes}</span></td>
        <td><span class="support-count-badge"><span class="material-symbols-outlined" style="font-size:14px">volunteer_activism</span>${support}</span></td>
        <td><span class="status-badge ${getStatusClass(issue.status)}">${issue.status || "pending"}</span></td>
        <td><span class="issue-date-cell">${date}</span></td>
        <td>
          <div class="action-group">
            ${actionHtml}
          </div>
        </td>
      </tr>`;
    })
    .join("");
}

// ═══════════════════════════════════════
//  LOCATION DISPLAY HELPER
// ═══════════════════════════════════════
function getLocationDisplay(issue) {
  // Case 1: Location is a plain text string (e.g. "Main Street")
  if (typeof issue.location === "string" && issue.location.trim()) {
    console.log(`📍 Location (string): "${issue.location}" for issue: ${issue.title}`);
    return issue.location;
  }

  // Case 2: Location is an object with lat/lng keys
  if (issue.location && typeof issue.location === "object") {
    const lat = issue.location.lat ?? issue.location.latitude ?? null;
    const lng = issue.location.lng ?? issue.location.longitude ?? null;
    if (lat !== null && lng !== null) {
      console.log(`📍 Location (object): Lat: ${lat}, Lng: ${lng} for issue: ${issue.title}`);
      return `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`;
    }
  }

  // Case 3: Top-level lat/lng or latitude/longitude fields
  const lat = issue.lat ?? issue.latitude ?? null;
  const lng = issue.lng ?? issue.longitude ?? null;
  if (lat !== null && lng !== null) {
    console.log(`📍 Location (top-level): Lat: ${lat}, Lng: ${lng} for issue: ${issue.title}`);
    return `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`;
  }

  console.log(`📍 Location: not available for issue: ${issue.title}`);
  return "—";
}

// ═══════════════════════════════════════
//  ACTION BUTTONS HELPER
// ═══════════════════════════════════════
function getActionButtons(issue) {
  const id = issue.id;
  const status = issue.status || "pending";

  // Step 1: Pending → Show Approve + Reject
  if (status === "pending") {
    return `
      <button class="btn-action btn-approve" onclick="handleApprove('${id}')" title="Approve Issue">
        <span class="material-symbols-outlined">check</span> Approve
      </button>
      <button class="btn-action btn-reject" onclick="updateIssueStatus('${id}', 'Rejected')" title="Reject Issue">
        <span class="material-symbols-outlined">close</span> Reject
      </button>`;
  }

  // Step 2: Approved → Show ✔ Checked button
  if (status === "Approved") {
    return `
      <button class="btn-action btn-checked" onclick="handleChecked('${id}')" title="Mark as Checked & Forward">
        <span class="material-symbols-outlined">verified</span> ✔ Checked
      </button>`;
  }

  // Step 3: Forwarded to Government → Show waiting message
  if (status === "Forwarded to Government") {
    return `
      <span class="waiting-govt-msg">
        <span class="material-symbols-outlined">schedule</span>
        Waiting for Govt Action
      </span>`;
  }

  // Step 4: In Progress → Show Resolve button (backward compatibility)
  if (status === "In Progress") {
    return `
      <button class="btn-action btn-resolve" onclick="updateIssueStatus('${id}', 'Resolved')" title="Mark Resolved">
        <span class="material-symbols-outlined">done_all</span> Resolve
      </button>`;
  }

  // Step 5: Resolved / Rejected → No actions
  if (status === "Resolved" || status === "Rejected") {
    return `<span style="color: var(--text-muted); font-size: 0.78rem; font-style: italic;">No action</span>`;
  }

  return "";
}

// ═══════════════════════════════════════
//  APPROVE HANDLER (Pending → Approved)
// ═══════════════════════════════════════
async function handleApprove(issueId) {
  console.log(`✅ Approve clicked for issue: ${issueId}`);
  await updateIssueStatus(issueId, "Approved");
}

// ═══════════════════════════════════════
//  CHECKED HANDLER (Approved → Forwarded to Government)
// ═══════════════════════════════════════
async function handleChecked(issueId) {
  console.log(`☑️ Checked clicked for issue: ${issueId}`);
  await updateIssueStatus(issueId, "Forwarded to Government");
}



// ═══════════════════════════════════════
//  CHARTS (Chart.js)
// ═══════════════════════════════════════
function renderDashboardCharts() {
  const pending = allIssues.filter((i) => (i.status || '').toLowerCase() === "pending").length;
  const approved = allIssues.filter((i) => (i.status || '').toLowerCase() === "approved").length;
  const forwarded = allIssues.filter((i) => (i.status || '').toLowerCase() === "forwarded to government").length;
  const inProgress = allIssues.filter((i) => (i.status || '').toLowerCase() === "in progress").length;
  const resolved = allIssues.filter((i) => (i.status || '').toLowerCase() === "resolved" || i.workStatus === "Completed").length;
  const rejected = allIssues.filter((i) => (i.status || '').toLowerCase() === "rejected" || (i.status || '').toLowerCase() === "rejected by government").length;
  const govtApproved = allIssues.filter((i) => (i.status || '').toLowerCase() === "approved by government").length;

  console.log(`📊 Dashboard Chart — Pending:${pending}, Approved:${approved}, Forwarded:${forwarded}, InProgress:${inProgress}, Resolved:${resolved}, Rejected:${rejected}, GovtApproved:${govtApproved}`);

  // ── Status Doughnut ──
  if (chartStatus) chartStatus.destroy();
  const ctx1 = document.getElementById("chart-status-doughnut").getContext("2d");
  chartStatus = new Chart(ctx1, {
    type: "doughnut",
    data: {
      labels: ["Pending", "Approved", "Forwarded", "In Progress", "Govt Approved", "Resolved", "Rejected"],
      datasets: [
        {
          data: [pending, approved, forwarded, inProgress, govtApproved, resolved, rejected],
          backgroundColor: ["#f59e0b", "#3b82f6", "#8b5cf6", "#6366f1", "#10b981", "#22c55e", "#ef4444"],
          borderColor: "transparent",
          borderWidth: 0,
          hoverOffset: 8
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "65%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#94a3b8", font: { family: "Inter", size: 12 }, padding: 16, usePointStyle: true }
        }
      }
    }
  });

  // ── Category Bar ──
  const categories = {};
  allIssues.forEach((i) => {
    const cat = i.category || "Uncategorized";
    categories[cat] = (categories[cat] || 0) + 1;
  });
  const catLabels = Object.keys(categories);
  const catData = Object.values(categories);

  // Populate category filter
  const catFilter = document.getElementById("filter-category");
  catFilter.innerHTML = `<option value="all">All</option>` +
    catLabels.map((c) => `<option value="${c}">${c}</option>`).join("");

  if (chartCategory) chartCategory.destroy();
  const ctx2 = document.getElementById("chart-category-bar").getContext("2d");
  chartCategory = new Chart(ctx2, {
    type: "bar",
    data: {
      labels: catLabels,
      datasets: [
        {
          label: "Issues",
          data: catData,
          backgroundColor: createGradientBars(ctx2, catLabels.length),
          borderRadius: 6,
          borderSkipped: false,
          barThickness: 30
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#94a3b8", font: { family: "Inter", size: 11 } }
        },
        y: {
          beginAtZero: true,
          grid: { color: "rgba(148, 163, 184, 0.08)" },
          ticks: { color: "#64748b", font: { family: "Inter", size: 11 }, stepSize: 1 }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

function renderAnalyticsCharts() {
  const pending = allIssues.filter((i) => (i.status || '').toLowerCase() === "pending").length;
  const approved = allIssues.filter((i) => (i.status || '').toLowerCase() === "approved").length;
  const forwarded = allIssues.filter((i) => (i.status || '').toLowerCase() === "forwarded to government").length;
  const inProgress = allIssues.filter((i) => (i.status || '').toLowerCase() === "in progress").length;
  const resolved = allIssues.filter((i) => (i.status || '').toLowerCase() === "resolved" || i.workStatus === "Completed").length;
  const rejected = allIssues.filter((i) => (i.status || '').toLowerCase() === "rejected" || (i.status || '').toLowerCase() === "rejected by government").length;
  const govtApproved = allIssues.filter((i) => (i.status || '').toLowerCase() === "approved by government").length;

  // ── Status Pie Chart (Analytics) ──
  if (chartAnalyticsStatus) chartAnalyticsStatus.destroy();
  const ctx3 = document.getElementById("chart-analytics-status").getContext("2d");
  chartAnalyticsStatus = new Chart(ctx3, {
    type: "pie",
    data: {
      labels: ["Pending", "Approved", "Forwarded", "In Progress", "Govt Approved", "Resolved", "Rejected"],
      datasets: [
        {
          data: [pending, approved, forwarded, inProgress, govtApproved, resolved, rejected],
          backgroundColor: ["#f59e0b", "#3b82f6", "#8b5cf6", "#6366f1", "#10b981", "#22c55e", "#ef4444"],
          borderColor: "#1a2235",
          borderWidth: 2,
          hoverOffset: 12
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#94a3b8", font: { family: "Inter", size: 13 }, padding: 20, usePointStyle: true }
        }
      }
    }
  });

  // ── Category Horizontal Bar (Analytics) ──
  const categories = {};
  allIssues.forEach((i) => {
    const cat = i.category || "Uncategorized";
    categories[cat] = (categories[cat] || 0) + 1;
  });

  if (chartAnalyticsCategory) chartAnalyticsCategory.destroy();
  const ctx4 = document.getElementById("chart-analytics-category").getContext("2d");
  chartAnalyticsCategory = new Chart(ctx4, {
    type: "bar",
    data: {
      labels: Object.keys(categories),
      datasets: [
        {
          label: "Issues",
          data: Object.values(categories),
          backgroundColor: createGradientBars(ctx4, Object.keys(categories).length),
          borderRadius: 8,
          borderSkipped: false
        }
      ]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: "rgba(148, 163, 184, 0.06)" },
          ticks: { color: "#64748b", font: { family: "Inter", size: 11 }, stepSize: 1 }
        },
        y: {
          grid: { display: false },
          ticks: { color: "#94a3b8", font: { family: "Inter", size: 12 } }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

// Generate gradient bar colors
function createGradientBars(ctx, count) {
  const palette = [
    ["#6366f1", "#a855f7"],
    ["#3b82f6", "#06b6d4"],
    ["#22c55e", "#10b981"],
    ["#f59e0b", "#f97316"],
    ["#ef4444", "#f43f5e"],
    ["#ec4899", "#a855f7"],
    ["#14b8a6", "#0ea5e9"],
    ["#8b5cf6", "#6366f1"]
  ];

  const colors = [];
  for (let i = 0; i < count; i++) {
    const [c1, c2] = palette[i % palette.length];
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, c1);
    gradient.addColorStop(1, c2);
    colors.push(gradient);
  }
  return colors;
}

// ═══════════════════════════════════════
//  FILTERS & SEARCH
// ═══════════════════════════════════════
function applyFilters() {
  const statusFilter = document.getElementById("filter-status").value;
  const categoryFilter = document.getElementById("filter-category").value;
  const searchTerm = document.getElementById("search-issues").value.toLowerCase().trim();

  let filtered = [...allIssues];

  if (statusFilter !== "all") {
    filtered = filtered.filter((i) => i.status === statusFilter);
  }

  if (categoryFilter !== "all") {
    filtered = filtered.filter((i) => i.category === categoryFilter);
  }

  if (searchTerm) {
    filtered = filtered.filter(
      (i) =>
        (i.title || "").toLowerCase().includes(searchTerm) ||
        (i.description || "").toLowerCase().includes(searchTerm) ||
        (i.category || "").toLowerCase().includes(searchTerm)
    );
  }

  console.log(`🔍 Filter applied — showing ${filtered.length} of ${allIssues.length} issues`);
  renderAllIssues(filtered);
}

// ═══════════════════════════════════════
//  RENDER USERS (Expandable List)
// ═══════════════════════════════════════
function renderUsers() {
  const container = document.getElementById('users-list-container');
  if (!container) return;

  if (allUsers.length === 0) {
    container.innerHTML = `<p class="empty-state" style="padding:1.5rem;">No users found</p>`;
    document.getElementById('stat-users').textContent = '0';
    document.getElementById('stat-admins').textContent = '0';
    return;
  }

  // Update stat cards
  document.getElementById('stat-users').textContent = allUsers.length;
  const adminCount = allUsers.filter(u => (u.role || '').toLowerCase() === 'admin').length;
  document.getElementById('stat-admins').textContent = adminCount;

  // Count contributions per user from allIssues
  const issueCountMap = {};
  allIssues.forEach(issue => {
    const uid = issue.userId;
    if (uid) issueCountMap[uid] = (issueCountMap[uid] || 0) + 1;
  });

  let html = '';
  allUsers.forEach(u => {
    if (!u) return;
    const name = escapeHtml(u.name || 'Unknown');
    const email = escapeHtml(u.email || '—');
    const role = u.role || 'user';
    const points = u.points || 0;
    const joined = formatFirestoreDate(u.createdAt);
    const status = u.status || 'active';
    const statusLabel = status === 'blocked' ? 'Blocked'
                      : status === 'temp_blocked' ? 'Temp Blocked'
                      : 'Active';
    const statusClass = status === 'blocked' ? 'status-rejected'
                      : status === 'temp_blocked' ? 'status-forwarded'
                      : 'status-approved';
    const roleClass = role === 'admin' ? 'status-approved' : 'status-pending';
    const issuesReported = issueCountMap[u.id] || 0;
    const isAdmin = role === 'admin';
    const phone = u.phone ? escapeHtml(u.phone) : '—';

    // Action buttons for expanded view
    const actionButtons = isAdmin ? `
      <button class="btn-action btn-approve" style="font-size:0.75rem; padding:5px 12px;" onclick="openPointsModal('${u.id}', '${name.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', ${points})">
        <span class="material-symbols-outlined" style="font-size:14px">stars</span> Manage Points
      </button>
    ` : `
      <div class="user-mgmt-actions">
        <button class="btn-action btn-approve" style="font-size:0.75rem; padding:5px 12px;" onclick="openPointsModal('${u.id}', '${name.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', ${points})">
          <span class="material-symbols-outlined" style="font-size:14px">stars</span> Points
        </button>
        ${status === 'active' ? `
          <button class="btn-action btn-forward" style="font-size:0.75rem; padding:5px 12px;" onclick="blockUser('${u.id}', '${name.replace(/'/g, "\\\'")}')">
            <span class="material-symbols-outlined" style="font-size:14px">block</span> Block
          </button>
          <button class="btn-action" style="font-size:0.75rem; padding:5px 12px; background:rgba(245,158,11,0.1); color:#f59e0b;" onclick="tempBlockUser('${u.id}', '${name.replace(/'/g, "\\\'")}')">
            <span class="material-symbols-outlined" style="font-size:14px">schedule</span> Temp Block
          </button>
        ` : `
          <button class="btn-action btn-approve" style="font-size:0.75rem; padding:5px 12px;" onclick="unblockUser('${u.id}', '${name.replace(/'/g, "\\\'")}')">
            <span class="material-symbols-outlined" style="font-size:14px">check_circle</span> Unblock
          </button>
        `}
        <button class="btn-action btn-reject" style="font-size:0.75rem; padding:5px 12px;" onclick="deleteUser('${u.id}', '${name.replace(/'/g, "\\\'")}')">
          <span class="material-symbols-outlined" style="font-size:14px">delete</span> Delete
        </button>
      </div>
    `;

    html += `
    <div class="user-expand-row${status !== 'active' ? ' user-blocked' : ''}" data-user-id="${u.id}">
      <div class="user-expand-header" onclick="toggleUserDetail('${u.id}')">
        <div class="user-expand-left">
          <button class="expand-btn" title="Expand">
            <span class="material-symbols-outlined" id="user-expand-icon-${u.id}">chevron_right</span>
          </button>
          <div class="user-avatar-circle">${(u.name || 'U').charAt(0).toUpperCase()}</div>
          <div class="user-expand-name">
            <strong>${name}</strong>
            <span class="user-expand-email">${email}</span>
          </div>
        </div>
        <div class="user-expand-badges">
          <span class="status-badge ${roleClass}">${role}</span>
          <span class="status-badge ${statusClass}" style="font-size:0.65rem;">${statusLabel}</span>
          <span class="user-expand-points"><span class="material-symbols-outlined" style="font-size:14px">stars</span>${points}</span>
          <span class="user-expand-date">${joined}</span>
        </div>
      </div>
      <div class="user-expand-detail hidden" id="user-detail-${u.id}">
        <div class="user-detail-grid">
          <div class="user-detail-item">
            <span class="material-symbols-outlined">email</span>
            <div><label>Email</label><p>${email}</p></div>
          </div>
          <div class="user-detail-item">
            <span class="material-symbols-outlined">call</span>
            <div><label>Phone</label><p>${phone}</p></div>
          </div>
          <div class="user-detail-item">
            <span class="material-symbols-outlined">badge</span>
            <div><label>Role</label><p style="text-transform:capitalize;">${role}</p></div>
          </div>
          <div class="user-detail-item">
            <span class="material-symbols-outlined">calendar_today</span>
            <div><label>Joined</label><p>${joined}</p></div>
          </div>
          <div class="user-detail-item">
            <span class="material-symbols-outlined">stars</span>
            <div><label>Points</label><p style="font-weight:700; color:#fbbf24;">${points}</p></div>
          </div>
          <div class="user-detail-item">
            <span class="material-symbols-outlined">flag</span>
            <div><label>Issues Reported</label><p>${issuesReported}</p></div>
          </div>
          <div class="user-detail-item">
            <span class="material-symbols-outlined">shield_person</span>
            <div><label>Account Status</label><p>${statusLabel}</p></div>
          </div>
          <div class="user-detail-item">
            <span class="material-symbols-outlined">fingerprint</span>
            <div><label>User ID</label><p style="font-family:monospace; font-size:0.72rem;">${u.id}</p></div>
          </div>
        </div>
        <div class="user-detail-actions">
          ${actionButtons}
        </div>
      </div>
    </div>`;
  });
  container.innerHTML = html;
}

// Toggle expand/collapse for user detail
function toggleUserDetail(userId) {
  const detail = document.getElementById(`user-detail-${userId}`);
  const icon = document.getElementById(`user-expand-icon-${userId}`);
  if (!detail) return;

  const isHidden = detail.classList.contains('hidden');
  // Close all others first
  document.querySelectorAll('.user-expand-detail').forEach(d => {
    if (d.id !== `user-detail-${userId}`) d.classList.add('hidden');
  });
  document.querySelectorAll('.user-expand-row .expand-btn .material-symbols-outlined').forEach(ic => {
    ic.textContent = 'chevron_right';
  });

  if (isHidden) {
    detail.classList.remove('hidden');
    if (icon) icon.textContent = 'expand_more';
  } else {
    detail.classList.add('hidden');
    if (icon) icon.textContent = 'chevron_right';
  }
}

// ===== USER MANAGEMENT =====
async function blockUser(userId, userName) {
  if (!confirm(`Block user "${userName}"? They will not be able to log in.`)) return;
  try {
    await db.collection('users').doc(userId).update({ status: 'blocked' });
    showToast(`🚫 ${userName} has been blocked`, 'success');
    console.log(`🚫 User blocked: ${userId}`);
    // Fire notification
    await db.collection('admin_notifications').add({
      message: `User "${userName}" has been blocked by admin`,
      type: 'user_blocked',
      userId: userId,
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    await loadAll();
  } catch (err) {
    console.error('Error blocking user:', err);
    showToast('Failed to block user', 'error');
  }
}

async function tempBlockUser(userId, userName) {
  if (!confirm(`Temporarily block "${userName}"? They will not be able to log in until unblocked.`)) return;
  try {
    await db.collection('users').doc(userId).update({ status: 'temp_blocked' });
    showToast(`⏳ ${userName} has been temporarily blocked`, 'success');
    console.log(`⏳ User temp blocked: ${userId}`);
    await loadAll();
  } catch (err) {
    console.error('Error temp blocking user:', err);
    showToast('Failed to temporarily block user', 'error');
  }
}

async function unblockUser(userId, userName) {
  try {
    await db.collection('users').doc(userId).update({ status: 'active' });
    showToast(`✅ ${userName} has been unblocked`, 'success');
    console.log(`✅ User unblocked: ${userId}`);
    await loadAll();
  } catch (err) {
    console.error('Error unblocking user:', err);
    showToast('Failed to unblock user', 'error');
  }
}

async function deleteUser(userId, userName) {
  if (!confirm(`⚠️ DELETE user "${userName}"?\n\nThis action CANNOT be undone. All user data will be permanently removed.`)) return;
  if (!confirm(`Are you ABSOLUTELY sure? This will delete "${userName}" forever.`)) return;
  try {
    await db.collection('users').doc(userId).delete();
    showToast(`🗑️ ${userName} has been deleted`, 'success');
    console.log(`🗑️ User deleted: ${userId}`);
    await loadAll();
  } catch (err) {
    console.error('Error deleting user:', err);
    showToast('Failed to delete user', 'error');
  }
}

// ═══════════════════════════════════════
//  RENDER: POINTS OVERVIEW (Dashboard)
// ═══════════════════════════════════════
function renderPointsOverview() {
  // Calculate aggregated stats
  const totalPoints = allUsers.reduce((sum, u) => sum + (u.points || 0), 0);
  const avgPoints = allUsers.length > 0 ? Math.round(totalPoints / allUsers.length) : 0;

  // Update stat cards
  const elTotal = document.getElementById('stat-total-points');
  const elAvg = document.getElementById('stat-avg-points');
  const elRewardsCount = document.getElementById('stat-rewards-count');
  const elRedemptionsCount = document.getElementById('stat-redemptions-count');

  if (elTotal) elTotal.textContent = totalPoints.toLocaleString();
  if (elAvg) elAvg.textContent = avgPoints.toLocaleString();
  if (elRewardsCount) elRewardsCount.textContent = allRewards.length;
  if (elRedemptionsCount) elRedemptionsCount.textContent = allRedemptions.length;

  console.log(`📊 Points Overview — Total: ${totalPoints}, Avg: ${avgPoints}, Rewards: ${allRewards.length}, Redemptions: ${allRedemptions.length}`);

  // ── Top Contributors Bar Chart ──
  const topUsers = allUsers
    .filter(u => (u.points || 0) > 0)
    .sort((a, b) => (b.points || 0) - (a.points || 0))
    .slice(0, 8);

  if (chartPointsBar) chartPointsBar.destroy();
  const ctx1 = document.getElementById('chart-points-bar');
  if (ctx1) {
    chartPointsBar = new Chart(ctx1.getContext('2d'), {
      type: 'bar',
      data: {
        labels: topUsers.map(u => u.name || 'Unknown'),
        datasets: [{
          label: 'Points',
          data: topUsers.map(u => u.points || 0),
          backgroundColor: createGradientBars(ctx1.getContext('2d'), topUsers.length),
          borderRadius: 6,
          borderSkipped: false,
          barThickness: topUsers.length <= 4 ? 40 : 24
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 }, maxRotation: 45 }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
            ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, stepSize: 1 }
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  // ── Points Distribution Doughnut ──
  // Group users into point tiers
  const tiers = {
    '0 pts': allUsers.filter(u => (u.points || 0) === 0).length,
    '1–10 pts': allUsers.filter(u => (u.points || 0) >= 1 && (u.points || 0) <= 10).length,
    '11–50 pts': allUsers.filter(u => (u.points || 0) >= 11 && (u.points || 0) <= 50).length,
    '51–150 pts': allUsers.filter(u => (u.points || 0) >= 51 && (u.points || 0) <= 150).length,
    '150+ pts': allUsers.filter(u => (u.points || 0) > 150).length,
  };
  // Filter out empty tiers
  const tierLabels = Object.keys(tiers).filter(k => tiers[k] > 0);
  const tierData = tierLabels.map(k => tiers[k]);
  const tierColors = ['#64748b', '#3b82f6', '#8b5cf6', '#f59e0b', '#22c55e'];

  if (chartPointsDoughnut) chartPointsDoughnut.destroy();
  const ctx2 = document.getElementById('chart-points-doughnut');
  if (ctx2) {
    chartPointsDoughnut = new Chart(ctx2.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: tierLabels,
        datasets: [{
          data: tierData,
          backgroundColor: tierColors.slice(0, tierLabels.length),
          borderColor: 'transparent',
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 }, padding: 14, usePointStyle: true }
          }
        }
      }
    });
  }
}

// ═══════════════════════════════════════
//  RENDER: REWARDS SECTION
// ═══════════════════════════════════════
function renderRewardsSection() {
  // Stats
  const totalPointsRedeemed = allRedemptions.reduce((sum, r) => sum + (r.pointsSpent || 0), 0);
  const elRewardsTotal = document.getElementById('stat-rewards-total');
  const elRedemptionsTotal = document.getElementById('stat-redemptions-total');
  const elPointsRedeemed = document.getElementById('stat-points-redeemed');
  if (elRewardsTotal) elRewardsTotal.textContent = allRewards.length;
  if (elRedemptionsTotal) elRedemptionsTotal.textContent = allRedemptions.length;
  if (elPointsRedeemed) elPointsRedeemed.textContent = totalPointsRedeemed.toLocaleString();

  // Rewards Table with CRUD actions
  const rewardsTbody = document.querySelector('#table-rewards tbody');
  if (rewardsTbody) {
    if (allRewards.length === 0) {
      rewardsTbody.innerHTML = `<tr><td colspan="5" class="empty-state">No rewards configured yet. Click "Create Reward" to add one.</td></tr>`;
    } else {
      rewardsTbody.innerHTML = allRewards.map(r => {
        const isActive = r.active !== false;
        const statusBadge = isActive
          ? '<span style="display:inline-flex;align-items:center;gap:3px;padding:3px 10px;border-radius:20px;font-size:0.72rem;font-weight:700;background:rgba(34,197,94,0.12);color:#22c55e;"><span class="material-symbols-outlined" style="font-size:12px;">check_circle</span>Active</span>'
          : '<span style="display:inline-flex;align-items:center;gap:3px;padding:3px 10px;border-radius:20px;font-size:0.72rem;font-weight:700;background:rgba(239,68,68,0.12);color:#ef4444;"><span class="material-symbols-outlined" style="font-size:12px;">cancel</span>Disabled</span>';
        return `
          <tr>
            <td><strong>${escapeHtml(r.name || 'Untitled')}</strong></td>
            <td class="text-truncate">${escapeHtml(r.description || '\u2014')}</td>
            <td><span style="display:inline-flex;align-items:center;gap:4px;font-weight:700;color:#fbbf24;"><span class="material-symbols-outlined" style="font-size:14px">stars</span>${r.requiredPoints || 0}</span></td>
            <td>${statusBadge}</td>
            <td>
              <div style="display:flex;gap:6px;">
                <button class="btn-sm" onclick="toggleRewardStatus('${r.id}', ${!isActive})" title="${isActive ? 'Disable' : 'Enable'}" style="padding:4px 8px;font-size:0.72rem;background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.2);border-radius:6px;cursor:pointer;color:var(--accent-light);">
                  <span class="material-symbols-outlined" style="font-size:14px;">${isActive ? 'toggle_on' : 'toggle_off'}</span>
                </button>
                <button class="btn-sm" onclick="editReward('${r.id}')" title="Edit" style="padding:4px 8px;font-size:0.72rem;background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.2);border-radius:6px;cursor:pointer;color:#fbbf24;">
                  <span class="material-symbols-outlined" style="font-size:14px;">edit</span>
                </button>
                <button class="btn-sm" onclick="deleteRewardItem('${r.id}', '${escapeHtml(r.name || '')}')" title="Delete" style="padding:4px 8px;font-size:0.72rem;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);border-radius:6px;cursor:pointer;color:#ef4444;">
                  <span class="material-symbols-outlined" style="font-size:14px;">delete</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  // Redemptions Table
  const redemptionsTbody = document.querySelector('#table-redemptions tbody');
  if (redemptionsTbody) {
    if (allRedemptions.length === 0) {
      redemptionsTbody.innerHTML = `<tr><td colspan="4" class="empty-state">No redemptions yet. Users can redeem rewards from the Rewards Marketplace.</td></tr>`;
    } else {
      redemptionsTbody.innerHTML = allRedemptions.map(r => {
        const user = allUsers.find(u => u.id === r.userId);
        const userName = user ? escapeHtml(user.name || user.email || 'Unknown') : escapeHtml(r.userName || 'Unknown');
        const date = formatFirestoreDate(r.redeemedAt);
        return `
          <tr>
            <td><strong>${userName}</strong></td>
            <td>${escapeHtml(r.rewardName || '\u2014')}</td>
            <td><span style="display:inline-flex;align-items:center;gap:4px;font-weight:700;color:#ef4444;"><span class="material-symbols-outlined" style="font-size:14px">remove_circle</span>${r.pointsSpent || 0}</span></td>
            <td>${date}</td>
          </tr>
        `;
      }).join('');
    }
  }

  console.log(`\ud83d\udcca Rewards Section \u2014 ${allRewards.length} rewards, ${allRedemptions.length} redemptions, ${totalPointsRedeemed} pts redeemed`);
}

// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
//  REWARD CRUD OPERATIONS
// \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550
let _editingRewardId = null;

function openRewardModal(rewardId) {
  _editingRewardId = rewardId || null;
  document.getElementById('reward-modal-title').textContent = rewardId ? 'Edit Reward' : 'Create Reward';

  if (rewardId) {
    const r = allRewards.find(rw => rw.id === rewardId);
    if (r) {
      document.getElementById('reward-field-name').value = r.name || '';
      document.getElementById('reward-field-desc').value = r.description || '';
      document.getElementById('reward-field-points').value = r.requiredPoints || '';
      document.getElementById('reward-field-icon').value = r.icon || '';
      document.getElementById('reward-field-active').checked = r.active !== false;
    }
  } else {
    document.getElementById('reward-field-name').value = '';
    document.getElementById('reward-field-desc').value = '';
    document.getElementById('reward-field-points').value = '';
    document.getElementById('reward-field-icon').value = '';
    document.getElementById('reward-field-active').checked = true;
  }

  document.getElementById('reward-modal-overlay').classList.remove('hidden');
}

function closeRewardModal() {
  _editingRewardId = null;
  document.getElementById('reward-modal-overlay').classList.add('hidden');
}

async function saveReward() {
  const name = document.getElementById('reward-field-name').value.trim();
  const description = document.getElementById('reward-field-desc').value.trim();
  const requiredPoints = parseInt(document.getElementById('reward-field-points').value);
  const icon = document.getElementById('reward-field-icon').value.trim() || 'redeem';
  const active = document.getElementById('reward-field-active').checked;

  if (!name) { showToast('Reward name is required', 'error'); return; }
  if (!requiredPoints || requiredPoints <= 0) { showToast('Points must be a positive number', 'error'); return; }

  // Check for duplicates (only for new rewards)
  if (!_editingRewardId) {
    const duplicate = allRewards.find(r => r.name.toLowerCase() === name.toLowerCase());
    if (duplicate) { showToast('A reward with this name already exists', 'error'); return; }
  }

  try {
    if (_editingRewardId) {
      await db.collection('rewards').doc(_editingRewardId).update({
        name, description, requiredPoints, icon, active,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      showToast('Reward updated successfully!', 'success');
    } else {
      await db.collection('rewards').add({
        name, description, requiredPoints, icon, active,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      showToast('Reward created successfully!', 'success');
    }
    closeRewardModal();
    await fetchRewards();
    renderRewardsSection();
  } catch (err) {
    console.error('Save reward error:', err);
    showToast('Failed to save reward: ' + err.message, 'error');
  }
}

function editReward(rewardId) {
  openRewardModal(rewardId);
}

async function deleteRewardItem(rewardId, rewardName) {
  if (!confirm(`Delete reward "${rewardName}"? This cannot be undone.`)) return;
  try {
    await db.collection('rewards').doc(rewardId).delete();
    showToast('Reward deleted', 'success');
    await fetchRewards();
    renderRewardsSection();
  } catch (err) {
    console.error('Delete reward error:', err);
    showToast('Failed to delete: ' + err.message, 'error');
  }
}

async function toggleRewardStatus(rewardId, newActive) {
  try {
    await db.collection('rewards').doc(rewardId).update({
      active: newActive,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    showToast(newActive ? 'Reward enabled' : 'Reward disabled', 'success');
    await fetchRewards();
    renderRewardsSection();
  } catch (err) {
    console.error('Toggle reward error:', err);
    showToast('Failed to toggle status', 'error');
  }
}

// ═══════════════════════════════════════
//  POINTS MANAGEMENT MODAL
// ═══════════════════════════════════════
let _pointsTargetUserId = null;

function openPointsModal(userId, userName, currentPoints) {
  _pointsTargetUserId = userId;
  document.getElementById('points-user-info').textContent = `User: ${userName} — Current: ${currentPoints} pts`;
  document.getElementById('points-amount').value = '';
  document.getElementById('points-reason').value = '';
  document.getElementById('points-modal-overlay').classList.remove('hidden');
}

function closePointsModal() {
  _pointsTargetUserId = null;
  document.getElementById('points-modal-overlay').classList.add('hidden');
}

async function handleAddPoints() {
  if (!_pointsTargetUserId) return;
  const amount = parseInt(document.getElementById('points-amount').value);
  const reason = document.getElementById('points-reason').value.trim() || 'Admin adjustment';

  if (!amount || amount <= 0) {
    showToast('Please enter a valid positive number', 'error');
    return;
  }

  try {
    await db.collection('users').doc(_pointsTargetUserId).update({
      points: firebase.firestore.FieldValue.increment(amount)
    });
    showToast(`+${amount} points awarded! (${reason})`, 'success');
    closePointsModal();
    await fetchUsers();
    renderUsers();
  } catch (err) {
    console.error('Add points error:', err);
    showToast('Failed to add points: ' + err.message, 'error');
  }
}

async function handleDeductPoints() {
  if (!_pointsTargetUserId) return;
  const amount = parseInt(document.getElementById('points-amount').value);
  const reason = document.getElementById('points-reason').value.trim() || 'Admin adjustment';

  if (!amount || amount <= 0) {
    showToast('Please enter a valid positive number', 'error');
    return;
  }

  try {
    await db.collection('users').doc(_pointsTargetUserId).update({
      points: firebase.firestore.FieldValue.increment(-amount)
    });
    // Floor at 0
    const doc = await db.collection('users').doc(_pointsTargetUserId).get();
    if (doc.exists && (doc.data().points || 0) < 0) {
      await db.collection('users').doc(_pointsTargetUserId).update({ points: 0 });
    }
    showToast(`-${amount} points deducted. (${reason})`, 'success');
    closePointsModal();
    await fetchUsers();
    renderUsers();
  } catch (err) {
    console.error('Deduct points error:', err);
    showToast('Failed to deduct points: ' + err.message, 'error');
  }
}

// ═══════════════════════════════════════
//  UTILITIES
// ═══════════════════════════════════════
function getStatusClass(status) {
  switch (status) {
    case "pending":
      return "status-pending";
    case "Approved":
      return "status-approved";
    case "In Progress":
      return "status-in-progress";
    case "Forwarded to Government":
      return "status-forwarded";
    case "Resolved":
      return "status-resolved";
    case "Rejected":
      return "status-rejected";
    default:
      return "status-pending";
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Safely format a Firestore timestamp, JS Date, or epoch number
 */
function formatFirestoreDate(val) {
  if (!val) return '—';
  // Firestore Timestamp object (has .seconds)
  if (val.seconds) {
    return new Date(val.seconds * 1000).toLocaleDateString('en-IN');
  }
  // Firestore Timestamp object (has .toDate)
  if (typeof val.toDate === 'function') {
    return val.toDate().toLocaleDateString('en-IN');
  }
  // Epoch milliseconds (number)
  if (typeof val === 'number') {
    return new Date(val).toLocaleDateString('en-IN');
  }
  // ISO string or other string
  if (typeof val === 'string') {
    const d = new Date(val);
    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN');
  }
  return '—';
}

// ═══════════════════════════════════════
//  FUND REQUESTS — FETCH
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

async function fetchAdminBalance() {
  console.log("📥 Fetching admin wallet balance…");
  try {
    const doc = await db.collection("platform_config").doc("admin_wallet").get();
    if (doc.exists) {
      adminBalance = doc.data().balance || 0;
    } else {
      adminBalance = 0;
    }
    console.log(`✅ Admin balance: ₹${adminBalance}`);
  } catch (err) {
    console.error("❌ Error fetching admin balance:", err);
    adminBalance = 0;
  }
}

// ═══════════════════════════════════════
//  FUND REQUESTS — SUBMIT
// ═══════════════════════════════════════
async function submitFundRequest() {
  const amountEl = document.getElementById('fund-req-amount');
  const purposeEl = document.getElementById('fund-req-purpose');
  const descEl = document.getElementById('fund-req-description');

  const amount = parseFloat(amountEl.value);
  const purpose = purposeEl.value.trim();
  const description = descEl.value.trim();

  // Validation
  if (!amount || amount <= 0 || isNaN(amount)) {
    showToast('Please enter a valid amount greater than 0', 'error');
    return;
  }
  if (!purpose) {
    showToast('Please enter a purpose for the fund request', 'error');
    return;
  }

  console.log(`💰 Submitting fund request — ₹${amount}, Purpose: "${purpose}"`);

  try {
    await db.collection('fund_requests').add({
      amount: amount,
      purpose: purpose,
      description: description || '',
      status: 'pending',
      requestedBy: 'admin',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // Clear form
    amountEl.value = '';
    purposeEl.value = '';
    descEl.value = '';

    showToast(`Fund request of ₹${amount.toLocaleString('en-IN')} submitted!`, 'success');
    console.log("✅ Fund request submitted successfully");

    await fetchFundRequests();
    renderFundRequestsSection();
  } catch (err) {
    console.error("❌ Error submitting fund request:", err);
    showToast('Failed to submit fund request', 'error');
  }
}

// ═══════════════════════════════════════
//  FUND REQUESTS — RENDER
// ═══════════════════════════════════════
function renderFundRequestsSection() {
  // Balance
  const balanceEl = document.getElementById('admin-wallet-balance');
  if (balanceEl) balanceEl.textContent = `₹${Number(adminBalance).toLocaleString('en-IN')}`;

  // Stats
  const total = allFundRequests.length;
  const pending = allFundRequests.filter(r => r.status === 'pending').length;
  const approved = allFundRequests.filter(r => r.status === 'approved').length;

  animateCount('admin-fund-total', total);
  animateCount('admin-fund-pending', pending);
  animateCount('admin-fund-approved', approved);

  // Table
  const tbody = document.querySelector('#admin-table-fund-requests tbody');
  if (!tbody) return;

  if (allFundRequests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No fund requests yet. Use the form above to request funds.</td></tr>`;
    return;
  }

  tbody.innerHTML = allFundRequests.map(req => {
    const date = formatFirestoreDate(req.createdAt);
    const amount = `₹${Number(req.amount || 0).toLocaleString('en-IN')}`;
    const statusClass = req.status === 'approved' ? 'fund-status-approved'
                      : req.status === 'rejected' ? 'fund-status-rejected'
                      : 'fund-status-pending';
    const statusLabel = (req.status || 'pending').charAt(0).toUpperCase() + (req.status || 'pending').slice(1);

    return `
      <tr>
        <td><span class="fund-amount">${amount}</span></td>
        <td><strong>${escapeHtml(req.purpose || '—')}</strong></td>
        <td class="text-truncate" title="${escapeHtml(req.description || '')}">${escapeHtml(req.description || '—')}</td>
        <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
        <td>${date}</td>
      </tr>`;
  }).join('');

  console.log(`📊 Fund Requests — Total: ${total}, Pending: ${pending}, Approved: ${approved}, Balance: ₹${adminBalance}`);
}

// ═══════════════════════════════════════
//  FUNDING & REWARD ANALYTICS (READ-ONLY)
// ═══════════════════════════════════════
function tsToDateAdmin(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate();
  if (ts.seconds) return new Date(ts.seconds * 1000);
  if (typeof ts === 'number') return new Date(ts);
  if (typeof ts === 'string') { const d = new Date(ts); return isNaN(d.getTime()) ? null : d; }
  return null;
}

function getAdminDateRanges() {
  const now = new Date();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - 7); weekStart.setHours(0,0,0,0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);
  return { now, weekStart, monthStart, yearStart };
}

function getAdminMonthlyBreakdown(items, amountField, dateField) {
  const months = {};
  const labels = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    labels.push(d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
    months[key] = 0;
  }
  items.forEach(item => {
    const amt = Number(item[amountField] || 0);
    if (amt <= 0) return;
    const d = tsToDateAdmin(item[dateField]);
    if (!d) return;
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    if (months.hasOwnProperty(key)) months[key] += amt;
  });
  return { labels, data: Object.values(months) };
}

function getAdminMonthlyCountBreakdown(items, dateField) {
  const months = {};
  const labels = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    labels.push(d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
    months[key] = 0;
  }
  items.forEach(item => {
    const d = tsToDateAdmin(item[dateField]);
    if (!d) return;
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    if (months.hasOwnProperty(key)) months[key]++;
  });
  return { labels, data: Object.values(months) };
}

function renderAdminFundingAnalytics() {
  const { weekStart, monthStart, yearStart } = getAdminDateRanges();
  const fmt = n => `\u20b9${Number(n).toLocaleString('en-IN')}`;

  // ── Sanctions Funding ──
  let sanctionWeekly = 0, sanctionMonthly = 0, sanctionYearly = 0, sanctionTotal = 0;
  allIssues.forEach(issue => {
    const amt = Number(issue.sanctionAmount || 0);
    if (amt <= 0) return;
    sanctionTotal += amt;
    const d = tsToDateAdmin(issue.govtApprovedAt);
    if (!d) return;
    if (d >= yearStart) sanctionYearly += amt;
    if (d >= monthStart) sanctionMonthly += amt;
    if (d >= weekStart) sanctionWeekly += amt;
  });

  // ── Fund Requests Funding ──
  let fundWeekly = 0, fundMonthly = 0, fundYearly = 0, fundTotal = 0;
  allFundRequests.filter(r => r.status === 'approved').forEach(req => {
    const amt = Number(req.amount || 0);
    if (amt <= 0) return;
    fundTotal += amt;
    const d = tsToDateAdmin(req.approvedAt || req.createdAt);
    if (!d) return;
    if (d >= yearStart) fundYearly += amt;
    if (d >= monthStart) fundMonthly += amt;
    if (d >= weekStart) fundWeekly += amt;
  });

  const totalWeekly = sanctionWeekly + fundWeekly;
  const totalMonthly = sanctionMonthly + fundMonthly;
  const totalYearly = sanctionYearly + fundYearly;
  const totalAll = sanctionTotal + fundTotal;

  const el = id => document.getElementById(id);
  if (el('admin-funding-weekly')) el('admin-funding-weekly').textContent = fmt(totalWeekly);
  if (el('admin-funding-monthly')) el('admin-funding-monthly').textContent = fmt(totalMonthly);
  if (el('admin-funding-yearly')) el('admin-funding-yearly').textContent = fmt(totalYearly);
  if (el('admin-funding-total')) el('admin-funding-total').textContent = fmt(totalAll);

  // ── Sanctions Chart ──
  const sanctionedIssues = allIssues.filter(i => (i.sanctionAmount || 0) > 0);
  const sanctionBD = getAdminMonthlyBreakdown(sanctionedIssues, 'sanctionAmount', 'govtApprovedAt');
  if (chartAdminSanctionsTrend) chartAdminSanctionsTrend.destroy();
  const ctx1 = document.getElementById('admin-chart-sanctions-trend');
  if (ctx1) {
    chartAdminSanctionsTrend = new Chart(ctx1.getContext('2d'), {
      type: 'bar',
      data: { labels: sanctionBD.labels, datasets: [{ label: 'Sanctions (\u20b9)', data: sanctionBD.data, backgroundColor: 'rgba(99,102,241,0.6)', borderColor: '#6366f1', borderWidth: 2, borderRadius: 6, borderSkipped: false }] },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } }, y: { beginAtZero: true, grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, callback: v => '\u20b9'+v.toLocaleString('en-IN') } } }, plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } } } }
    });
  }

  // ── Fund Requests Chart ──
  const approvedReqs = allFundRequests.filter(r => r.status === 'approved');
  const fundBD = getAdminMonthlyBreakdown(approvedReqs, 'amount', 'approvedAt');
  if (chartAdminFundTrend) chartAdminFundTrend.destroy();
  const ctx2 = document.getElementById('admin-chart-fund-trend');
  if (ctx2) {
    chartAdminFundTrend = new Chart(ctx2.getContext('2d'), {
      type: 'line',
      data: { labels: fundBD.labels, datasets: [{ label: 'Fund Requests (\u20b9)', data: fundBD.data, borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.15)', borderWidth: 3, fill: true, tension: 0.4, pointRadius: 5, pointBackgroundColor: '#22c55e' }] },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } }, y: { beginAtZero: true, grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, callback: v => '\u20b9'+v.toLocaleString('en-IN') } } }, plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } } } }
    });
  }

  // ── Reward Analytics ──
  let rewardWeekly = 0, rewardMonthly = 0, rewardYearly = 0;
  allRedemptions.forEach(r => {
    const d = tsToDateAdmin(r.redeemedAt);
    if (!d) return;
    if (d >= yearStart) rewardYearly++;
    if (d >= monthStart) rewardMonthly++;
    if (d >= weekStart) rewardWeekly++;
  });
  if (el('admin-rewards-weekly')) el('admin-rewards-weekly').textContent = rewardWeekly;
  if (el('admin-rewards-monthly')) el('admin-rewards-monthly').textContent = rewardMonthly;
  if (el('admin-rewards-yearly')) el('admin-rewards-yearly').textContent = rewardYearly;

  // ── Reward Trend Chart ──
  const rewardBD = getAdminMonthlyCountBreakdown(allRedemptions, 'redeemedAt');
  if (chartAdminRewardsTrend) chartAdminRewardsTrend.destroy();
  const ctx3 = document.getElementById('admin-chart-rewards-trend');
  if (ctx3) {
    chartAdminRewardsTrend = new Chart(ctx3.getContext('2d'), {
      type: 'bar',
      data: { labels: rewardBD.labels, datasets: [{ label: 'Redemptions', data: rewardBD.data, backgroundColor: 'rgba(251,191,36,0.5)', borderColor: '#fbbf24', borderWidth: 2, borderRadius: 6, borderSkipped: false }] },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } }, y: { beginAtZero: true, grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, stepSize: 1 } } }, plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } } } }
    });
  }

  console.log(`📊 Admin Funding Analytics — Weekly: ${fmt(totalWeekly)}, Monthly: ${fmt(totalMonthly)}, Yearly: ${fmt(totalYearly)} | Rewards W:${rewardWeekly} M:${rewardMonthly} Y:${rewardYearly}`);
}

// ═══════════════════════════════════════
//  MAIN LOAD FUNCTION
// ═══════════════════════════════════════
async function loadAll() {
  console.log("🔄 Loading all data…");
  await Promise.all([fetchIssues(), fetchUsers(), fetchRewards(), fetchRedemptions(), fetchAdminNotifications(), fetchFundRequests(), fetchAdminBalance()]);

  renderStats();
  renderRecentIssues();
  renderAllIssues();
  renderUsers();
  renderDashboardCharts();
  renderAnalyticsCharts();
  renderPointsOverview();
  renderRewardsSection();
  renderAdminNotifications();
  renderFundRequestsSection();
  renderAdminFundingAnalytics();

  console.log("✅ All data loaded and rendered");
}

// ═══════════════════════════════════════
//  ADMIN NOTIFICATIONS
// ═══════════════════════════════════════
async function fetchAdminNotifications() {
  console.log("📥 Fetching admin notifications…");
  try {
    const snapshot = await db.collection('admin_notifications').orderBy('createdAt', 'desc').limit(20).get();
    allNotifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Fetched ${allNotifications.length} admin notifications`);
  } catch (err) {
    console.error("❌ Error fetching admin notifications:", err);
    allNotifications = [];
  }
}

function renderAdminNotifications() {
  const badge = document.getElementById('notif-badge');
  const list = document.getElementById('notif-list');
  if (!badge || !list) return;

  const unread = allNotifications.filter(n => !n.read).length;
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : unread;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  if (allNotifications.length === 0) {
    list.innerHTML = `<p class="empty-state" style="padding:1.5rem; font-size:0.8rem; text-align:center; color:var(--text-muted)">No notifications yet</p>`;
    return;
  }

  list.innerHTML = allNotifications.map(n => {
    const icon = n.type === 'reward_claimed' ? 'redeem'
               : n.type === 'govt_approved' ? 'verified'
               : n.type === 'govt_rejected' ? 'cancel'
               : 'notifications';
    const iconColor = n.type === 'reward_claimed' ? '#fbbf24'
                    : n.type === 'govt_approved' ? '#22c55e'
                    : n.type === 'govt_rejected' ? '#ef4444'
                    : '#8b5cf6';
    const time = formatFirestoreDate(n.createdAt);
    const unreadClass = n.read ? '' : 'notif-unread';
    return `
      <div class="notif-item ${unreadClass}" data-id="${n.id}" onclick="markNotifRead('${n.id}')">
        <span class="material-symbols-outlined" style="font-size:20px; color:${iconColor}">${icon}</span>
        <div class="notif-item-body">
          <p>${escapeHtml(n.message || '')}</p>
          <span class="notif-time">${time}</span>
        </div>
      </div>`;
  }).join('');
}

function toggleNotifDropdown(e) {
  if (e) e.stopPropagation(); // Prevent document click from immediately closing
  const dd = document.getElementById('notif-dropdown');
  dd.classList.toggle('hidden');
}

async function markNotifRead(notifId) {
  try {
    await db.collection('admin_notifications').doc(notifId).update({ read: true });
    const n = allNotifications.find(x => x.id === notifId);
    if (n) n.read = true;
    renderAdminNotifications();
  } catch (err) {
    console.error('Error marking notification read:', err);
  }
}


async function markAllNotifsRead() {
  try {
    const unread = allNotifications.filter(n => !n.read);
    for (const n of unread) {
      await db.collection('admin_notifications').doc(n.id).update({ read: true });
      n.read = true;
    }
    renderAdminNotifications();
    showToast('All notifications marked as read', 'success');
  } catch (err) {
    console.error('Error marking all read:', err);
  }
}

// ═══════════════════════════════════════
//  IMAGE PREVIEW MODAL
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
  // Close if clicking backdrop (not the image itself) or X button
  if (forceClose || e.target === overlay) {
    overlay.classList.add('hidden');
    const img = document.getElementById('image-modal-img');
    if (img) img.src = '';
  }
}

// ═══════════════════════════════════════
//  ADMIN ALERT MESSAGING SYSTEM
// ═══════════════════════════════════════
async function sendAdminAlert() {
  const input = document.getElementById('alert-message-input');
  if (!input) return;
  const message = input.value.trim();
  if (!message) {
    showToast('Please enter an alert message', 'warning');
    return;
  }
  try {
    await db.collection('user_alerts').add({
      message: message,
      sentBy: 'admin',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      read: false
    });
    input.value = '';
    showToast('📢 Alert sent to all users!', 'success');
    console.log('📢 Admin alert sent:', message);
  } catch (err) {
    console.error('❌ Error sending alert:', err);
    showToast('Failed to send alert', 'error');
  }
}

// ═══════════════════════════════════════
//  SIGN OUT
// ═══════════════════════════════════════
function handleLogout() {
  localStorage.removeItem("admin");
  localStorage.removeItem("civic_assembly_session");
  localStorage.removeItem("civic_admin_role");
  console.log("🚪 Admin signed out — localStorage 'admin' removed");
  showToast("Signed out successfully", "success");
  setTimeout(() => {
    window.location.href = "admin-login.html";
  }, 800);
}

// ═══════════════════════════════════════
//  EVENT LISTENERS & INIT
// ═══════════════════════════════════════
document.addEventListener("DOMContentLoaded", async () => {
  console.log("🚀 Admin Panel initializing…");

  // Check admin access
  const access = await checkAdminAccess();
  if (!access) return;

  // Navigation clicks
  document.querySelectorAll(".nav-item[data-section]").forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(item.dataset.section);
    });
  });

  // Mobile sidebar toggle
  document.getElementById("hamburger-btn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-overlay").classList.add("active");
  });

  document.getElementById("sidebar-overlay").addEventListener("click", () => {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-overlay").classList.remove("active");
  });

  // Refresh button
  document.getElementById("btn-refresh").addEventListener("click", () => {
    showToast("Refreshing data…", "info");
    loadAll();
  });

  // Logout
  document.getElementById("btn-logout").addEventListener("click", handleLogout);

  // Modal close
  document.getElementById("modal-close-btn").addEventListener("click", closeForwardModal);
  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeForwardModal();
  });

  // Filters & Search
  document.getElementById("filter-status").addEventListener("change", applyFilters);
  document.getElementById("filter-category").addEventListener("change", applyFilters);
  document.getElementById("search-issues").addEventListener("input", applyFilters);

  // Points modal
  document.getElementById("btn-add-points").addEventListener("click", handleAddPoints);
  document.getElementById("btn-deduct-points").addEventListener("click", handleDeductPoints);
  document.getElementById("btn-close-points-modal").addEventListener("click", closePointsModal);
  document.getElementById("points-modal-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closePointsModal();
  });

  // Notification bell — toggle on click
  document.getElementById('btn-notifications').addEventListener('click', function(e) {
    e.stopPropagation();
    toggleNotifDropdown(e);
  });
  document.getElementById('btn-mark-all-read').addEventListener('click', function(e) {
    e.stopPropagation();
    markAllNotifsRead();
  });

  // Notification close X button
  const btnCloseNotif = document.getElementById('btn-close-notif');
  if (btnCloseNotif) {
    btnCloseNotif.addEventListener('click', function(e) {
      e.stopPropagation();
      const dd = document.getElementById('notif-dropdown');
      if (dd) dd.classList.add('hidden');
    });
  }

  // Close notification dropdown when clicking OUTSIDE (using mousedown for reliability)
  document.addEventListener('mousedown', function(e) {
    const wrap = document.getElementById('notif-bell-wrap');
    const dd = document.getElementById('notif-dropdown');
    if (wrap && dd && !dd.classList.contains('hidden') && !wrap.contains(e.target)) {
      dd.classList.add('hidden');
    }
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

  // Send Alert button
  const btnSendAlert = document.getElementById('btn-send-alert');
  if (btnSendAlert) {
    btnSendAlert.addEventListener('click', sendAdminAlert);
  }

  // Enter key on alert input
  const alertInput = document.getElementById('alert-message-input');
  if (alertInput) {
    alertInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') sendAdminAlert();
    });
  }

  // Fund request submit
  const btnSubmitFund = document.getElementById('btn-submit-fund-request');
  if (btnSubmitFund) {
    btnSubmitFund.addEventListener('click', submitFundRequest);
  }

  // Load data
  await loadAll();

  console.log("✅ Admin Panel ready");
});
