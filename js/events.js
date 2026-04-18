/* ============================================================
   events.js — Interaction & Event Management (Premium Edition v2)
   ============================================================
   Handles form submissions, filtering, voting, image upload,
   comments, real-time validation, dashboard search, profile,
   and micro-interactions.
   ============================================================ */

var Events = (function () {

  var _filters = { search: '', category: 'all', status: 'all', sort: 'newest', page: 1 };
  var _unsubIssues = null;
  var _unsubDiscussions = null;
  var _imageData = null;
  var _cameraStream = null;    // Active camera stream
  var _useFrontCamera = false; // Camera facing mode

  function init() {
    _setupGlobalListeners();
    _setupRippleEffect();
    _startRealtimeListeners();
    _startTimeRefresh();
    _setupLocationPickerListener();
  }

  /* ── Location Picker Auto-fill Listener ───────────────── */

  function _setupLocationPickerListener() {
    // Fires when localStorage changes from ANOTHER tab (map picker)
    window.addEventListener('storage', function (e) {
      if (e.key === 'civicassembly_selected_location' && e.newValue) {
        _applySelectedLocation(e.newValue);
      }
    });

    // Fallback: check when this tab regains focus
    window.addEventListener('focus', function () {
      var loc = localStorage.getItem('civicassembly_selected_location');
      if (loc) {
        _applySelectedLocation(loc);
      }
    });
  }

  function _applySelectedLocation(address) {
    var field = document.getElementById('field-location');
    if (field) {
      field.value = address;
      field.classList.remove('invalid');
      field.classList.add('valid');
      // Flash highlight effect
      field.style.borderColor = 'var(--success)';
      field.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.15)';
      setTimeout(function () {
        field.style.borderColor = '';
        field.style.boxShadow = '';
      }, 2500);
      UI.showToast('Location selected from map!', 'success');
    }
    localStorage.removeItem('civicassembly_selected_location');
  }

  function _setupGlobalListeners() {
    // Navigation highlighting
    document.querySelectorAll('.nav-links a[data-view], .sidebar-nav a[data-view]').forEach(function (link) {
      link.onclick = function (e) {
        e.preventDefault();
        var view = link.getAttribute('data-view');
        App.navigate(view);
        App.closeMobileNav();
      };
    });

    // Mobile nav links
    document.querySelectorAll('.mobile-nav-links a[data-view]').forEach(function (link) {
      link.onclick = function (e) {
        e.preventDefault();
        var view = link.getAttribute('data-view');
        App.navigate(view);
        App.closeMobileNav();
      };
    });

    // Auto-stop camera when tab becomes hidden
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        _stopCameraStream();
      }
    });
  }

  /* ── Ripple Effect on Buttons ─────────────────────────────── */

  function _setupRippleEffect() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn');
      if (!btn) return;
      var ripple = document.createElement('span');
      ripple.className = 'btn-ripple';
      var rect = btn.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      btn.appendChild(ripple);
      setTimeout(function () { ripple.remove(); }, 600);
    });
  }

  /* ── Real-time Listeners (Firebase onSnapshot) ───────────── */

  function _startRealtimeListeners() {
    try {
      if (typeof Repository !== 'undefined' && Repository.subscribeIssues) {
        _unsubIssues = Repository.subscribeIssues(function (issues) {
          // Silently receive updates — views re-render on navigation
          console.log('[Realtime] Issues updated:', issues.length);
        });
      }
    } catch (e) {
      console.warn('Real-time issues listener failed:', e.message);
      _startAutoRefreshFallback();
    }

    try {
      if (typeof Repository !== 'undefined' && Repository.subscribeDiscussions) {
        _unsubDiscussions = Repository.subscribeDiscussions(function (discussions) {
          console.log('[Realtime] Discussions updated:', discussions.length);
        });
      }
    } catch (e) {
      console.warn('Real-time discussions listener failed:', e.message);
    }
  }

  function _startAutoRefreshFallback() {
    setInterval(function () {
      var view = App.getCurrentView();
      if (view === 'home') UI.renderHome();
      else if (view === 'issues') UI.renderIssuesList(_filters);
    }, 60000);
  }

  /* ── Live Time Refresh (every 30s) ─────────────────────────── */

  var _timeRefreshInterval = null;

  function _startTimeRefresh() {
    // Update all live-time elements every 30 seconds
    _timeRefreshInterval = setInterval(function () {
      var elements = document.querySelectorAll('.live-time[data-timestamp]');
      for (var i = 0; i < elements.length; i++) {
        var el = elements[i];
        var ts = parseInt(el.getAttribute('data-timestamp'), 10);
        if (ts && !isNaN(ts)) {
          el.textContent = Utils.timeAgo(ts);
        }
      }
    }, 30000);
  }

  function stopRealtimeListeners() {
    if (_unsubIssues) { _unsubIssues(); _unsubIssues = null; }
    if (_unsubDiscussions) { _unsubDiscussions(); _unsubDiscussions = null; }
    if (_timeRefreshInterval) { clearInterval(_timeRefreshInterval); _timeRefreshInterval = null; }
  }


  /* ==================== AUTH EVENTS ==================== */

  function setupSignInEvents() {
    var form = document.getElementById('signin-form');
    if (!form) return;

    var idInput = document.getElementById('signin-identifier');
    var pwInput = document.getElementById('signin-password');

    if (idInput) idInput.addEventListener('blur', function () {
      _validateField(idInput, 'error-signin-identifier',
        Validation.isValidEmail(idInput.value) ? '' : 'Please enter a valid email'
      );
    });

    if (pwInput) pwInput.addEventListener('blur', function () {
      _validateField(pwInput, 'error-signin-password',
        pwInput.value.length > 0 ? '' : 'Password is required'
      );
    });

    form.onsubmit = async function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-signin');
      try {
        _setLoading(btn, true, 'Signing In...');
        var id = idInput.value;
        var pw = pwInput.value;

        var result = Validation.validateSigninForm({ identifier: id, password: pw });
        if (!result.valid) {
          if (result.errors.identifier) _validateField(idInput, 'error-signin-identifier', result.errors.identifier);
          if (result.errors.password) _validateField(pwInput, 'error-signin-password', result.errors.password);
          _setLoading(btn, false, 'Sign In');
          return;
        }

        await Auth.signin(id, pw);
        UI.showToast('Welcome back!', 'success');
        App.navigate('home');
      } catch (err) {
        UI.showToast(err.message, 'error');
      } finally {
        _setLoading(btn, false, 'Sign In');
      }
    };
  }

  function setupSignUpEvents() {
    var form = document.getElementById('signup-form');
    if (!form) return;

    var nameInput = document.getElementById('signup-name');
    var emailInput = document.getElementById('signup-email');
    var phoneInput = document.getElementById('signup-phone');
    var pwInput = document.getElementById('signup-password');

    if (nameInput) nameInput.addEventListener('blur', function () {
      _validateField(nameInput, 'error-signup-name',
        Validation.isValidName(nameInput.value) ? '' : 'Name must be at least 2 characters'
      );
    });

    if (emailInput) emailInput.addEventListener('blur', function () {
      _validateField(emailInput, 'error-signup-email',
        Validation.isValidEmail(emailInput.value) ? '' : 'Please enter a valid email'
      );
    });

    if (phoneInput) phoneInput.addEventListener('blur', function () {
      _validateField(phoneInput, 'error-signup-phone',
        Validation.isValidPhone(phoneInput.value) ? '' : 'Phone must be exactly 10 digits'
      );
    });

    if (pwInput) pwInput.addEventListener('input', function () {
      var errors = Validation.getPasswordErrors(pwInput.value);
      _validateField(pwInput, 'error-signup-password',
        errors.length > 0 ? 'Requires: ' + errors.join(', ') : ''
      );
    });

    form.onsubmit = async function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-signup');
      try {
        _setLoading(btn, true, 'Creating Account...');
        var data = {
          name: nameInput.value,
          email: emailInput.value,
          phone: phoneInput.value,
          password: pwInput.value
        };

        var hasError = false;
        if (!Validation.isValidName(data.name)) { _validateField(nameInput, 'error-signup-name', 'Name must be at least 2 characters'); hasError = true; }
        if (!Validation.isValidEmail(data.email)) { _validateField(emailInput, 'error-signup-email', 'Please enter a valid email'); hasError = true; }
        if (!Validation.isValidPhone(data.phone)) { _validateField(phoneInput, 'error-signup-phone', 'Phone must be exactly 10 digits'); hasError = true; }
        var pwErrors = Validation.getPasswordErrors(data.password);
        if (pwErrors.length > 0) { _validateField(pwInput, 'error-signup-password', 'Requires: ' + pwErrors.join(', ')); hasError = true; }

        if (hasError) { _setLoading(btn, false, 'Create Account'); return; }

        await Auth.signup(data);
        UI.showToast('Account created successfully!', 'success');
        App.navigate('home');
      } catch (err) {
        UI.showToast(err.message, 'error');
      } finally {
        _setLoading(btn, false, 'Create Account');
      }
    };
  }


  /* ==================== ISSUE FORM EVENTS ==================== */

  function setupFormEvents() {
    var form = document.getElementById('report-form');
    if (!form) return;

    _imageData = null;

    // "Select on Map" button
    var selectLocBtn = document.getElementById('btn-select-location');
    if (selectLocBtn) {
      selectLocBtn.addEventListener('click', function () {
        window.open('mpa/map.html?picker=true', '_blank');
      });
    }

    // Check if location was already selected (user returned quickly)
    var pendingLoc = localStorage.getItem('civicassembly_selected_location');
    if (pendingLoc) {
      _applySelectedLocation(pendingLoc);
    }

    // Image upload handling
    var fileInput = document.getElementById('field-image');
    var cameraInput = document.getElementById('field-camera');
    var uploadZone = document.getElementById('image-upload-zone');
    var previewContainer = document.getElementById('image-preview-container');
    var placeholder = document.getElementById('upload-placeholder');
    var removeBtn = document.getElementById('remove-image-btn');
    var btnOpenCamera = document.getElementById('btn-open-camera');
    var btnAddPhoto = document.getElementById('btn-add-photo');

    // Camera viewfinder elements
    var viewfinder = document.getElementById('camera-viewfinder');
    var cameraVideo = document.getElementById('camera-video');
    var cameraCanvas = document.getElementById('camera-canvas');
    var cameraLoading = document.getElementById('camera-loading');
    var cameraControls = document.getElementById('camera-controls');
    var btnCameraCapture = document.getElementById('btn-camera-capture');
    var btnCameraClose = document.getElementById('btn-camera-close');
    var btnCameraSwitch = document.getElementById('btn-camera-switch');

    // ── Open Camera Button ──────────────────────
    if (btnOpenCamera) {
      btnOpenCamera.addEventListener('click', async function () {
        // Check if getUserMedia is supported
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          console.warn('⚠️ getUserMedia not supported — falling back to file input');
          UI.showToast('Camera not supported on this browser. Using file picker instead.', 'info');
          if (cameraInput) cameraInput.click();
          return;
        }

        // Check HTTPS or localhost
        var isSecure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
        if (!isSecure) {
          console.warn('⚠️ Camera requires HTTPS');
          UI.showToast('Camera requires a secure connection (HTTPS). Using file picker.', 'warning');
          if (cameraInput) cameraInput.click();
          return;
        }

        // Show viewfinder and loading
        if (placeholder) placeholder.classList.add('hidden');
        if (viewfinder) viewfinder.classList.remove('hidden');
        if (cameraLoading) cameraLoading.classList.remove('hidden');
        if (cameraControls) cameraControls.classList.add('hidden');
        if (cameraVideo) cameraVideo.classList.add('hidden');

        try {
          // Request camera permission
          var facingMode = _useFrontCamera ? 'user' : 'environment';
          var constraints = {
            video: { facingMode: facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
          };
          console.log('📷 Requesting camera access…', facingMode);
          _cameraStream = await navigator.mediaDevices.getUserMedia(constraints);

          // Stream acquired — show video
          if (cameraVideo) {
            cameraVideo.srcObject = _cameraStream;
            cameraVideo.classList.remove('hidden');
          }
          if (cameraLoading) cameraLoading.classList.add('hidden');
          if (cameraControls) cameraControls.classList.remove('hidden');
          console.log('✅ Camera stream active');

          // Check if device has multiple cameras (show switch button)
          try {
            var devices = await navigator.mediaDevices.enumerateDevices();
            var videoDevices = devices.filter(function(d) { return d.kind === 'videoinput'; });
            if (videoDevices.length > 1 && btnCameraSwitch) {
              btnCameraSwitch.classList.remove('hidden');
            }
          } catch (enumErr) {
            // Ignore enumeration errors, switch button stays hidden
          }

        } catch (err) {
          console.error('❌ Camera error:', err);
          _stopCameraStream();
          if (viewfinder) viewfinder.classList.add('hidden');
          if (placeholder) placeholder.classList.remove('hidden');

          // User-friendly error messages
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            UI.showToast('Camera access denied. Please allow camera permission or choose a file.', 'error');
          } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            UI.showToast('No camera found on this device. Please upload a file instead.', 'warning');
          } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
            UI.showToast('Camera is in use by another app. Close it and try again.', 'warning');
          } else {
            UI.showToast('Could not access camera: ' + (err.message || 'Unknown error'), 'error');
          }

          // Fallback to file input
          if (cameraInput) cameraInput.click();
        }
      });
    }

    // ── Capture Photo ───────────────────────────
    if (btnCameraCapture) {
      btnCameraCapture.addEventListener('click', function () {
        if (!cameraVideo || !cameraCanvas) return;
        var vw = cameraVideo.videoWidth || 640;
        var vh = cameraVideo.videoHeight || 480;
        cameraCanvas.width = vw;
        cameraCanvas.height = vh;
        var ctx = cameraCanvas.getContext('2d');
        ctx.drawImage(cameraVideo, 0, 0, vw, vh);

        // Compress to base64
        var dataUrl = cameraCanvas.toDataURL('image/jpeg', 0.7);
        _imageData = dataUrl;
        console.log('📸 Photo captured (' + vw + 'x' + vh + ')');

        // Stop camera stream
        _stopCameraStream();
        if (viewfinder) viewfinder.classList.add('hidden');

        // Show preview
        var previewImg = document.getElementById('image-preview');
        if (previewImg) previewImg.src = dataUrl;
        if (previewContainer) previewContainer.classList.remove('hidden');
        if (placeholder) placeholder.classList.add('hidden');

        UI.showToast('Photo captured! 📸', 'success');
      });
    }

    // ── Close Camera ────────────────────────────
    if (btnCameraClose) {
      btnCameraClose.addEventListener('click', function () {
        _stopCameraStream();
        if (viewfinder) viewfinder.classList.add('hidden');
        if (placeholder) placeholder.classList.remove('hidden');
        console.log('📷 Camera closed');
      });
    }

    // ── Switch Camera (front/back) ──────────────
    if (btnCameraSwitch) {
      btnCameraSwitch.addEventListener('click', async function () {
        _useFrontCamera = !_useFrontCamera;
        _stopCameraStream();
        // Re-trigger camera with new facing mode
        if (btnOpenCamera) btnOpenCamera.click();
      });
    }

    // Gallery button → trigger file input
    if (btnAddPhoto) {
      btnAddPhoto.addEventListener('click', function () {
        if (fileInput) fileInput.click();
      });
    }

    // Camera fallback input change (mobile file picker)
    if (cameraInput) {
      cameraInput.addEventListener('change', async function (e) {
        var file = e.target.files[0];
        if (file) await _handleImageFile(file);
      });
    }

    // Gallery input change
    if (fileInput) {
      fileInput.addEventListener('change', async function (e) {
        var file = e.target.files[0];
        if (file) await _handleImageFile(file);
      });
    }

    // Drag & Drop (desktop convenience)
    if (uploadZone) {
      uploadZone.addEventListener('dragover', function (e) {
        e.preventDefault();
        uploadZone.classList.add('drag-over');
      });
      uploadZone.addEventListener('dragleave', function () {
        uploadZone.classList.remove('drag-over');
      });
      uploadZone.addEventListener('drop', async function (e) {
        e.preventDefault();
        uploadZone.classList.remove('drag-over');
        var file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
          await _handleImageFile(file);
        }
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener('click', function () {
        _imageData = null;
        if (fileInput) fileInput.value = '';
        if (cameraInput) cameraInput.value = '';
        if (previewContainer) previewContainer.classList.add('hidden');
        if (placeholder) placeholder.classList.remove('hidden');
      });
    }

    // Form submission
    form.onsubmit = async function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-report');

      // Clear previous errors
      var errEls = document.querySelectorAll('#report-form .form-error');
      for (var i = 0; i < errEls.length; i++) errEls[i].textContent = '';
      var invalidEls = document.querySelectorAll('#report-form .form-input.invalid');
      for (var j = 0; j < invalidEls.length; j++) invalidEls[j].classList.remove('invalid');

      try {
        var data = {
          title: document.getElementById('field-title').value,
          category: document.getElementById('field-category').value,
          location: document.getElementById('field-location').value,
          description: document.getElementById('field-description').value
        };

        // Add user info
        var user = Auth.getCurrentUser();
        if (user) {
          data.userId = user.id;
          data.reportedBy = user.id;
          data.reporterName = user.name;
        }

        // Add image if available
        if (_imageData) {
          data.imageData = _imageData;
        }

        // Validate
        var result = Utils.validateIssueForm(data);
        if (!result.valid) {
          for (var field in result.errors) {
            var input = document.getElementById('field-' + field);
            var errorEl = document.getElementById('error-' + field);
            if (input) { input.classList.add('invalid'); input.classList.add('shake'); setTimeout((function(el) { return function() { el.classList.remove('shake'); }; })(input), 500); }
            if (errorEl) errorEl.textContent = result.errors[field];
          }
          return;
        }

        _setLoading(btn, true, 'Submitting...');
        await Repository.addIssue(data);

        // Award points for reporting (+10)
        if (user) {
          try { await Repository.awardPoints(user.id, 10, 'Reported issue'); } catch(e) { /* non-critical */ }
        }

        // Show success overlay
        var successOverlay = document.getElementById('report-success-overlay');
        if (successOverlay) {
          successOverlay.classList.remove('hidden');
          setTimeout(function () {
            successOverlay.classList.add('hidden');
            _imageData = null;
            App.navigate('home');
          }, 1800);
        } else {
          UI.showToast('Issue reported successfully! +10 points', 'success');
          _imageData = null;
          App.navigate('home');
        }
      } catch (err) {
        UI.showToast('Failed to report issue: ' + err.message, 'error');
      } finally {
        _setLoading(btn, false, '<span class="material-symbols-outlined">send</span> Submit Report');
      }
    };
  }

  async function _handleImageFile(file) {
    if (file.size > 2 * 1024 * 1024) {
      UI.showToast('Image must be under 2MB', 'warning');
      return;
    }
    var previewContainer = document.getElementById('image-preview-container');
    var previewImg = document.getElementById('image-preview');
    var placeholder = document.getElementById('upload-placeholder');
    var viewfinder = document.getElementById('camera-viewfinder');
    try {
      // Stop any active camera stream first
      _stopCameraStream();
      if (viewfinder) viewfinder.classList.add('hidden');

      _imageData = await Utils.compressImage(file, 800, 0.7);
      if (previewImg) previewImg.src = _imageData;
      if (previewContainer) previewContainer.classList.remove('hidden');
      if (placeholder) placeholder.classList.add('hidden');
    } catch (err) {
      UI.showToast('Failed to process image', 'error');
    }
  }

  // ── Stop Camera Stream Helper ───────────────
  function _stopCameraStream() {
    if (_cameraStream) {
      _cameraStream.getTracks().forEach(function(track) {
        track.stop();
        console.log('📷 Camera track stopped:', track.kind);
      });
      _cameraStream = null;
    }
    var cameraVideo = document.getElementById('camera-video');
    if (cameraVideo) cameraVideo.srcObject = null;
  }


  /* ==================== FILTER EVENTS ==================== */

  function setupFilterEvents() {
    var searchInput = document.getElementById('search-input');
    var catSelect = document.getElementById('filter-category');
    var statusSelect = document.getElementById('filter-status');
    var sortSelect = document.getElementById('filter-sort');

    if (searchInput) searchInput.oninput = Utils.debounce(function () {
      _filters.search = searchInput.value;
      _filters.page = 1;
      UI.renderIssuesList(_filters);
    }, 300);

    if (catSelect) catSelect.onchange = function () {
      _filters.category = catSelect.value;
      _filters.page = 1;
      UI.renderIssuesList(_filters);
    };

    if (statusSelect) statusSelect.onchange = function () {
      _filters.status = statusSelect.value;
      _filters.page = 1;
      UI.renderIssuesList(_filters);
    };

    if (sortSelect) sortSelect.onchange = function () {
      _filters.sort = sortSelect.value;
      _filters.page = 1;
      UI.renderIssuesList(_filters);
    };
  }


  /* ==================== DASHBOARD SEARCH ==================== */

  function setupDashboardSearch() {
    var searchInput = document.getElementById('dashboard-search');
    var sortSelect = document.getElementById('dashboard-sort');
    var catSelect = document.getElementById('dashboard-category');
    var statusSelect = document.getElementById('dashboard-status');

    var applyFilter = Utils.debounce(async function () {
      var search = searchInput ? searchInput.value.toLowerCase() : '';
      var sort = sortSelect ? sortSelect.value : 'recent';
      var category = catSelect ? catSelect.value : 'all';
      var status = statusSelect ? statusSelect.value : 'all';

      var issues = await Repository.getIssues();

      // Filter
      issues = issues.filter(function (i) {
        var matchSearch = !search || i.title.toLowerCase().indexOf(search) !== -1
          || (i.location && i.location.toLowerCase().indexOf(search) !== -1)
          || (i.category && i.category.toLowerCase().indexOf(search) !== -1);
        var matchCat = category === 'all' || i.category === category;
        var matchStatus = status === 'all' || i.status === status;
        return matchSearch && matchCat && matchStatus;
      });

      // Sort
      if (sort === 'votes') {
        issues.sort(function (a, b) { return (b.votes || 0) - (a.votes || 0); });
      } else if (sort === 'oldest') {
        issues.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
      }

      // Update the issues grid
      var grid = document.getElementById('dashboard-issues-grid');
      if (grid) {
        if (issues.length === 0) {
          grid.innerHTML = '<div class="empty-state card" style="grid-column:1/-1"><span class="material-symbols-outlined large">search_off</span><h3>No matching issues</h3><p>Try different search terms or filters.</p></div>';
        } else {
          var cardsHtml = '';
          issues.slice(0, 12).forEach(function (issue, i) {
            cardsHtml += UI.renderIssueCard(issue, i);
          });
          grid.innerHTML = cardsHtml;
        }
      }
    }, 300);

    if (searchInput) searchInput.addEventListener('input', applyFilter);
    if (sortSelect) sortSelect.addEventListener('change', applyFilter);
    if (catSelect) catSelect.addEventListener('change', applyFilter);
    if (statusSelect) statusSelect.addEventListener('change', applyFilter);
  }


  /* ==================== DISCUSSION EVENTS ==================== */

  function setupDiscussionEvents() {
    var form = document.getElementById('new-discussion-form');
    if (form) {
      form.onsubmit = async function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-post-discussion');
        try {
          var titleEl = document.getElementById('disc-title');
          var contentEl = document.getElementById('disc-content');
          var title = titleEl ? titleEl.value : '';
          var category = document.getElementById('disc-category').value;
          var content = contentEl ? contentEl.value : '';

          // Validate
          var hasError = false;
          if (!title || title.trim().length < 5) {
            _validateField(titleEl, 'error-disc-title', 'Title must be at least 5 characters');
            hasError = true;
          }
          if (!content || content.trim().length < 10) {
            _validateField(contentEl, 'error-disc-content', 'Content must be at least 10 characters');
            hasError = true;
          }
          if (hasError) return;

          var user = Auth.getCurrentUser();
          var data = {
            title: title,
            category: category,
            content: content,
            userId: user ? user.id : 'anonymous',
            userName: user ? user.name : 'Anonymous'
          };

          _setLoading(btn, true, 'Posting...');
          await Repository.addDiscussion(data);

          // Award points for discussion (+5)
          if (user) {
            try { await Repository.awardPoints(user.id, 5, 'Started discussion'); } catch(e) { /* non-critical */ }
          }

          UI.closeModal();
          UI.showToast('Discussion started! +5 points', 'success');
          UI.renderDiscussions();
        } catch (err) {
          UI.showToast(err.message, 'error');
        } finally {
          if (btn) _setLoading(btn, false, '<span class="material-symbols-outlined">send</span> Post Topic');
        }
      };
    }
  }

  async function handleCommentSubmit(discussionId) {
    var input = document.getElementById('comment-input');
    var btn = document.getElementById('btn-post-comment');
    if (!input || !input.value.trim()) {
      UI.showToast('Please write a comment first', 'warning');
      return;
    }
    try {
      _setLoading(btn, true, 'Posting...');
      var user = Auth.getCurrentUser();
      var commentData = {
        content: input.value.trim(),
        userId: user ? user.id : 'anonymous',
        userName: user ? user.name : 'Anonymous'
      };
      await Repository.addComment(discussionId, commentData);

      // Award points for comment (+2)
      if (user) {
        try { await Repository.awardPoints(user.id, 2, 'Discussion comment'); } catch(e) { /* non-critical */ }
      }

      input.value = '';
      UI.showToast('Comment posted! +2 points', 'success');
      UI.renderDiscussionDetail(discussionId);
    } catch (err) {
      UI.showToast(err.message, 'error');
    } finally {
      if (btn) _setLoading(btn, false, '<span class="material-symbols-outlined">send</span> Post Comment');
    }
  }


  /* ==================== ISSUE COMMENT ==================== */

  async function handleIssueCommentSubmit(issueId) {
    var input = document.getElementById('issue-comment-input');
    var btn = document.getElementById('btn-issue-comment');
    if (!input || !input.value.trim()) {
      UI.showToast('Please write a comment first', 'warning');
      return;
    }
    if (!Auth.isLoggedIn()) {
      UI.showToast('Please sign in to comment', 'warning');
      return;
    }
    try {
      _setLoading(btn, true, 'Posting...');
      var user = Auth.getCurrentUser();
      var commentData = {
        content: input.value.trim(),
        userId: user.id,
        userName: user.name || 'User'
      };
      await Repository.addIssueComment(issueId, commentData);

      // Award points for issue comment (+2)
      try { await Repository.awardPoints(user.id, 2, 'Issue comment'); } catch(e) { /* non-critical */ }

      UI.showToast('Comment posted! +2 points', 'success');
      // Re-render the issue detail modal to show updated comments
      await UI.showIssueDetail(issueId);
    } catch (err) {
      UI.showToast('Failed to post comment: ' + err.message, 'error');
    } finally {
      if (btn) _setLoading(btn, false, '<span class="material-symbols-outlined">send</span> Post Comment');
    }
  }


  /* ==================== VOTING ==================== */

  async function handleVote(id, type, val) {
    if (!Auth.isLoggedIn()) {
      UI.showToast('Please sign in to vote', 'warning');
      return;
    }
    try {
      var currentUser = Auth.getCurrentUser();
      var result = await Repository.castVote(id, type, currentUser.id, val);

      // Award +1 point to content author on upvote (not self-vote)
      if (val === 1 && result && result.userVote === 1) {
        try {
          // Fetch the content to find the author
          var content = type === 'issue'
            ? await Repository.getIssueById(id)
            : await Repository.getDiscussionById(id);
          if (content && content.userId && content.userId !== currentUser.id) {
            await Repository.awardPoints(content.userId, 1, 'Received upvote');
          }
        } catch(e) { /* non-critical */ }
      }

      // Try to update vote count in UI immediately without full re-render
      var voteCountEl = document.getElementById('vote-count-' + id);
      if (voteCountEl && result && result.newVotes !== undefined) {
        voteCountEl.textContent = result.newVotes;
        voteCountEl.classList.add('vote-pop');
        setTimeout(function () { voteCountEl.classList.remove('vote-pop'); }, 300);
      } else {
        // Fallback: re-render appropriate view
        var view = App.getCurrentView();
        if (view === 'home') UI.renderHome();
        else if (view === 'issues') UI.renderIssuesList(_filters);
        else if (view === 'discussions') UI.renderDiscussions();
        else if (view === 'discussion-detail') UI.renderDiscussionDetail(id);
      }
    } catch (err) {
      UI.showToast(err.message, 'error');
    }
  }


  /* ==================== PROFILE EVENTS ==================== */

  function setupProfileEvents() {
    // Profile save
    var profileForm = document.getElementById('profile-form');
    if (profileForm) {
      profileForm.onsubmit = async function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-profile');
        try {
          _setLoading(btn, true, 'Saving...');
          var user = Auth.getCurrentUser();
          var updates = {
            name: document.getElementById('profile-name').value.trim(),
            phone: document.getElementById('profile-phone').value.trim(),
            bio: document.getElementById('profile-bio').value.trim()
          };
          if (!updates.name || updates.name.length < 2) {
            _validateField(document.getElementById('profile-name'), 'error-profile-name', 'Name must be at least 2 characters');
            _setLoading(btn, false, '<span class="material-symbols-outlined">save</span> Save Changes');
            return;
          }
          await Repository.updateUserProfile(user.id, updates);
          Auth.updateUserData(updates);
          UI.showToast('Profile updated successfully!', 'success');
          Auth.updateNavAuth();
        } catch (err) {
          UI.showToast('Failed to save: ' + err.message, 'error');
        } finally {
          _setLoading(btn, false, '<span class="material-symbols-outlined">save</span> Save Changes');
        }
      };
    }

    // Change password
    var passwordForm = document.getElementById('password-form');
    if (passwordForm) {
      passwordForm.onsubmit = async function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-change-password');
        var currentPw = document.getElementById('current-password');
        var newPw = document.getElementById('new-password');
        var confirmPw = document.getElementById('confirm-password');

        // Clear errors
        ['current-password', 'new-password', 'confirm-password'].forEach(function (id) {
          var el = document.getElementById(id);
          var err = document.getElementById('error-' + id);
          if (el) el.classList.remove('invalid');
          if (err) err.textContent = '';
        });

        var hasError = false;
        if (!currentPw.value) {
          _validateField(currentPw, 'error-current-password', 'Current password is required');
          hasError = true;
        }
        var pwErrors = Validation.getPasswordErrors(newPw.value);
        if (pwErrors.length > 0) {
          _validateField(newPw, 'error-new-password', 'Requires: ' + pwErrors.join(', '));
          hasError = true;
        }
        if (newPw.value !== confirmPw.value) {
          _validateField(confirmPw, 'error-confirm-password', 'Passwords do not match');
          hasError = true;
        }
        if (hasError) return;

        try {
          _setLoading(btn, true, 'Changing...');
          var user = Auth.getCurrentUser();
          var oldHash = await Utils.hashPassword(currentPw.value);
          var newHash = await Utils.hashPassword(newPw.value);
          await Repository.changePassword(user.id, oldHash, newHash);
          UI.showToast('Password changed successfully!', 'success');
          currentPw.value = '';
          newPw.value = '';
          confirmPw.value = '';
        } catch (err) {
          UI.showToast(err.message, 'error');
          if (err.message.indexOf('incorrect') !== -1) {
            _validateField(currentPw, 'error-current-password', err.message);
          }
        } finally {
          _setLoading(btn, false, '<span class="material-symbols-outlined">lock_reset</span> Change Password');
        }
      };
    }
  }


  /* ==================== UTILS ==================== */

  function _validateField(input, errorId, message) {
    var errorEl = document.getElementById(errorId);
    if (message) {
      input.classList.add('invalid');
      input.classList.remove('valid');
      if (errorEl) errorEl.textContent = message;
    } else {
      input.classList.remove('invalid');
      input.classList.add('valid');
      if (errorEl) errorEl.textContent = '';
    }
  }

  function _setLoading(btn, loading, text) {
    if (!btn) return;
    if (loading) {
      btn.disabled = true;
      btn.classList.add('loading');
      btn.innerHTML = '<span class="spinner-sm"></span> ' + text;
    } else {
      btn.disabled = false;
      btn.classList.remove('loading');
      btn.innerHTML = text;
    }
  }

  function getFilters() { return _filters; }

  function resetFilters() {
    _filters = { search: '', category: 'all', status: 'all', sort: 'newest', page: 1 };
  }

  function goToPage(p) {
    _filters.page = p;
    UI.renderIssuesList(_filters);
  }

  /* ── Support/Repost an Issue ──────────────────────────── */

  async function handleSupport(issueId) {
    var user = Auth.getCurrentUser();
    if (!user) {
      UI.showToast('Please sign in to support an issue', 'warning');
      return;
    }
    try {
      // Check for duplicate support
      var already = await Repository.hasUserSupported(issueId, user.id);
      if (already) {
        UI.showToast('You already supported this issue', 'info');
        return;
      }
      await Repository.supportIssue(issueId, user.id);
      UI.showToast('Issue supported! Thank you 🙌', 'success');
      console.log('👍 Support registered for issue:', issueId);
      // Refresh current view
      var hash = window.location.hash.replace('#', '');
      if (hash === 'home' || hash === '') App.navigate('home');
      else if (hash === 'issues') UI.renderIssuesList(Events.getFilters());
    } catch (err) {
      console.error('❌ Support error:', err);
      UI.showToast('Failed to support issue', 'error');
    }
  }

  /* ── Claim Reward for Resolved Issue ─────────────────── */

  async function handleClaimReward(issueId) {
    var user = Auth.getCurrentUser();
    if (!user) {
      UI.showToast('Please sign in to claim reward', 'warning');
      return;
    }
    try {
      await Repository.claimIssueReward(issueId, user.id, 10);
      UI.showToast('🏆 Reward claimed! +10 points', 'success');
      console.log('🏆 Reward claimed for issue:', issueId);
      // Refresh user data and re-render modal
      await Auth.refreshCurrentUser();
      UI.showIssueDetail(issueId);
    } catch (err) {
      console.error('❌ Claim reward error:', err);
      UI.showToast('Failed to claim reward: ' + err.message, 'error');
    }
  }

  // Public method to stop camera from outside (navigation cleanup)
  function stopCamera() {
    _stopCameraStream();
    var viewfinder = document.getElementById('camera-viewfinder');
    var placeholder = document.getElementById('upload-placeholder');
    if (viewfinder) viewfinder.classList.add('hidden');
    if (placeholder) placeholder.classList.remove('hidden');
  }

  return {
    init: init,
    setupSignInEvents: setupSignInEvents,
    setupSignUpEvents: setupSignUpEvents,
    setupFormEvents: setupFormEvents,
    setupFilterEvents: setupFilterEvents,
    setupDashboardSearch: setupDashboardSearch,
    setupDiscussionEvents: setupDiscussionEvents,
    setupProfileEvents: setupProfileEvents,
    handleCommentSubmit: handleCommentSubmit,
    handleIssueCommentSubmit: handleIssueCommentSubmit,
    handleVote: handleVote,
    handleSupport: handleSupport,
    handleClaimReward: handleClaimReward,
    getFilters: getFilters,
    resetFilters: resetFilters,
    goToPage: goToPage,
    stopRealtimeListeners: stopRealtimeListeners,
    stopCamera: stopCamera
  };

})();
