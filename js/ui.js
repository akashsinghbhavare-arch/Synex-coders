/* ============================================================
   ui.js — DOM Rendering Module (Premium Edition v2)
   ============================================================
   All HTML generation and DOM manipulation lives here.
   Enhanced with comments, image support, trending, search,
   improved analytics, and profile features.
   ============================================================ */

var UI = (function () {

  /* ==================== AUTH VIEWS ==================== */

  function renderSignIn() {
    const html = `
      <div class="card auth-card">
        <div class="auth-icon-circle">
          <span class="material-symbols-outlined">lock_open</span>
        </div>
        <h2>Welcome Back</h2>
        <p class="auth-subtitle">Sign in to continue to CivicAssembly</p>

        <div id="g_id_onload"
             data-client_id="914118630189-kbv6s0mkhba90s1e7oov1o6osu1p86i5.apps.googleusercontent.com"
             data-context="signin"
             data-ux_mode="popup"
             data-callback="handleGoogleSignIn"
             data-auto_prompt="false">
        </div>

        <div class="g_id_signin"
             data-type="standard"
             data-shape="rectangular"
             data-theme="filled_black"
             data-text="signin_with"
             data-size="large"
             data-logo_alignment="left"
             style="display:flex; justify-content:center; margin-bottom: 1.25rem;">
        </div>

        <div class="form-divider">OR</div>

        <form id="signin-form">
          <div class="form-group">
            <label>Email Address</label>
            <input type="email" id="signin-identifier" class="form-input" placeholder="you@example.com" required />
            <span class="form-error" id="error-signin-identifier"></span>
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="signin-password" class="form-input" placeholder="••••••••" required />
            <span class="form-error" id="error-signin-password"></span>
          </div>
          <button type="submit" id="btn-signin" class="btn btn-primary w-full btn-lg">
            Sign In
          </button>
        </form>
        <div class="auth-footer">
          Don't have an account? <a href="#signup">Sign Up</a>
        </div>

        <div class="portal-links">
          <p class="portal-links-label">Other Portals</p>
          <div class="portal-links-row">
            <a href="admin/admin-login.html" class="portal-link admin-portal">
              <span class="material-symbols-outlined">shield_person</span>
              Admin Login
            </a>
            <a href="govt/govt-login.html" class="portal-link govt-portal">
              <span class="material-symbols-outlined">account_balance</span>
              Government Login
            </a>
          </div>
        </div>
      </div>
    `;
    document.getElementById('view-signin').innerHTML = html;
  }

  function renderSignUp() {
    const html = `
      <div class="card auth-card">
        <div class="auth-icon-circle">
          <span class="material-symbols-outlined">person_add</span>
        </div>
        <h2>Create Account</h2>
        <p class="auth-subtitle">Join CivicAssembly and make a difference</p>
        <form id="signup-form">
          <div class="form-group">
            <label>Full Name</label>
            <input type="text" id="signup-name" class="form-input" placeholder="John Doe" required />
            <span class="form-error" id="error-signup-name"></span>
          </div>
          <div class="form-group">
            <label>Email Address</label>
            <input type="email" id="signup-email" class="form-input" placeholder="you@example.com" required />
            <span class="form-error" id="error-signup-email"></span>
          </div>
          <div class="form-group">
            <label>Phone Number</label>
            <input type="tel" id="signup-phone" class="form-input" placeholder="9876543210" required />
            <span class="form-error" id="error-signup-phone"></span>
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="signup-password" class="form-input" placeholder="Min 8 chars, uppercase, number, symbol" required />
            <span class="form-error" id="error-signup-password"></span>
          </div>
          <button type="submit" id="btn-signup" class="btn btn-primary w-full btn-lg">
            Create Account
          </button>
        </form>
        <div class="auth-footer">
          Already have an account? <a href="#signin">Sign In</a>
        </div>
      </div>
    `;
    document.getElementById('view-signup').innerHTML = html;
  }


  /* ==================== DASHBOARD ==================== */

  async function renderHome() {
    const stats = await Repository.getIssueStats();
    const allIssues = await Repository.getIssues();
    const resolvedPct = stats.total > 0 ? Math.round((stats.byStatus.resolved / stats.total) * 100) : 0;

    // Fetch funding analytics from DB
    var fundingData = { weekly: 0, monthly: 0, yearly: 0 };
    try { fundingData = await Repository.getFundingAnalytics(); } catch(e) { /* */ }

    // Trending: top 3 by votes
    const trendingIssues = allIssues.slice().sort(function (a, b) { return (b.votes || 0) - (a.votes || 0); }).slice(0, 3);
    const recentIssues = allIssues.slice(0, 6);

    var html = '';
    html += '<header class="page-header"><div class="page-header-row"><div>';
    html += '<h1>Community Dashboard</h1>';
    html += '<p>Track civic issues and help build a better community.</p>';
    html += '</div>';
    html += '<button class="btn btn-primary" onclick="App.navigate(\'report\')">';
    html += '<span class="material-symbols-outlined">add_circle</span> Report Issue</button>';
    html += '</div></header>';

    // Dashboard Search & Filter
    html += '<div class="card dashboard-search-bar mb-6"><div class="search-row">';
    html += '<div class="search-input-wrap">';
    html += '<span class="material-symbols-outlined">search</span>';
    html += '<input type="text" id="dashboard-search" class="form-input" placeholder="Search issues by title, category, or location..." />';
    html += '</div>';
    html += '<div class="search-filters">';
    html += '<select class="form-input" id="dashboard-sort"><option value="recent">Most Recent</option><option value="votes">Most Voted</option><option value="oldest">Oldest First</option></select>';
    html += '<select class="form-input" id="dashboard-category"><option value="all">All Categories</option><option value="pothole">Pothole</option><option value="garbage">Garbage</option><option value="water">Water Leak</option><option value="electricity">Electricity</option><option value="other">Other</option></select>';
    html += '<select class="form-input" id="dashboard-status"><option value="all">All Status</option><option value="pending">Pending</option><option value="in-progress">In Progress</option><option value="resolved">Resolved</option></select>';
    html += '</div></div></div>';

    // Stats Grid
    html += '<div class="stats-grid">';
    html += _statCard('assignment', 'total', stats.total, 'Total Issues');
    html += _statCard('schedule', 'pending', stats.byStatus.pending, 'Pending');
    html += _statCard('autorenew', 'progress', stats.byStatus['in-progress'], 'In Progress');
    html += _statCard('check_circle', 'resolved', stats.byStatus.resolved, 'Resolved');
    html += '</div>';

    // Resolution Progress
    html += '<div class="card p-4 mb-6" style="max-width:500px">';
    html += '<div class="flex items-center justify-between mb-2">';
    html += '<span class="small" style="font-weight:600; color:var(--text-secondary)">Resolution Progress</span>';
    html += '<span class="small" style="font-weight:700; color:var(--accent-light)">' + resolvedPct + '%</span>';
    html += '</div>';
    html += '<div class="progress-bar"><div class="progress-fill" style="width:' + resolvedPct + '%"></div></div>';
    html += '</div>';

    // Funding Analytics Summary
    var fmtRupee = function(n) { return '\u20b9' + Number(n).toLocaleString('en-IN'); };
    html += '<h2 class="section-title"><span class="material-symbols-outlined">finance</span> Government Funding Summary</h2>';
    html += '<p class="funding-description">This section represents the total funding and sanctions provided by the Government to resolve public issues and improve civic infrastructure. The data reflects approved fund allocations over different time periods including weekly, monthly, and yearly progress. It helps track how effectively government resources are utilized for public welfare and issue resolution.</p>';
    html += '<div class="funding-summary-grid">';
    html += '<div class="funding-card funding-weekly"><div class="funding-icon"><span class="material-symbols-outlined">date_range</span></div>';
    html += '<div class="funding-info"><div class="funding-label">This Week</div><div class="funding-value">' + fmtRupee(fundingData.weekly) + '</div></div></div>';
    html += '<div class="funding-card funding-monthly"><div class="funding-icon"><span class="material-symbols-outlined">calendar_month</span></div>';
    html += '<div class="funding-info"><div class="funding-label">This Month</div><div class="funding-value">' + fmtRupee(fundingData.monthly) + '</div></div></div>';
    html += '<div class="funding-card funding-yearly"><div class="funding-icon"><span class="material-symbols-outlined">event_note</span></div>';
    html += '<div class="funding-info"><div class="funding-label">This Year</div><div class="funding-value">' + fmtRupee(fundingData.yearly) + '</div></div></div>';
    html += '</div>';

    // Trending Issues Section
    var hasTrending = trendingIssues.length > 0 && (trendingIssues[0].votes || 0) > 0;
    if (hasTrending) {
      html += '<h2 class="section-title"><span class="material-symbols-outlined">local_fire_department</span> Trending Issues</h2>';
      html += '<div class="issues-grid mb-6">';
      trendingIssues.forEach(function (issue, i) {
        if ((issue.votes || 0) > 0) {
          html += renderIssueCard(issue, i, true);
        }
      });
      html += '</div>';
    }

    // Recent Issues
    html += '<h2 class="section-title"><span class="material-symbols-outlined">history</span> Recent Issues</h2>';

    if (recentIssues.length === 0) {
      html += _emptyState('inbox', 'No Issues Yet', 'Be the first to report a civic issue in your neighborhood.', 'report');
    } else {
      html += '<div class="issues-grid" id="dashboard-issues-grid">';
      recentIssues.forEach(function (issue, i) {
        html += renderIssueCard(issue, i);
      });
      html += '</div>';
    }

    // Recent Activity Feed
    if (allIssues.length > 0) {
      html += '<h2 class="section-title" style="margin-top:2rem"><span class="material-symbols-outlined">timeline</span> Recent Activity</h2>';
      html += '<div class="card p-4">';
      allIssues.slice(0, 5).forEach(function (i) {
        // Determine icon based on all possible statuses
        var actIcon = 'schedule';
        var st = (i.status || '').toLowerCase();
        if (st === 'resolved' || i.workStatus === 'Completed') actIcon = 'check_circle';
        else if (st === 'in-progress' || st === 'in progress' || st === 'approved' || st === 'approved by government') actIcon = 'autorenew';
        else if (st === 'forwarded to government') actIcon = 'send';
        else if (st === 'rejected' || st === 'rejected by government') actIcon = 'cancel';

        html += '<div class="activity-item">';
        html += '<div class="activity-icon ' + Utils.statusClass(i.status) + '">';
        html += '<span class="material-symbols-outlined">' + actIcon + '</span>';
        html += '</div>';
        html += '<div style="flex:1; min-width:0">';
        html += '<div style="font-size:0.85rem; font-weight:600; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + Utils.escapeHtml(i.title) + '</div>';
        html += '<div style="font-size:0.7rem; color:var(--text-muted)">' + Utils.capitalize(i.category) + ' · ' + Utils.timeAgoHtml(i.createdAt) + '</div>';
        html += '</div>';
        // Show workStatus badge if exists
        if (i.workStatus) {
          html += '<span class="work-status-badge work-' + i.workStatus.toLowerCase().replace(/\s+/g, '-') + '">' + i.workStatus + '</span>';
        }
        html += '<span class="issue-badge ' + Utils.statusClass(i.status) + '">' + Utils.formatStatus(i.status) + '</span>';
        html += '</div>';
      });
      html += '</div>';
    }

    document.getElementById('view-home').innerHTML = html;
    Events.setupDashboardSearch();
  }


  /* ==================== REPORT FORM ==================== */

  function renderReportForm() {
    const html = `
      <header class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Report an Issue</h1>
            <p>Help improve your community by reporting civic problems.</p>
          </div>
        </div>
      </header>
      <div class="report-form">
        <form id="report-form" class="card" style="padding:2rem">
          <div class="form-group" data-field="title">
            <label><span class="material-symbols-outlined">title</span> Issue Title <span class="req">*</span></label>
            <input type="text" class="form-input" id="field-title" placeholder="e.g. Broken street light near park" />
            <span class="form-error" id="error-title"></span>
          </div>
          <div class="form-grid form-grid-2col">
            <div class="form-group">
              <label><span class="material-symbols-outlined">category</span> Category</label>
              <select class="form-input" id="field-category">
                <option value="pothole">Pothole</option>
                <option value="garbage">Garbage</option>
                <option value="water">Water Leak</option>
                <option value="electricity">Electricity</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label><span class="material-symbols-outlined">location_on</span> Location</label>
              <div class="location-input-row">
                <input type="text" class="form-input" id="field-location" placeholder="Street name or landmark" />
                <button type="button" class="btn btn-accent btn-sm select-map-btn" id="btn-select-location">
                  <span class="material-symbols-outlined">map</span> Select on Map
                </button>
              </div>
              <span class="form-error" id="error-location"></span>
            </div>
          </div>
          <div class="form-group">
            <label><span class="material-symbols-outlined">description</span> Description</label>
            <textarea class="form-input" id="field-description" rows="4" placeholder="Provide as much detail as possible..."></textarea>
            <span class="form-error" id="error-description"></span>
          </div>

          <!-- Attach Photo -->
          <div class="form-group">
            <label><span class="material-symbols-outlined">add_photo_alternate</span> Attach Photo (optional)</label>
            <div class="photo-attach-zone" id="image-upload-zone">
              <!-- Hidden file input for gallery -->
              <input type="file" id="field-image" accept="image/*" class="image-file-input" />

              <!-- Option button (shown when no image selected) -->
              <div class="photo-options" id="upload-placeholder">
                <button type="button" class="photo-option-btn" id="btn-add-photo">
                  <span class="material-symbols-outlined">add_photo_alternate</span>
                  <span class="photo-option-label">Add Photo</span>
                  <span class="photo-option-sub">Choose from gallery</span>
                </button>
              </div>

              <!-- Image Preview (shown after selecting/capturing) -->
              <div class="image-preview-container hidden" id="image-preview-container">
                <img id="image-preview" alt="Preview" />
                <button type="button" class="btn btn-ghost btn-sm remove-image-btn" id="remove-image-btn">
                  <span class="material-symbols-outlined">close</span> Remove
                </button>
              </div>
            </div>
          </div>

          <button type="submit" id="btn-report" class="btn btn-primary btn-lg w-full">
            <span class="material-symbols-outlined">send</span> Submit Report
          </button>
        </form>
      </div>

      <!-- Success Overlay -->
      <div class="success-overlay hidden" id="report-success-overlay">
        <div class="success-content">
          <span class="material-symbols-outlined success-icon">check_circle</span>
          <h2>Issue Reported!</h2>
          <p>Thank you for helping your community.</p>
        </div>
      </div>
    `;
    document.getElementById('view-report').innerHTML = html;
  }


  /* ==================== ISSUES LIST ==================== */

  async function renderIssuesList(filters) {
    const all = await Repository.getIssues();
    var filtered = all.filter(function (i) {
      var s = filters.search ? filters.search.toLowerCase() : '';
      var matchSearch = !s || i.title.toLowerCase().indexOf(s) !== -1
        || (i.location && i.location.toLowerCase().indexOf(s) !== -1)
        || (i.category && i.category.toLowerCase().indexOf(s) !== -1);
      var matchCat = filters.category === 'all' || i.category === filters.category;
      // Normalize status for comparison: map admin/govt statuses to user-facing buckets
      var normalizedIssueStatus = (function(s) {
        if (!s) return 'pending';
        var sl = s.toLowerCase().trim();
        if (sl === 'pending') return 'pending';
        if (sl === 'in-progress' || sl === 'in progress' || sl === 'approved' || sl === 'forwarded to government' || sl === 'approved by government') return 'in-progress';
        if (sl === 'resolved' || sl === 'completed') return 'resolved';
        if (sl === 'rejected' || sl === 'rejected by government') return 'rejected';
        return sl;
      })(i.status);
      var matchStatus = !filters.status || filters.status === 'all' || normalizedIssueStatus === filters.status || i.status === filters.status;
      return matchSearch && matchCat && matchStatus;
    });

    // Sort
    if (filters.sort === 'votes') {
      filtered.sort(function (a, b) { return (b.votes || 0) - (a.votes || 0); });
    } else if (filters.sort === 'oldest') {
      filtered.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    }

    var html = '';
    html += '<header class="page-header"><div class="page-header-row">';
    html += '<h1>All Issues</h1>';
    html += '<button class="btn btn-primary" onclick="App.navigate(\'report\')">';
    html += '<span class="material-symbols-outlined">add_circle</span> Report New</button>';
    html += '</div></header>';

    html += '<div class="card filters-bar mb-6">';
    html += '<input type="text" class="form-input" id="search-input" value="' + Utils.escapeHtml(filters.search) + '" placeholder="Search issues..." style="flex:1; min-width:200px" />';
    html += '<select class="form-input" id="filter-category" style="width:180px">';
    html += '<option value="all"' + (filters.category === 'all' ? ' selected' : '') + '>All Categories</option>';
    html += '<option value="pothole"' + (filters.category === 'pothole' ? ' selected' : '') + '>Pothole</option>';
    html += '<option value="garbage"' + (filters.category === 'garbage' ? ' selected' : '') + '>Garbage</option>';
    html += '<option value="water"' + (filters.category === 'water' ? ' selected' : '') + '>Water Leak</option>';
    html += '<option value="electricity"' + (filters.category === 'electricity' ? ' selected' : '') + '>Electricity</option>';
    html += '<option value="other"' + (filters.category === 'other' ? ' selected' : '') + '>Other</option>';
    html += '</select>';
    html += '<select class="form-input" id="filter-status" style="width:160px">';
    html += '<option value="all"' + (filters.status === 'all' ? ' selected' : '') + '>All Status</option>';
    html += '<option value="pending"' + (filters.status === 'pending' ? ' selected' : '') + '>Pending</option>';
    html += '<option value="in-progress"' + (filters.status === 'in-progress' ? ' selected' : '') + '>In Progress</option>';
    html += '<option value="resolved"' + (filters.status === 'resolved' ? ' selected' : '') + '>Resolved</option>';
    html += '<option value="rejected"' + (filters.status === 'rejected' ? ' selected' : '') + '>Rejected</option>';
    html += '</select>';
    html += '<select class="form-input" id="filter-sort" style="width:160px">';
    html += '<option value="newest"' + ((filters.sort === 'newest' || !filters.sort) ? ' selected' : '') + '>Newest</option>';
    html += '<option value="votes"' + (filters.sort === 'votes' ? ' selected' : '') + '>Most Voted</option>';
    html += '<option value="oldest"' + (filters.sort === 'oldest' ? ' selected' : '') + '>Oldest</option>';
    html += '</select>';
    html += '</div>';

    if (filtered.length === 0) {
      html += _emptyState('search_off', 'No Issues Found', 'Try adjusting your filters or report a new issue.', 'report');
    } else {
      html += '<p class="small text-muted mb-4">' + filtered.length + ' issue' + (filtered.length !== 1 ? 's' : '') + ' found</p>';
      html += '<div class="issues-grid">';
      filtered.forEach(function (issue, i) {
        html += renderIssueCard(issue, i);
      });
      html += '</div>';
    }

    document.getElementById('view-issues').innerHTML = html;
    Events.setupFilterEvents();
  }


  /* ==================== ANALYTICS ==================== */

  async function renderAnalytics() {
    const stats = await Repository.getIssueStats();
    const issues = await Repository.getIssues();
    const total = stats.total || 1;

    const catColors = {
      pothole: '#ef4444', garbage: '#f59e0b', water: '#3b82f6',
      electricity: '#a855f7', other: '#6b7280'
    };
    const statusColors = {
      pending: '#f59e0b', 'in-progress': '#3b82f6', resolved: '#10b981', rejected: '#ef4444'
    };

    // Bar chart
    var maxCatVal = Math.max.apply(null, Object.values(stats.byCategory).concat([1]));
    var barHtml = '';
    for (var cat in stats.byCategory) {
      var count = stats.byCategory[cat];
      var pct = (count / maxCatVal) * 100;
      barHtml += '<div class="bar-col">';
      barHtml += '<div class="bar-fill" data-value="' + count + '" style="height:' + Math.max(pct, 3) + '%; background:' + (catColors[cat] || 'var(--accent)') + '"></div>';
      barHtml += '<span class="bar-label">' + Utils.capitalize(cat) + '</span>';
      barHtml += '</div>';
    }

    // Donut chart
    var donutParts = [];
    var cumulative = 0;
    var statusEntries = Object.entries(stats.byStatus);
    statusEntries.forEach(function (entry) {
      var status = entry[0], cnt = entry[1];
      var p = (cnt / total) * 100;
      var color = statusColors[status] || '#6b7280';
      donutParts.push(color + ' ' + cumulative + '% ' + (cumulative + p) + '%');
      cumulative += p;
    });
    var donutGradient = donutParts.join(', ');

    // Work progress percentages
    var pendingPct = stats.total > 0 ? Math.round((stats.byStatus.pending / stats.total) * 100) : 0;
    var progressPct = stats.total > 0 ? Math.round((stats.byStatus['in-progress'] / stats.total) * 100) : 0;
    var resolvedPct = stats.total > 0 ? Math.round((stats.byStatus.resolved / stats.total) * 100) : 0;

    // Recent activity
    var activityHtml = '';
    issues.slice(0, 5).forEach(function (i) {
      var actIcon = 'schedule';
      var st = (i.status || '').toLowerCase();
      if (st === 'resolved' || i.workStatus === 'Completed') actIcon = 'check_circle';
      else if (st === 'in-progress' || st === 'in progress' || st === 'approved' || st === 'approved by government') actIcon = 'autorenew';
      else if (st === 'forwarded to government') actIcon = 'send';
      else if (st === 'rejected' || st === 'rejected by government') actIcon = 'cancel';

      activityHtml += '<div class="activity-item">';
      activityHtml += '<div class="activity-icon ' + Utils.statusClass(i.status) + '">';
      activityHtml += '<span class="material-symbols-outlined">' + actIcon + '</span>';
      activityHtml += '</div>';
      activityHtml += '<div style="flex:1; min-width:0">';
      activityHtml += '<div style="font-size:0.85rem; font-weight:600; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + Utils.escapeHtml(i.title) + '</div>';
      activityHtml += '<div style="font-size:0.7rem; color:var(--text-muted)">' + Utils.capitalize(i.category) + ' · ' + Utils.timeAgoHtml(i.createdAt) + '</div>';
      activityHtml += '</div>';
      activityHtml += '<span class="issue-badge ' + Utils.statusClass(i.status) + '">' + Utils.formatStatus(i.status) + '</span>';
      activityHtml += '</div>';
    });

    var legendHtml = '';
    statusEntries.forEach(function (entry) {
      legendHtml += '<div class="legend-item"><span class="legend-dot" style="background:' + (statusColors[entry[0]] || '#6b7280') + '"></span> ' + Utils.formatStatus(entry[0]) + ' (' + entry[1] + ')</div>';
    });

    var html = '';
    html += '<header class="page-header"><h1>Analytics Overview</h1><p>Insights into civic issues reported by the community.</p></header>';

    // Stats
    html += '<div class="stats-grid" style="margin-bottom:1.5rem">';
    html += _statCard('assignment', 'total', stats.total, 'Total Issues');
    html += _statCard('schedule', 'pending', stats.byStatus.pending, 'Pending');
    html += _statCard('autorenew', 'progress', stats.byStatus['in-progress'], 'In Progress');
    html += _statCard('check_circle', 'resolved', stats.byStatus.resolved, 'Resolved');
    html += '</div>';

    // Work Progress Section
    html += '<h2 class="section-title"><span class="material-symbols-outlined">engineering</span> Work Progress</h2>';
    html += '<div class="card p-6 mb-6"><div class="work-progress-bars">';

    html += '<div class="work-progress-item">';
    html += '<div class="flex items-center justify-between mb-2">';
    html += '<span style="font-size:0.85rem; font-weight:600; color:var(--warning)"><span class="material-symbols-outlined" style="font-size:1rem; vertical-align:middle">schedule</span> Pending</span>';
    html += '<span style="font-size:0.85rem; font-weight:700; color:var(--warning)">' + stats.byStatus.pending + ' (' + pendingPct + '%)</span>';
    html += '</div>';
    html += '<div class="progress-bar"><div class="progress-fill" style="width:' + pendingPct + '%; background:var(--warning)"></div></div>';
    html += '</div>';

    html += '<div class="work-progress-item">';
    html += '<div class="flex items-center justify-between mb-2">';
    html += '<span style="font-size:0.85rem; font-weight:600; color:var(--info)"><span class="material-symbols-outlined" style="font-size:1rem; vertical-align:middle">autorenew</span> In Progress</span>';
    html += '<span style="font-size:0.85rem; font-weight:700; color:var(--info)">' + stats.byStatus['in-progress'] + ' (' + progressPct + '%)</span>';
    html += '</div>';
    html += '<div class="progress-bar"><div class="progress-fill" style="width:' + progressPct + '%; background:var(--info)"></div></div>';
    html += '</div>';

    html += '<div class="work-progress-item">';
    html += '<div class="flex items-center justify-between mb-2">';
    html += '<span style="font-size:0.85rem; font-weight:600; color:var(--success)"><span class="material-symbols-outlined" style="font-size:1rem; vertical-align:middle">check_circle</span> Resolved</span>';
    html += '<span style="font-size:0.85rem; font-weight:700; color:var(--success)">' + stats.byStatus.resolved + ' (' + resolvedPct + '%)</span>';
    html += '</div>';
    html += '<div class="progress-bar"><div class="progress-fill" style="width:' + resolvedPct + '%; background:var(--success)"></div></div>';
    html += '</div>';

    html += '</div></div>';

    // Charts
    html += '<div class="analytics-grid">';
    html += '<div class="card chart-container">';
    html += '<h3 style="font-family:var(--font-display); font-size:1rem; font-weight:700; margin-bottom:1rem">';
    html += '<span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">bar_chart</span> Issues by Category</h3>';
    html += '<div class="bar-chart">' + barHtml + '</div>';
    html += '</div>';

    html += '<div class="card chart-container">';
    html += '<h3 style="font-family:var(--font-display); font-size:1rem; font-weight:700; margin-bottom:1rem">';
    html += '<span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">donut_large</span> Status Distribution</h3>';
    html += '<div class="donut-chart" style="background: conic-gradient(' + donutGradient + ')">';
    html += '<div class="donut-center"><span class="donut-val">' + stats.total + '</span><span class="donut-lbl">Total</span></div>';
    html += '</div>';
    html += '<div class="chart-legend">' + legendHtml + '</div>';
    html += '</div></div>';

    // Recent Activity
    html += '<h2 class="section-title" style="margin-top:2rem"><span class="material-symbols-outlined">timeline</span> Recent Activity</h2>';
    html += '<div class="card p-4">';
    html += activityHtml || '<p class="text-muted p-4 text-center">No recent activity</p>';
    html += '</div>';

    document.getElementById('view-analytics').innerHTML = html;
  }


  /* ==================== PROFILE ==================== */

  async function renderProfile() {
    const user = Auth.getCurrentUser();
    if (!user) return App.navigate('signin');

    var userIssues = [];
    var redemptions = [];
    try {
      userIssues = await Repository.getIssuesByUser(user.id);
    } catch (e) { /* fallback */ }
    try {
      redemptions = await Repository.getUserRedemptions(user.id);
    } catch (e) { /* fallback */ }

    var points = user.points || 0;
    var tier = _getReputationTier(points);

    var html = '';
    html += '<header class="page-header"><h1>My Profile</h1></header>';
    html += '<div class="profile-container">';

    // Left column — profile card
    html += '<div class="card p-6 text-center">';
    html += '<div class="profile-avatar-lg">' + (user.name ? user.name.charAt(0).toUpperCase() : '?') + '</div>';
    html += '<h2 style="font-family:var(--font-display); font-size:1.25rem; font-weight:800">' + Utils.escapeHtml(user.name) + '</h2>';
    html += '<p class="text-muted small">' + Utils.escapeHtml(user.email) + '</p>';
    html += '<div class="reputation-badge ' + tier.cls + ' mt-4"><span class="material-symbols-outlined">' + tier.icon + '</span> ' + tier.name + '</div>';
    html += '<div class="points-badge mt-2"><span class="material-symbols-outlined">stars</span> ' + points + ' Points</div>';
    html += '<div class="profile-stats-grid">';
    html += '<div class="profile-stat-item"><div class="stat-num">' + userIssues.length + '</div><div class="stat-lbl">Reported</div></div>';
    html += '<div class="profile-stat-item"><div class="stat-num">' + points + '</div><div class="stat-lbl">Points</div></div>';
    html += '<div class="profile-stat-item"><div class="stat-num">' + (user.role || 'user') + '</div><div class="stat-lbl">Role</div></div>';
    html += '</div></div>';

    // Right column
    html += '<div>';

    // Edit Profile
    html += '<div class="card p-6 mb-4">';
    html += '<h3 style="font-family:var(--font-display); font-weight:700; margin-bottom:1rem"><span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">edit</span> Edit Profile</h3>';
    html += '<form id="profile-form">';
    html += '<div class="form-group"><label>Display Name</label>';
    html += '<input type="text" class="form-input" id="profile-name" value="' + Utils.escapeHtml(user.name || '') + '" />';
    html += '<span class="form-error" id="error-profile-name"></span></div>';
    html += '<div class="form-group"><label>Phone</label>';
    html += '<input type="tel" class="form-input" id="profile-phone" value="' + Utils.escapeHtml(user.phone || '') + '" placeholder="9876543210" />';
    html += '<span class="form-error" id="error-profile-phone"></span></div>';
    html += '<div class="form-group"><label>Bio</label>';
    html += '<textarea class="form-input" id="profile-bio" rows="3" placeholder="Tell us about yourself...">' + Utils.escapeHtml(user.bio || '') + '</textarea></div>';
    html += '<button class="btn btn-primary" type="submit" id="btn-save-profile"><span class="material-symbols-outlined">save</span> Save Changes</button>';
    html += '</form></div>';

    // Change Password
    html += '<div class="card p-6 mb-4">';
    html += '<h3 style="font-family:var(--font-display); font-weight:700; margin-bottom:1rem"><span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">lock</span> Change Password</h3>';
    html += '<form id="password-form">';
    html += '<div class="form-group"><label>Current Password</label>';
    html += '<input type="password" class="form-input" id="current-password" placeholder="••••••••" />';
    html += '<span class="form-error" id="error-current-password"></span></div>';
    html += '<div class="form-group"><label>New Password</label>';
    html += '<input type="password" class="form-input" id="new-password" placeholder="Min 8 chars, uppercase, number, symbol" />';
    html += '<span class="form-error" id="error-new-password"></span></div>';
    html += '<div class="form-group"><label>Confirm New Password</label>';
    html += '<input type="password" class="form-input" id="confirm-password" placeholder="Re-type new password" />';
    html += '<span class="form-error" id="error-confirm-password"></span></div>';
    html += '<button class="btn btn-primary" type="submit" id="btn-change-password"><span class="material-symbols-outlined">lock_reset</span> Change Password</button>';
    html += '</form></div>';

    // My Reported Issues — ALL of them
    html += '<div class="card p-6">';
    html += '<h3 style="font-family:var(--font-display); font-weight:700; margin-bottom:1rem"><span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">list_alt</span> My Reported Issues (' + userIssues.length + ')</h3>';
    if (userIssues.length === 0) {
      html += '<p class="text-muted small">You haven\'t reported any issues yet.</p>';
    } else {
      userIssues.forEach(function (i) {
        html += '<div class="activity-item" style="cursor:pointer" onclick="UI.showIssueDetail(\'' + i.id + '\')">'; 
        html += '<div class="activity-icon ' + Utils.statusClass(i.status) + '"><span class="material-symbols-outlined">' + Utils.categoryIcon(i.category) + '</span></div>';
        html += '<div style="flex:1;min-width:0">';
        html += '<div style="font-size:0.85rem; font-weight:600; color:var(--text-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap">' + Utils.escapeHtml(i.title) + '</div>';
        html += '<div style="font-size:0.7rem; color:var(--text-muted)">' + Utils.timeAgoHtml(i.createdAt) + ' · ' + (i.votes || 0) + ' votes</div>';
        html += '</div>';
        html += '<span class="issue-badge ' + Utils.statusClass(i.status) + '">' + Utils.formatStatus(i.status) + '</span>';
        html += '</div>';
      });
    }
    html += '</div>';

    // Contribution Summary
    html += '<div class="card p-6 mt-4">';
    html += '<h3 style="font-family:var(--font-display); font-weight:700; margin-bottom:1rem"><span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">emoji_events</span> Contribution Summary</h3>';
    html += '<div class="contribution-grid">';
    html += '<div class="contrib-item"><span class="material-symbols-outlined">flag</span><div class="contrib-val">' + userIssues.length + '</div><div class="contrib-label">Issues Reported</div></div>';
    html += '<div class="contrib-item"><span class="material-symbols-outlined">stars</span><div class="contrib-val">' + points + '</div><div class="contrib-label">Points Earned</div></div>';
    html += '<div class="contrib-item"><span class="material-symbols-outlined">' + tier.icon + '</span><div class="contrib-val">' + tier.name + '</div><div class="contrib-label">Rank Tier</div></div>';
    html += '<div class="contrib-item"><span class="material-symbols-outlined">redeem</span><div class="contrib-val">' + redemptions.length + '</div><div class="contrib-label">Rewards Claimed</div></div>';
    html += '</div></div>';

    // Redemption History
    if (redemptions.length > 0) {
      html += '<div class="card p-6 mt-4">';
      html += '<h3 style="font-family:var(--font-display); font-weight:700; margin-bottom:1rem"><span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">history</span> Redemption History</h3>';
      redemptions.forEach(function (r) {
        html += '<div class="redemption-item">';
        html += '<div class="redemption-info"><strong>' + Utils.escapeHtml(r.rewardName || 'Reward') + '</strong>';
        html += '<span class="text-muted small">' + Utils.timeAgoHtml(r.redeemedAt) + '</span></div>';
        html += '<span class="redemption-pts">-' + (r.pointsSpent || 0) + ' pts</span>';
        html += '</div>';
      });
      html += '</div>';
    }

    html += '</div></div>'; // close right column and profile-container

    document.getElementById('view-profile').innerHTML = html;
    Events.setupProfileEvents();
  }


  /* ==================== DISCUSSIONS ==================== */

  async function renderDiscussions() {
    const discussions = await Repository.getDiscussions();
    var html = '';
    html += '<header class="page-header"><div class="page-header-row"><div>';
    html += '<h1>Discussion Forum</h1><p>Engage with your community on important topics.</p>';
    html += '</div>';
    html += '<button class="btn btn-primary" onclick="UI.showNewDiscussionModal()">';
    html += '<span class="material-symbols-outlined">add</span> Start Topic</button>';
    html += '</div></header>';

    html += '<div class="discussions-list">';
    if (discussions.length === 0) {
      html += _emptyState('forum', 'No Discussions Yet', 'Start the first conversation in your community.', null);
    } else {
      discussions.forEach(function (d, i) {
        html += '<div class="card d-card p-4" onclick="App.navigate(\'discussion-detail\', \'' + d.id + '\')" style="cursor:pointer; animation-delay:' + (i * 0.06) + 's; animation: fadeIn 0.4s ease both ' + (i * 0.06) + 's">';
        html += '<div class="d-vote-side">';
        html += '<button onclick="event.stopPropagation(); Events.handleVote(\'' + d.id + '\', \'discussion\', 1)"><span class="material-symbols-outlined">expand_less</span></button>';
        html += '<span>' + (d.votes || 0) + '</span>';
        html += '<button onclick="event.stopPropagation(); Events.handleVote(\'' + d.id + '\', \'discussion\', -1)"><span class="material-symbols-outlined">expand_more</span></button>';
        html += '</div>';
        html += '<div class="d-info" style="flex:1; min-width:0">';
        html += '<div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.25rem">';
        html += '<h3 style="margin:0">' + Utils.escapeHtml(d.title) + '</h3>';
        if ((d.votes || 0) >= 3) html += '<span class="trending-badge"><span class="material-symbols-outlined">local_fire_department</span>Trending</span>';
        html += '</div>';
        html += '<p class="text-muted small">';
        html += '<span class="category-badge" style="margin-right:0.35rem">' + Utils.escapeHtml(d.category || 'General') + '</span>';
        html += '<span class="material-symbols-outlined" style="font-size:0.8rem; vertical-align:middle">chat_bubble</span> ' + (d.commentCount || 0);
        html += ' · Posted ' + Utils.timeAgoHtml(d.createdAt);
        html += '</p></div></div>';
      });
    }
    html += '</div>';

    document.getElementById('view-discussions').innerHTML = html;
  }

  async function renderDiscussionDetail(id) {
    const disc = await Repository.getDiscussionById(id);
    if (!disc) {
      document.getElementById('view-discussion-detail').innerHTML = _emptyState('error', 'Discussion Not Found', 'This discussion may have been removed.', 'discussions');
      return;
    }
    const comments = await Repository.getCommentsByDiscussionId(id);

    var html = '';
    html += '<button class="btn btn-ghost mb-4" onclick="App.navigate(\'discussions\')"><span class="material-symbols-outlined">arrow_back</span> Back to Discussions</button>';
    html += '<div class="card p-6 mb-6">';
    html += '<div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.75rem; flex-wrap:wrap">';
    html += '<span class="category-badge">' + Utils.escapeHtml(disc.category || 'General') + '</span>';
    html += '<span class="small text-muted">' + Utils.timeAgoHtml(disc.createdAt) + '</span>';
    if ((disc.votes || 0) >= 3) html += '<span class="trending-badge"><span class="material-symbols-outlined">local_fire_department</span>Trending</span>';
    html += '</div>';
    html += '<h1 style="font-family:var(--font-display); font-size:1.5rem; font-weight:800; margin-bottom:0.75rem">' + Utils.escapeHtml(disc.title) + '</h1>';
    html += '<p style="color:var(--text-secondary); line-height:1.7">' + Utils.escapeHtml(disc.content) + '</p>';
    html += '<div style="display:flex; align-items:center; gap:1rem; margin-top:1.25rem; padding-top:1rem; border-top:1px solid var(--border)">';
    html += '<div class="vote-controls">';
    html += '<button onclick="Events.handleVote(\'' + disc.id + '\', \'discussion\', 1)"><span class="material-symbols-outlined">thumb_up</span></button>';
    html += '<span class="vote-count">' + (disc.votes || 0) + '</span>';
    html += '<button onclick="Events.handleVote(\'' + disc.id + '\', \'discussion\', -1)"><span class="material-symbols-outlined">thumb_down</span></button>';
    html += '</div>';
    html += '<span class="small text-muted"><span class="material-symbols-outlined" style="font-size:0.9rem; vertical-align:middle">chat_bubble</span> ' + comments.length + ' comment' + (comments.length !== 1 ? 's' : '') + '</span>';
    html += '</div></div>';

    // Comments
    html += '<h3 style="font-family:var(--font-display); font-weight:700; margin-bottom:1rem">Comments (' + comments.length + ')</h3>';
    html += '<div class="comments-section">';
    if (comments.length === 0) {
      html += '<p class="text-muted small" style="padding:1rem 0">No comments yet. Be the first to share your thoughts.</p>';
    } else {
      comments.forEach(function (c) {
        html += '<div class="comment-card p-3 mb-2 card" style="border-radius:var(--radius-sm)">';
        html += '<div class="comment-header">';
        html += '<div class="comment-avatar">' + ((c.userName || 'A').charAt(0).toUpperCase()) + '</div>';
        html += '<span style="font-size:0.8rem; font-weight:600; color:var(--text-primary)">' + Utils.escapeHtml(c.userName || 'Anonymous') + '</span>';
        html += '<span class="small text-muted" style="margin-left:auto">' + Utils.timeAgoHtml(c.createdAt) + '</span>';
        html += '</div>';
        html += '<p style="font-size:0.875rem; color:var(--text-primary); line-height:1.6; margin-top:0.4rem">' + Utils.escapeHtml(c.content) + '</p>';
        html += '</div>';
      });
    }
    html += '<div class="card p-4 mt-4" style="border-radius:var(--radius-md)">';
    html += '<textarea class="form-input" id="comment-input" placeholder="Write a comment..." rows="3"></textarea>';
    html += '<button class="btn btn-primary mt-2" id="btn-post-comment" onclick="Events.handleCommentSubmit(\'' + id + '\')">';
    html += '<span class="material-symbols-outlined">send</span> Post Comment</button>';
    html += '</div></div>';

    document.getElementById('view-discussion-detail').innerHTML = html;
  }


  /* ==================== NOTIFICATIONS ==================== */

  async function renderNotificationsView() {
    var user = Auth.getCurrentUser();
    const list = await Repository.getNotifications(user ? user.id : null);
    var html = '<header class="page-header"><h1>Notifications</h1></header>';
    html += '<div class="card notifications-list">';
    if (list.length === 0) {
      html += '<p class="text-muted p-6 text-center">No notifications yet. You\'re all caught up!</p>';
    } else {
      list.forEach(function (n) {
        html += '<div class="notify-item ' + (n.isRead ? '' : 'unread') + '">';
        html += '<span class="material-symbols-outlined" style="color:' + (n.isRead ? 'var(--text-muted)' : 'var(--accent-light)') + '">';
        html += (n.isRead ? 'mark_email_read' : 'notifications_active');
        html += '</span>';
        html += '<div style="flex:1"><p style="font-size:0.875rem; color:var(--text-primary)">' + Utils.escapeHtml(n.message) + '</p>';
        html += '<span class="small text-muted">' + Utils.timeAgoHtml(n.createdAt) + '</span></div>';
        html += '</div>';
      });
    }
    html += '</div>';
    document.getElementById('view-notifications').innerHTML = html;
  }


  /* ==================== ISSUE DETAIL MODAL ==================== */

  async function showIssueDetail(issueId) {
    const issue = await Repository.getIssueById(issueId);
    if (!issue) return;

    var comments = [];
    try { comments = await Repository.getIssueComments(issueId); } catch (e) { /* ok */ }

    const overlay = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');

    var html = '';
    html += '<div class="modal-header">';
    html += '<h2>' + Utils.escapeHtml(issue.title) + '</h2>';
    html += '<button class="modal-close" onclick="UI.closeModal()"><span class="material-symbols-outlined">close</span></button>';
    html += '</div>';
    html += '<div class="modal-body">';

    // Badges
    html += '<div style="display:flex; gap:0.5rem; margin-bottom:1rem; flex-wrap:wrap">';
    html += '<span class="issue-badge ' + Utils.statusClass(issue.status) + '">' + Utils.formatStatus(issue.status) + '</span>';
    html += '<span class="category-badge"><span class="material-symbols-outlined" style="font-size:0.8rem">' + Utils.categoryIcon(issue.category) + '</span> ' + Utils.capitalize(issue.category) + '</span>';
    if ((issue.votes || 0) >= 5) html += '<span class="trending-badge"><span class="material-symbols-outlined">local_fire_department</span>Trending</span>';
    html += '</div>';

    // Image
    if (issue.imageData) {
      html += '<div class="issue-image-display mb-4">';
      html += '<img src="' + issue.imageData + '" alt="Issue photo" style="width:100%; border-radius:var(--radius-md); max-height:300px; object-fit:cover;" />';
      html += '</div>';
    }

    // Description
    html += '<p style="color:var(--text-secondary); line-height:1.7; margin-bottom:1rem">' + Utils.escapeHtml(issue.description || 'No description provided.') + '</p>';

    // Meta
    html += '<div style="display:flex; flex-wrap:wrap; gap:1rem; font-size:0.8rem; color:var(--text-muted); margin-bottom:1rem">';
    html += '<span style="display:flex; align-items:center; gap:0.25rem"><span class="material-symbols-outlined" style="font-size:1rem">location_on</span> ' + Utils.escapeHtml(issue.location || 'Unknown') + '</span>';
    html += '<span style="display:flex; align-items:center; gap:0.25rem"><span class="material-symbols-outlined" style="font-size:1rem">schedule</span> ' + Utils.timeAgoHtml(issue.createdAt) + '</span>';
    html += '</div>';

    // Work Status & Sanction (from Govt panel)
    if (issue.workStatus || issue.sanctionAmount) {
      html += '<div class="card p-3 mb-4" style="background:var(--bg-surface); border:1px solid var(--border)">';
      html += '<div style="font-size:0.8rem; font-weight:700; color:var(--text-secondary); margin-bottom:0.5rem"><span class="material-symbols-outlined" style="font-size:0.9rem; vertical-align:middle">engineering</span> Government Work Progress</div>';
      if (issue.workStatus) {
        html += '<div style="margin-bottom:0.35rem"><span class="work-status-badge work-' + issue.workStatus.toLowerCase().replace(/\s+/g, '-') + '">Work: ' + issue.workStatus + '</span></div>';
      }
      if (issue.sanctionAmount) {
        html += '<div style="font-size:0.85rem; color:var(--accent-light); font-weight:600"><span class="material-symbols-outlined" style="font-size:0.9rem; vertical-align:middle">payments</span> Sanction: ₹' + Number(issue.sanctionAmount).toLocaleString('en-IN') + '</div>';
      }
      html += '</div>';
    }


    // Vote + Support Controls
    html += '<div style="display:flex; align-items:center; gap:1rem; padding:0.75rem 0; border-top:1px solid var(--border); border-bottom:1px solid var(--border); margin-bottom:1rem; flex-wrap:wrap">';
    html += '<div class="vote-controls">';
    html += '<button onclick="Events.handleVote(\'' + issue.id + '\', \'issue\', 1)"><span class="material-symbols-outlined">thumb_up</span></button>';
    html += '<span class="vote-count" id="vote-count-' + issue.id + '">' + (issue.votes || 0) + '</span>';
    html += '<button onclick="Events.handleVote(\'' + issue.id + '\', \'issue\', -1)"><span class="material-symbols-outlined">thumb_down</span></button>';
    html += '</div>';
    html += '<button class="btn-support" id="btn-support-' + issue.id + '" onclick="Events.handleSupport(\'' + issue.id + '\')"><span class="material-symbols-outlined">volunteer_activism</span> Support <span class="support-count">' + (issue.repostCount || 0) + '</span></button>';
    html += '<span class="small text-muted"><span class="material-symbols-outlined" style="font-size:0.9rem; vertical-align:middle">chat_bubble</span> ' + comments.length + ' comment' + (comments.length !== 1 ? 's' : '') + '</span>';
    html += '</div>';

    // Claim Reward (for resolved issues)
    var currentUser = Auth.getCurrentUser();
    var isResolved = (issue.status || '').toLowerCase() === 'resolved' || issue.workStatus === 'Completed';
    var isReporter = currentUser && (issue.userId === currentUser.id || issue.reportedBy === currentUser.id);
    if (isResolved && isReporter && issue.rewardStatus !== 'Claimed') {
      html += '<div class="reward-claim-card">';
      html += '<span class="material-symbols-outlined" style="font-size:1.5rem; color:#fbbf24">emoji_events</span>';
      html += '<div style="flex:1">';
      html += '<div style="font-weight:700; color:var(--text-primary); font-size:0.9rem">Issue Resolved! Claim Your Reward</div>';
      html += '<div style="font-size:0.75rem; color:var(--text-muted)">Earn 10 points for your resolved issue report.</div>';
      html += '</div>';
      html += '<button class="btn btn-primary btn-sm" onclick="Events.handleClaimReward(\'' + issue.id + '\')"><span class="material-symbols-outlined">redeem</span> Claim</button>';
      html += '</div>';
    } else if (isResolved && issue.rewardStatus === 'Claimed') {
      html += '<div class="reward-claim-card" style="opacity:0.6">';
      html += '<span class="material-symbols-outlined" style="font-size:1.5rem; color:#22c55e">check_circle</span>';
      html += '<div style="flex:1; font-weight:600; color:var(--text-muted); font-size:0.85rem">Reward Already Claimed ✓</div>';
      html += '</div>';
    }

    // Comments Section
    html += '<h4 style="font-family:var(--font-display); font-weight:700; margin-bottom:0.75rem">Comments</h4>';
    html += '<div class="comments-section" id="issue-comments-' + issueId + '">';
    if (comments.length === 0) {
      html += '<p class="text-muted small">No comments yet. Be the first!</p>';
    } else {
      comments.forEach(function (c) {
        html += '<div class="comment-card p-3 mb-2" style="border-radius:var(--radius-sm); background:var(--bg-surface)">';
        html += '<div class="comment-header">';
        html += '<div class="comment-avatar">' + ((c.userName || 'A').charAt(0).toUpperCase()) + '</div>';
        html += '<span style="font-size:0.8rem; font-weight:600; color:var(--text-primary)">' + Utils.escapeHtml(c.userName || 'Anonymous') + '</span>';
        html += '<span class="small text-muted" style="margin-left:auto">' + Utils.timeAgoHtml(c.createdAt) + '</span>';
        html += '</div>';
        html += '<p style="font-size:0.85rem; color:var(--text-secondary); line-height:1.6; margin-top:0.35rem">' + Utils.escapeHtml(c.content) + '</p>';
        html += '</div>';
      });
    }
    html += '</div>';

    // Comment Form
    html += '<div style="margin-top:0.75rem">';
    html += '<textarea class="form-input" id="issue-comment-input" placeholder="Write a comment..." rows="2"></textarea>';
    html += '<button class="btn btn-primary btn-sm mt-2" id="btn-issue-comment" onclick="Events.handleIssueCommentSubmit(\'' + issueId + '\')">';
    html += '<span class="material-symbols-outlined">send</span> Post Comment</button>';
    html += '</div>';

    html += '</div>'; // modal-body

    content.innerHTML = html;
    overlay.classList.remove('hidden');
  }


  /* ==================== SUB-COMPONENTS ==================== */

  function renderIssueCard(issue, index, isTrending) {
    index = index || 0;
    isTrending = isTrending || false;
    var desc = issue.description ? (issue.description.length > 100 ? issue.description.substring(0, 100) + '…' : issue.description) : '';
    var hasTrending = isTrending || (issue.votes || 0) >= 5;
    var commentCount = issue.commentCount || 0;

    var html = '<div class="card issue-card' + (hasTrending ? ' trending-card' : '') + '" onclick="UI.showIssueDetail(\'' + issue.id + '\')" style="animation-delay:' + (index * 0.06) + 's">';

    // Image thumbnail
    if (issue.imageData) {
      html += '<div class="issue-card-image"><img src="' + issue.imageData + '" alt="" /></div>';
    }

    html += '<div class="issue-card-header">';
    html += '<span class="issue-badge ' + Utils.statusClass(issue.status) + '">' + Utils.formatStatus(issue.status) + '</span>';
    html += '<div style="display:flex; align-items:center; gap:0.35rem">';
    if (hasTrending) html += '<span class="trending-badge"><span class="material-symbols-outlined">local_fire_department</span>Hot</span>';
    html += '<span class="category-badge"><span class="material-symbols-outlined" style="font-size:0.75rem">' + Utils.categoryIcon(issue.category) + '</span> ' + Utils.capitalize(issue.category) + '</span>';
    html += '</div></div>';

    html += '<div class="issue-content">';
    html += '<h3>' + Utils.escapeHtml(issue.title) + '</h3>';
    if (desc) html += '<p class="issue-desc">' + Utils.escapeHtml(desc) + '</p>';
    html += '<p class="issue-loc"><span class="material-symbols-outlined">location_on</span> ' + Utils.escapeHtml(issue.location || 'Unknown') + '</p>';
    // Show workStatus badge if available
    if (issue.workStatus) {
      html += '<div style="margin-top:0.35rem"><span class="work-status-badge work-' + issue.workStatus.toLowerCase().replace(/\s+/g, '-') + '">Work: ' + issue.workStatus + '</span></div>';
    }
    html += '<div class="issue-footer">';
    html += '<div class="issue-meta">';
    html += '<span><span class="material-symbols-outlined">schedule</span> ' + Utils.timeAgoHtml(issue.createdAt) + '</span>';
    html += '<span onclick="event.stopPropagation()" style="cursor:default"><span class="material-symbols-outlined">chat_bubble</span> ' + commentCount + '</span>';
    // Repost/support count
    html += '<span onclick="event.stopPropagation()" style="cursor:default; display:flex; align-items:center; gap:2px;"><span class="material-symbols-outlined" style="font-size:0.85rem">volunteer_activism</span> ' + (issue.repostCount || 0) + '</span>';
    html += '</div>';
    html += '<div style="display:flex; align-items:center; gap:0.5rem" onclick="event.stopPropagation()">';
    html += '<button class="btn-support-sm" onclick="Events.handleSupport(\'' + issue.id + '\')" title="Support this issue"><span class="material-symbols-outlined">volunteer_activism</span></button>';
    html += '<div class="vote-controls">';
    html += '<button onclick="Events.handleVote(\'' + issue.id + '\', \'issue\', 1)"><span class="material-symbols-outlined">expand_less</span></button>';
    html += '<span class="vote-count">' + (issue.votes || 0) + '</span>';
    html += '<button onclick="Events.handleVote(\'' + issue.id + '\', \'issue\', -1)"><span class="material-symbols-outlined">expand_more</span></button>';
    html += '</div></div></div></div></div>';

    return html;
  }

  function _statCard(icon, type, val, label) {
    return '<div class="stat-card ' + type + '">' +
      '<span class="material-symbols-outlined">' + icon + '</span>' +
      '<div class="stat-val">' + val + '</div>' +
      '<div class="stat-label">' + label + '</div>' +
      '</div>';
  }

  function _emptyState(icon, title, text, actionView) {
    var h = '<div class="empty-state card">';
    h += '<span class="material-symbols-outlined large">' + icon + '</span>';
    h += '<h3>' + title + '</h3>';
    h += '<p>' + text + '</p>';
    if (actionView) h += '<button class="btn btn-primary mt-4" onclick="App.navigate(\'' + actionView + '\')">Get Started</button>';
    h += '</div>';
    return h;
  }

  function _getReputationTier(points) {
    if (points >= 500) return { name: 'Platinum', cls: 'tier-platinum', icon: 'diamond' };
    if (points >= 150) return { name: 'Gold', cls: 'tier-gold', icon: 'workspace_premium' };
    if (points >= 50) return { name: 'Silver', cls: 'tier-silver', icon: 'military_tech' };
    return { name: 'Bronze', cls: 'tier-bronze', icon: 'shield' };
  }


  /* ==================== LEADERBOARD ==================== */

  async function renderLeaderboard() {
    var users = await Repository.getLeaderboard();
    var currentUser = Auth.getCurrentUser();
    var html = '';

    html += '<header class="page-header"><h1><span class="material-symbols-outlined" style="vertical-align:middle">leaderboard</span> Leaderboard</h1>';
    html += '<p>Top contributors in the CivicAssembly community.</p></header>';

    // Podium — Top 3
    if (users.length >= 3) {
      html += '<div class="podium-section">';
      // 2nd place
      html += _podiumCard(users[1], 2, 'silver');
      // 1st place
      html += _podiumCard(users[0], 1, 'gold');
      // 3rd place
      html += _podiumCard(users[2], 3, 'bronze');
      html += '</div>';
    }

    // Ranked List
    html += '<div class="card p-4 mt-6">';
    html += '<h3 style="font-family:var(--font-display); font-weight:700; margin-bottom:1rem"><span class="material-symbols-outlined" style="font-size:1.1rem; vertical-align:middle; color:var(--accent-light)">format_list_numbered</span> All Rankings</h3>';

    if (users.length === 0) {
      html += '<p class="text-muted text-center p-4">No users yet. Be the first contributor!</p>';
    } else {
      users.forEach(function (u, i) {
        var rank = i + 1;
        var isMe = currentUser && currentUser.id === u.id;
        var tier = _getReputationTier(u.points || 0);
        var initial = u.name ? u.name.charAt(0).toUpperCase() : '?';
        var medalIcon = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '#' + rank;

        html += '<div class="lb-row' + (isMe ? ' lb-row-me' : '') + '">';
        html += '<span class="lb-rank">' + medalIcon + '</span>';
        html += '<div class="lb-avatar">' + initial + '</div>';
        html += '<div class="lb-info">';
        html += '<div class="lb-name">' + Utils.escapeHtml(u.name) + (isMe ? ' <span class="lb-you">(You)</span>' : '') + '</div>';
        html += '<div class="lb-tier"><span class="reputation-badge ' + tier.cls + ' sm"><span class="material-symbols-outlined">' + tier.icon + '</span> ' + tier.name + '</span></div>';
        html += '</div>';
        html += '<div class="lb-points"><span class="material-symbols-outlined">stars</span> ' + (u.points || 0) + '</div>';
        html += '</div>';
      });
    }
    html += '</div>';

    document.getElementById('view-leaderboard').innerHTML = html;
  }

  function _podiumCard(user, rank, tier) {
    var initial = user.name ? user.name.charAt(0).toUpperCase() : '?';
    var repTier = _getReputationTier(user.points || 0);
    var medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉';
    var h = '<div class="podium-card podium-' + tier + '">';
    h += '<div class="podium-medal">' + medal + '</div>';
    h += '<div class="podium-avatar">' + initial + '</div>';
    h += '<div class="podium-name">' + Utils.escapeHtml(user.name) + '</div>';
    h += '<div class="podium-points"><span class="material-symbols-outlined">stars</span> ' + (user.points || 0) + ' pts</div>';
    h += '<div class="reputation-badge ' + repTier.cls + ' sm"><span class="material-symbols-outlined">' + repTier.icon + '</span> ' + repTier.name + '</div>';
    h += '</div>';
    return h;
  }


  /* ==================== REWARDS ==================== */

  async function renderRewards() {
    var user = Auth.getCurrentUser();
    if (!user) return App.navigate('signin');

    var rewards = [];
    var redemptions = [];
    try { rewards = await Repository.getRewards(); } catch(e) { /* */ }
    try { redemptions = await Repository.getUserRedemptions(user.id); } catch(e) { /* */ }

    // Filter to only show active rewards to users
    rewards = rewards.filter(function(r) { return r.active !== false; });

    // Fetch reward analytics
    var rewardAnalytics = { weekly: 0, monthly: 0, yearly: 0 };
    try { rewardAnalytics = await Repository.getRewardAnalytics(); } catch(e) { /* */ }

    var points = user.points || 0;
    var tier = _getReputationTier(points);

    var html = '';
    html += '<header class="page-header"><h1><span class="material-symbols-outlined" style="vertical-align:middle">redeem</span> Rewards Marketplace</h1>';
    html += '<p>Redeem your earned points for eco-friendly rewards and benefits.</p></header>';

    // Balance Card
    html += '<div class="card p-6 mb-6 rewards-balance-card">';
    html += '<div class="rewards-balance-inner">';
    html += '<div><div class="rewards-balance-label">Your Balance</div>';
    html += '<div class="rewards-balance-val"><span class="material-symbols-outlined">stars</span> ' + points + ' Points</div></div>';
    html += '<div class="reputation-badge ' + tier.cls + '"><span class="material-symbols-outlined">' + tier.icon + '</span> ' + tier.name + ' Tier</div>';
    html += '</div>';
    html += '<div class="rewards-balance-bar"><div class="rewards-bar-fill" style="width: ' + Math.min(100, (points / 250) * 100) + '%"></div></div>';
    html += '<div class="rewards-balance-hint">Earn more points by reporting issues (+10), posting discussions (+5), commenting (+2), and receiving upvotes (+1).</div>';
    html += '</div>';

    // Reward Analytics Summary Cards + Chart
    html += '<h2 class="section-title"><span class="material-symbols-outlined">insights</span> Reward Analytics</h2>';
    html += '<p class="funding-description">Track how rewards are being distributed across the community. Data is sourced from actual redemption records in the database.</p>';
    html += '<div class="funding-summary-grid" style="margin-bottom:1.5rem;">';
    html += '<div class="funding-card" style="border-left:4px solid #a78bfa;"><div class="funding-icon" style="background:rgba(167,139,250,0.15);"><span class="material-symbols-outlined" style="color:#a78bfa;">redeem</span></div>';
    html += '<div class="funding-info"><div class="funding-label">Weekly Distributed</div><div class="funding-value">' + rewardAnalytics.weekly + '</div></div></div>';
    html += '<div class="funding-card" style="border-left:4px solid #f59e0b;"><div class="funding-icon" style="background:rgba(245,158,11,0.15);"><span class="material-symbols-outlined" style="color:#f59e0b;">stars</span></div>';
    html += '<div class="funding-info"><div class="funding-label">Monthly Distributed</div><div class="funding-value">' + rewardAnalytics.monthly + '</div></div></div>';
    html += '<div class="funding-card" style="border-left:4px solid #22c55e;"><div class="funding-icon" style="background:rgba(34,197,94,0.15);"><span class="material-symbols-outlined" style="color:#22c55e;">emoji_events</span></div>';
    html += '<div class="funding-info"><div class="funding-label">Yearly Distributed</div><div class="funding-value">' + rewardAnalytics.yearly + '</div></div></div>';
    html += '</div>';

    // Reward Trend Chart Canvas
    html += '<div class="card p-4 mb-6" id="reward-chart-wrapper">';
    html += '<h3 style="font-size:0.9rem; font-weight:700; color:var(--text-secondary); margin-bottom:12px;"><span class="material-symbols-outlined" style="font-size:16px; vertical-align:middle; margin-right:4px;">bar_chart</span>Monthly Redemption Trend</h3>';
    html += '<div style="position:relative; height:260px;">';
    html += '<canvas id="user-reward-trend-chart"></canvas>';
    html += '</div></div>';

    // Rewards Grid
    html += '<h2 class="section-title"><span class="material-symbols-outlined">shopping_bag</span> Available Rewards</h2>';
    html += '<div class="rewards-grid">';
    if (rewards.length === 0) {
      html += '<div class="empty-state card" style="grid-column:1/-1"><span class="material-symbols-outlined large">inventory_2</span><h3>No rewards available yet</h3><p>Check back soon!</p></div>';
    } else {
      rewards.forEach(function (r) {
        var canAfford = points >= r.requiredPoints;
        html += '<div class="reward-card' + (canAfford ? '' : ' reward-locked') + '">';
        html += '<div class="reward-icon-wrap"><span class="material-symbols-outlined">' + (r.icon || 'redeem') + '</span></div>';
        html += '<h4 class="reward-name">' + Utils.escapeHtml(r.name) + '</h4>';
        html += '<p class="reward-desc">' + Utils.escapeHtml(r.description || '') + '</p>';
        html += '<div class="reward-cost"><span class="material-symbols-outlined">stars</span> ' + r.requiredPoints + ' pts</div>';
        if (canAfford) {
          html += '<button class="btn btn-primary btn-sm reward-redeem-btn" onclick="UI.handleRedeem(\'' + r.id + '\')">Redeem Now</button>';
        } else {
          html += '<div class="reward-need">Need ' + (r.requiredPoints - points) + ' more pts</div>';
        }
        html += '</div>';
      });
    }
    html += '</div>';

    // Redemption History
    if (redemptions.length > 0) {
      html += '<h2 class="section-title mt-6"><span class="material-symbols-outlined">history</span> Your Redemptions</h2>';
      html += '<div class="card p-4">';
      redemptions.forEach(function (r) {
        html += '<div class="redemption-item">';
        html += '<div class="redemption-info"><strong>' + Utils.escapeHtml(r.rewardName || 'Reward') + '</strong>';
        html += '<span class="text-muted small">' + Utils.timeAgoHtml(r.redeemedAt) + '</span></div>';
        html += '<span class="redemption-pts">-' + (r.pointsSpent || 0) + ' pts</span>';
        html += '</div>';
      });
      html += '</div>';
    }

    document.getElementById('view-rewards').innerHTML = html;

    // Render reward trend chart AFTER DOM is updated
    _renderUserRewardChart(rewardAnalytics);
  }

  // Chart instance (prevent memory leaks on re-render)
  var _userRewardChart = null;

  function _renderUserRewardChart(analyticsData) {
    if (typeof Chart === 'undefined') return; // Chart.js not loaded
    var ctx = document.getElementById('user-reward-trend-chart');
    if (!ctx) return;

    if (_userRewardChart) { _userRewardChart.destroy(); _userRewardChart = null; }

    var bd = analyticsData.monthlyBreakdown;
    if (!bd || !bd.labels || bd.labels.length === 0) {
      // Show "no data" fallback
      var wrapper = document.getElementById('reward-chart-wrapper');
      if (wrapper) wrapper.innerHTML = '<div class="empty-state" style="padding:2rem;text-align:center;"><span class="material-symbols-outlined" style="font-size:2.5rem;color:var(--text-muted);">bar_chart_off</span><h4 style="color:var(--text-muted);margin-top:8px;">No reward data available yet</h4><p style="font-size:0.8rem;color:var(--text-muted);">Charts will appear once rewards are redeemed.</p></div>';
      return;
    }

    _userRewardChart = new Chart(ctx.getContext('2d'), {
      type: 'bar',
      data: {
        labels: bd.labels,
        datasets: [{
          label: 'Rewards Distributed',
          data: bd.data,
          backgroundColor: 'rgba(167, 139, 250, 0.5)',
          borderColor: '#a78bfa',
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(148,163,184,0.08)' },
            ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, stepSize: 1 }
          }
        },
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } }
        }
      }
    });
  }

  async function handleRedeem(rewardId) {
    var user = Auth.getCurrentUser();
    if (!user) return;

    var rewards = await Repository.getRewards();
    var reward = rewards.find(function(r) { return r.id === rewardId; });
    if (!reward) { showToast('Reward not found', 'error'); return; }

    // Confirm
    var confirmed = confirm('Redeem "' + reward.name + '" for ' + reward.requiredPoints + ' points?');
    if (!confirmed) return;

    try {
      await Repository.redeemReward(user.id, reward);
      showToast('🎉 Successfully redeemed ' + reward.name + '!', 'success');
      Auth.updateNavAuth(); // Refresh points in nav immediately
      renderRewards(); // Re-render to show updated balance
    } catch (err) {
      showToast(err.message, 'error');
    }
  }


  /* ==================== TOAST ==================== */

  function showToast(msg, type) {
    type = type || 'info';
    const container = document.getElementById('toast-container');
    const icons = { success: 'check_circle', error: 'error', info: 'info', warning: 'warning' };
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.innerHTML = '<span class="material-symbols-outlined" style="font-size:1.2rem">' + (icons[type] || 'info') + '</span><span>' + Utils.escapeHtml(msg) + '</span>';
    container.appendChild(toast);
    setTimeout(function () { toast.classList.add('show'); }, 10);
    setTimeout(function () {
      toast.classList.remove('show');
      setTimeout(function () { toast.remove(); }, 300);
    }, 3500);
  }


  /* ==================== NAV HELPERS ==================== */

  function setActiveNav(view) {
    document.querySelectorAll('[data-view]').forEach(function (el) {
      el.classList.toggle('active', el.dataset.view === view);
    });
  }


  /* ==================== DISCUSSION MODAL ==================== */

  function showNewDiscussionModal() {
    const overlay = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');

    var html = '<div class="modal-header">';
    html += '<h2>Start a New Discussion</h2>';
    html += '<button class="modal-close" onclick="UI.closeModal()"><span class="material-symbols-outlined">close</span></button>';
    html += '</div>';
    html += '<div class="modal-body">';
    html += '<form id="new-discussion-form">';
    html += '<div class="form-group"><label>Title</label>';
    html += '<input type="text" id="disc-title" class="form-input" placeholder="What\'s on your mind?" />';
    html += '<span class="form-error" id="error-disc-title"></span></div>';
    html += '<div class="form-group"><label>Category</label>';
    html += '<select id="disc-category" class="form-input">';
    html += '<option value="Community">Community</option><option value="Infrastructure">Infrastructure</option>';
    html += '<option value="Safety">Safety</option><option value="Environment">Environment</option></select></div>';
    html += '<div class="form-group"><label>Content</label>';
    html += '<textarea id="disc-content" class="form-input" rows="5" placeholder="Share your thoughts..."></textarea>';
    html += '<span class="form-error" id="error-disc-content"></span></div>';
    html += '<button type="submit" id="btn-post-discussion" class="btn btn-primary w-full">';
    html += '<span class="material-symbols-outlined">send</span> Post Topic</button>';
    html += '</form></div>';

    content.innerHTML = html;
    overlay.classList.remove('hidden');
    Events.setupDiscussionEvents();
  }

  function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  }


  /* ==================== PUBLIC API ==================== */

  return {
    renderSignIn,
    renderSignUp,
    renderHome,
    renderReportForm,
    renderIssuesList,
    renderAnalytics,
    renderProfile,
    renderDiscussions,
    renderDiscussionDetail,
    renderNotificationsView,
    renderLeaderboard,
    renderRewards,
    handleRedeem,
    showNewDiscussionModal,
    showIssueDetail,
    closeModal,
    renderIssueCard,
    showToast,
    setActiveNav
  };

})();
