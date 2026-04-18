/* ============================================================
   utils.js — Helper Utilities
   ============================================================ */

const Utils = {

  /**
   * Generate a unique ID (8-char hex string)
   */
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  },

  /**
   * Generate a secure random token
   */
  generateToken() {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  },

  /**
   * Securely hash a string using SHA-256
   */
  async hashPassword(password) {
    const msgUint8 = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  /**
   * Deep merge objects
   */
  deepMerge(target, source) {
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        if (!target[key]) target[key] = {};
        this.deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
    return target;
  },

  /**
   * Format a timestamp to a readable date string
   * e.g. "Apr 17, 2026 at 2:30 PM"
   */
  formatDate(timestamp) {
    timestamp = this.normalizeTimestamp(timestamp);
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }) + ' at ' + date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  },

  /**
   * Normalize any timestamp format into Unix milliseconds.
   * Handles: Firebase Timestamp, Date, number (ms or seconds), string, null.
   */
  normalizeTimestamp(timestamp) {
    if (!timestamp) return Date.now();
    // Firebase Timestamp with toMillis()
    if (typeof timestamp === 'object' && typeof timestamp.toMillis === 'function') {
      return timestamp.toMillis();
    }
    // Firebase Timestamp with seconds property
    if (typeof timestamp === 'object' && timestamp.seconds) {
      return timestamp.seconds * 1000;
    }
    // Date object
    if (timestamp instanceof Date) {
      return timestamp.getTime();
    }
    // Number — auto-detect seconds vs milliseconds
    if (typeof timestamp === 'number') {
      if (timestamp < 1e12) return timestamp * 1000;
      return timestamp;
    }
    // String date
    if (typeof timestamp === 'string') {
      var parsed = Date.parse(timestamp);
      return isNaN(parsed) ? Date.now() : parsed;
    }
    return Date.now();
  },

  /**
   * Return a human-readable "time ago" string.
   * Handles Firebase Timestamp objects automatically.
   */
  timeAgo(timestamp) {
    var ms = this.normalizeTimestamp(timestamp);
    var seconds = Math.floor((Date.now() - ms) / 1000);
    if (seconds < 0) return 'Just now';
    if (seconds < 60) return 'Just now';
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago');
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
    var days = Math.floor(hours / 24);
    if (days < 30) return days + (days === 1 ? ' day ago' : ' days ago');
    var months = Math.floor(days / 30);
    return months + (months === 1 ? ' month ago' : ' months ago');
  },

  /**
   * Return "time ago" wrapped in a live-updating <span> with hover tooltip.
   * The span has data-timestamp for periodic auto-refresh.
   */
  timeAgoHtml(timestamp) {
    var ms = this.normalizeTimestamp(timestamp);
    var text = this.timeAgo(ms);
    var fullDate = this.formatDate(ms);
    return '<span class="live-time" data-timestamp="' + ms + '" title="' + fullDate + '">' + text + '</span>';
  },

  /**
   * Validate issue form data.
   * Returns { valid: boolean, errors: { field: message } }
   */
  validateIssueForm(data) {
    const errors = {};

    if (!data.title || data.title.trim().length < 3) {
      errors.title = 'Title must be at least 3 characters';
    }
    if (!data.description || data.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters';
    }
    if (!data.category) {
      errors.category = 'Please select a category';
    }
    if (!data.location || data.location.trim().length < 2) {
      errors.location = 'Please enter a valid location';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
    };
  },

  /**
   * Escape HTML entities to prevent XSS
   */
  escapeHtml(str) {
    if (!str) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(str).replace(/[&<>"']/g, function (char) { return map[char]; });
  },

  /**
   * Debounce a function call
   */
  debounce(fn, delay) {
    let timer;
    return function () {
      const context = this;
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(context, args); }, delay);
    };
  },

  /**
   * Capitalize first letter of a string
   */
  capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  },

  /**
   * Format status string for display
   * Handles all status values from Admin/Govt/User modules.
   */
  formatStatus(status) {
    if (!status) return '';
    const map = {
      'pending': 'Pending',
      'in-progress': 'In Progress',
      'resolved': 'Resolved',
      'rejected': 'Rejected',
      'Approved': 'Approved',
      'In Progress': 'In Progress',
      'Forwarded to Government': 'Forwarded',
      'Approved by Government': 'Govt Approved',
      'Rejected by Government': 'Govt Rejected',
      'Resolved': 'Resolved',
      'Rejected': 'Rejected'
    };
    if (map[status]) return map[status];
    // Fallback: capitalize words
    return status.split('-').map(function (word) {
      return word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
  },

  /**
   * Get CSS class for a status badge
   * Handles all status values from Admin/Govt/User modules.
   */
  statusClass(status) {
    if (!status) return 'pending';
    const map = {
      'pending': 'pending',
      'in-progress': 'in-progress',
      'resolved': 'resolved',
      'rejected': 'rejected',
      'Approved': 'approved',
      'In Progress': 'in-progress',
      'Forwarded to Government': 'forwarded',
      'Approved by Government': 'approved-govt',
      'Rejected by Government': 'rejected',
      'Resolved': 'resolved',
      'Rejected': 'rejected'
    };
    return map[status] || 'pending';
  },

  /**
   * Get the icon name for a category
   */
  categoryIcon(category) {
    const map = {
      'pothole': 'report_problem',
      'garbage': 'delete',
      'water': 'water_drop',
      'electricity': 'bolt',
      'other': 'more_horiz',
    };
    return map[category] || 'info';
  },

  /**
   * Compress and resize an image file to a base64 data URL.
   * Uses canvas to keep file size small for Firestore storage.
   * @param {File} file - The image file
   * @param {number} maxWidth - Maximum width in pixels (default 800)
   * @param {number} quality - JPEG quality 0-1 (default 0.7)
   * @returns {Promise<string>} - base64 data URL
   */
  compressImage(file, maxWidth, quality) {
    maxWidth = maxWidth || 800;
    quality = quality || 0.7;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Failed to read file')); };
      reader.onload = function (e) {
        var img = new Image();
        img.onerror = function () { reject(new Error('Failed to load image')); };
        img.onload = function () {
          var canvas = document.createElement('canvas');
          var width = img.width;
          var height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          canvas.width = width;
          canvas.height = height;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  },
};
