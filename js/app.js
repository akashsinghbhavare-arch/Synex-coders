/* ============================================================
   app.js — Application Entry Point & Router (Firebase Version)
   ============================================================
   Handles initialization, async Firebase loading, routing,
   and mobile nav listeners.
   ============================================================ */

var App = (function () {

  let _currentView = 'home';

  /* Define Views */
  const _protectedViews = ['home', 'report', 'issues', 'analytics', 'profile', 'discussions', 'notifications', 'discussion-detail', 'leaderboard', 'rewards'];
  const _authViews = ['signin', 'signup', 'forgot-password'];

  /**
   * Initialize App asynchronously
   */
  async function init() {
    try {
      console.time('AppInit');
      
      // Wait for Firebase to be ready (if needed)
      // Since we use compat scripts, it's usually ready, but we wait for Auth
      await Auth.init();

      // Seed demo data if database is empty (one-time setup)
      await Repository.seedDemoData();

      // Seed default rewards (one-time setup)
      await Repository.seedRewards();

      // Initialize Events
      Events.init();

      // Setup global click listeners for routing
      _setupRouteListeners();

      // Find initial route logic
      let hash = window.location.hash.replace('#', '') || 'home';
      
      // Handle ID parameters (e.g., #discussion-detail/123)
      const parts = hash.split('/');
      const view = parts[0];
      const param = parts[1];

      // Navigation
      await navigate(view, param);

      // Listen for hash changes
      window.addEventListener('hashchange', async () => {
        const h = window.location.hash.replace('#', '') || 'home';
        const p = h.split('/');
        if (h !== _currentView) {
          await navigate(p[0], p[1]);
        }
      });

      console.timeEnd('AppInit');
      console.log('CivicAssembly — Firebase Edition ready.');

    } catch (e) {
      console.error('Critical app init failure:', e);
      let errorMsg = e.message || 'Unknown error occurred.';
      if (errorMsg.includes('Missing or insufficient permissions')) {
        errorMsg = 'Firestore Permission Denied. Please update your Firebase Security Rules to allow read/write access.';
      }
      UI.showToast(errorMsg, 'error');
    }
  }

  /**
   * Router Logic
   */
  async function navigate(viewName, parameter = null) {
    // Auth guards
    if (_protectedViews.includes(viewName) && !Auth.isLoggedIn()) {
      viewName = 'signin';
    } else if (_authViews.includes(viewName) && Auth.isLoggedIn()) {
      viewName = 'home';
    }

    // Body class for styling
    if (_authViews.includes(viewName)) {
      document.body.classList.add('auth-page');
    } else {
      document.body.classList.remove('auth-page');
    }

    // Clean up camera if it was active on previous view
    if (typeof Events !== 'undefined' && Events.stopCamera) {
      Events.stopCamera();
    }

    // Hide all views
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

    // Update state
    _currentView = viewName;
    
    // Set URL
    const hash = parameter ? `${viewName}/${parameter}` : viewName;
    if (window.location.hash !== '#' + hash) {
      history.pushState(null, '', '#' + hash);
    }

    // Highlighting
    UI.setActiveNav(viewName);
    Auth.updateNavAuth();

    // Render logic
    const target = document.getElementById('view-' + viewName);
    if (!target) {
      console.warn('Unknown view requested:', viewName);
      return navigate('home');
    }

    target.classList.add('active');

    // Load content for the view
    switch (viewName) {
      case 'home':
        await UI.renderHome();
        break;
      case 'issues':
        await UI.renderIssuesList(Events.getFilters());
        break;
      case 'report':
        UI.renderReportForm();
        Events.setupFormEvents();
        break;
      case 'analytics':
        await UI.renderAnalytics();
        break;
      case 'discussions':
        await UI.renderDiscussions();
        break;
      case 'discussion-detail':
        await UI.renderDiscussionDetail(parameter);
        break;
      case 'profile':
        await UI.renderProfile();
        break;
      case 'notifications':
        await UI.renderNotificationsView();
        break;
      case 'leaderboard':
        await UI.renderLeaderboard();
        break;
      case 'rewards':
        await UI.renderRewards();
        break;
      case 'signin':
        UI.renderSignIn();
        Events.setupSignInEvents();
        break;
      case 'signup':
        UI.renderSignUp();
        Events.setupSignUpEvents();
        break;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function _setupRouteListeners() {
    const hamburger = document.getElementById('hamburger-btn');
    if (hamburger) hamburger.onclick = _openMobileNav;

    const closeBtn = document.getElementById('mobile-nav-close');
    if (closeBtn) closeBtn.onclick = _closeMobileNav;

    const overlay = document.getElementById('mobile-nav-overlay');
    if (overlay) {
      overlay.onclick = function(e) {
        if (e.target === this) _closeMobileNav();
      };
    }
  }

  function _openMobileNav() {
    document.getElementById('mobile-nav-overlay').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function _closeMobileNav() {
    document.getElementById('mobile-nav-overlay').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function getCurrentView() { return _currentView; }

  return { init, navigate, getCurrentView, closeMobileNav: _closeMobileNav };

})();

// Start App
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
