/* ============================================================
   auth.js — Authentication & Session Management (Firebase Firestore Version)
   ============================================================
   Handles user signin, signup, profile updates, and persistence.
   Uses Firestore as the user data store.
   ============================================================ */

var Auth = (function () {

  const fdb = window.FirestoreDB;
  if (!fdb) {
    console.error('Auth: FirestoreDB is not loaded! Check db/database.js for syntax errors.');
  }
  let _currentUser = null;

  /**
   * Initialize Session from Local Storage
   */
  async function init() {
    const sessionToken = localStorage.getItem('civic_assembly_session');
    if (sessionToken) {
      try {
        // In this implementation, we simulate session by looking up user metadata
        // For better security, consider Firebase Authentication
        _currentUser = await fdb.getUserById(sessionToken);
        if (_currentUser) {
          // Check if user was blocked since last session
          const st = (_currentUser.status || 'active').toLowerCase();
          if (st === 'blocked' || st === 'temp_blocked') {
            console.warn('Session invalidated: user is', st);
            _currentUser = null;
            localStorage.removeItem('civic_assembly_session');
          } else {
            console.log('Session restored for:', _currentUser.email);
          }
        } else {
          localStorage.removeItem('civic_assembly_session');
        }
      } catch (e) {
        console.error('Session restoration failed:', e);
      }
    }
    return _currentUser;
  }

  /**
   * Manual Registration
   */
  async function signup(userData) {
    try {
      // Check if email already exists
      const existing = await fdb.getUserByEmail(userData.email);
      if (existing) throw new Error('Email already registered');

      const userId = Utils.generateToken(); // Simple unique ID
      const newUser = {
        id: userId,
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        password: await Utils.hashPassword(userData.password), // Secure hashing
        role: 'user',
        points: 0,
        createdAt: Date.now()
      };

      await fdb.addUser(newUser);
      
      // Auto-signin after signup
      return await signin(userData.email, userData.password);
    } catch (e) {
      console.error('Signup error:', e);
      throw e;
    }
  }

  /**
   * Manual Sign In
   */
  async function signin(identifier, password) {
    try {
      const user = await fdb.getUserByEmail(identifier);
      if (!user) throw new Error('User not found');

      // Check if user is blocked (undefined status = active for safety)
      const userStatus = (user.status || 'active').toLowerCase();
      if (userStatus === 'blocked') {
        throw new Error('Your account has been blocked. Please contact the administrator.');
      }
      if (userStatus === 'temp_blocked') {
        throw new Error('Your account has been temporarily suspended. Please contact the administrator.');
      }

      // Verify Password
      const hashedInput = await Utils.hashPassword(password);
      if (user.password !== hashedInput) {
        throw new Error('Incorrect password');
      }

      _currentUser = user;
      localStorage.setItem('civic_assembly_session', user.id);
      return user;
    } catch (e) {
      console.error('Signin error:', e);
      throw e;
    }
  }

  /**
   * Google Auth (Mock integration for Firestore)
   */
  async function handleGoogleResponse(response) {
    try {
      // Decode credential
      const payload = JSON.parse(atob(response.credential.split('.')[1]));
      console.log('Google User Account:', payload);

      let user = await fdb.getUserByEmail(payload.email);
      
      if (!user) {
        // Create new account for Google user
        const userId = 'g_' + payload.sub;
        user = {
          id: userId,
          name: payload.name,
          email: payload.email,
          role: 'user',
          points: 10, // Reward for Google login
          profileImage: payload.picture,
          createdAt: Date.now()
        };
        await fdb.addUser(user);
      }

      _currentUser = user;
      localStorage.setItem('civic_assembly_session', user.id);
      App.navigate('home');
      UI.showToast('Successfully signed in with Google!');
    } catch (e) {
      console.error('Google Auth Error:', e);
      UI.showToast('Google Sign In failed', 'error');
    }
  }

  function signout() {
    _currentUser = null;
    localStorage.removeItem('civic_assembly_session');
    App.navigate('signin');
    UI.showToast('Successfully signed out');
  }

  /**
   * Update the cached user data in memory (after profile edit)
   */
  function updateUserData(updates) {
    if (_currentUser && updates) {
      for (var key in updates) {
        if (updates.hasOwnProperty(key)) {
          _currentUser[key] = updates[key];
        }
      }
    }
  }

  /* Getters */
  function isLoggedIn() { return !!_currentUser; }
  function getCurrentUser() { return _currentUser; }

  /* UI Logic Integration */
  function updateNavAuth() {
    const navRight = document.getElementById('nav-auth-area');
    const mobileAuth = document.getElementById('mobile-nav-auth');
    const fab = document.getElementById('fab-report');

    if (isLoggedIn()) {
      const firstInitial = _currentUser.name ? _currentUser.name.charAt(0).toUpperCase() : '?';
      const firstName = _currentUser.name ? _currentUser.name.split(' ')[0] : 'User';
      const pointsDisplay = _currentUser.points || 0;
      navRight.innerHTML = `
        <button class="icon-btn" onclick="App.navigate('notifications')" title="Notifications">
          <span class="material-symbols-outlined">notifications</span>
          <span class="badge-dot"></span>
        </button>
        <div class="points-pill" onclick="App.navigate('rewards')" title="${pointsDisplay} Points">
          <span class="material-symbols-outlined">stars</span>
          <span class="points-pill-val">${pointsDisplay}</span>
        </div>
        <div class="user-pill" onclick="App.navigate('profile')">
          <span class="user-name">${Utils.escapeHtml(firstName)}</span>
          <div class="user-avatar-sm">${firstInitial}</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="Auth.signout()">Sign Out</button>
      `;
      mobileAuth.innerHTML = `
        <div class="user-profile-summary">
          <strong>${Utils.escapeHtml(_currentUser.name)}</strong>
          <p>${Utils.escapeHtml(_currentUser.email)}</p>
        </div>
        <button class="btn btn-primary w-full mt-4" onclick="Auth.signout()">Sign Out</button>
      `;
      if (fab) fab.classList.remove('hidden');
    } else {
      navRight.innerHTML = `<button class="btn-signin" onclick="App.navigate('signin')">Sign In</button>`;
      mobileAuth.innerHTML = `
        <button class="btn btn-primary w-full" onclick="App.navigate('signin')">Sign In</button>
        <button class="btn btn-ghost w-full mt-2" onclick="App.navigate('signup')">Create Account</button>
      `;
      if (fab) fab.classList.add('hidden');
    }
  }

  /**
   * Refresh current user data from Firestore (to get updated points etc.)
   */
  async function refreshCurrentUser() {
    if (!_currentUser || !_currentUser.id) return null;
    try {
      const fresh = await fdb.getUserById(_currentUser.id);
      if (fresh) {
        _currentUser = fresh;
        console.log('🔄 User data refreshed. Points:', fresh.points);
      }
      return _currentUser;
    } catch (e) {
      console.error('Failed to refresh user:', e);
      return _currentUser;
    }
  }

  return {
    init,
    signup,
    signin,
    signout,
    handleGoogleResponse,
    isLoggedIn,
    getCurrentUser,
    updateNavAuth,
    updateUserData,
    refreshCurrentUser
  };

})();

// Expose handleGoogleSignIn globally for Google Identity Services callback
window.handleGoogleSignIn = Auth.handleGoogleResponse;
