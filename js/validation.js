/* ============================================================
   validation.js — Input Validation Module
   ============================================================
   All validation logic in one place.
   ============================================================ */

var Validation = (function () {

  /**
   * Check if an email address is valid
   */
  function isValidEmail(email) {
    if (!email) return false;
    var re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email.trim());
  }

  /**
   * Check if a phone number is valid (exactly 10 digits)
   */
  function isValidPhone(phone) {
    if (!phone) return false;
    var cleaned = phone.trim().replace(/\D/g, '');
    return cleaned.length === 10;
  }

  /**
   * Check if a name is valid (at least 2 chars)
   */
  function isValidName(name) {
    return name && name.trim().length >= 2;
  }

  /**
   * Get a list of unmet password requirements
   * @param {string} password
   * @returns {string[]} Array of unmet requirement descriptions
   */
  function getPasswordErrors(password) {
    var errors = [];
    if (!password || password.length < 8) {
      errors.push('At least 8 characters');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('At least 1 uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('At least 1 lowercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('At least 1 number');
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
      errors.push('At least 1 special character');
    }
    return errors;
  }

  /**
   * Check if a password meets all requirements
   */
  function isValidPassword(password) {
    return getPasswordErrors(password).length === 0;
  }

  /**
   * Validate the full signup form
   * @param {Object} data — { name, email, phone, password, confirmPassword }
   * @returns {{ valid: boolean, errors: Object }}
   */
  function validateSignupForm(data) {
    var errors = {};

    if (!isValidName(data.name)) {
      errors.name = 'Full name is required (min 2 characters)';
    }
    if (!isValidEmail(data.email)) {
      errors.email = 'Please enter a valid email address';
    }
    if (!isValidPhone(data.phone)) {
      errors.phone = 'Phone must be exactly 10 digits';
    }
    var pwErrors = getPasswordErrors(data.password);
    if (pwErrors.length > 0) {
      errors.password = 'Password requires: ' + pwErrors.join(', ');
    }
    if (!data.confirmPassword || data.password !== data.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
    };
  }

  /**
   * Validate the signin form
   * @param {Object} data — { identifier, password }
   * @returns {{ valid: boolean, errors: Object }}
   */
  function validateSigninForm(data) {
    var errors = {};

    if (!data.identifier || data.identifier.trim().length === 0) {
      errors.identifier = 'Please enter your email or phone number';
    }
    if (!data.password || data.password.length === 0) {
      errors.password = 'Please enter your password';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
    };
  }

  function validateNewPassword(password, confirmPassword) {
    var errors = {};
    var pwErrors = getPasswordErrors(password);
    if (pwErrors.length > 0) {
      errors.password = 'Password requires: ' + pwErrors.join(', ');
    }
    if (!confirmPassword || password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
    };
  }

  /**
   * Validate a new discussion topic
   */
  function validateDiscussionForm(data) {
    var errors = {};
    if (!data.title || data.title.trim().length < 5) {
      errors.title = 'Title must be at least 5 characters';
    }
    if (!data.content || data.content.trim().length < 10) {
      errors.content = 'Content must be at least 10 characters';
    }
    if (!data.category) {
      errors.category = 'Please select a category';
    }
    return {
      valid: Object.keys(errors).length === 0,
      errors: errors
    };
  }

  /**
   * Validate profile updates
   */
  function validateProfileForm(data) {
    var errors = {};
    if (data.bio && data.bio.length > 500) {
      errors.bio = 'Bio must be less than 500 characters';
    }
    return {
      valid: Object.keys(errors).length === 0,
      errors: errors
    };
  }

  /* ==================== PUBLIC API ==================== */

  return {
    isValidEmail: isValidEmail,
    isValidPhone: isValidPhone,
    isValidName: isValidName,
    isValidPassword: isValidPassword,
    getPasswordErrors: getPasswordErrors,
    validateSignupForm: validateSignupForm,
    validateSigninForm: validateSigninForm,
    validateNewPassword: validateNewPassword,
    validateDiscussionForm: validateDiscussionForm,
    validateProfileForm: validateProfileForm,
  };

})();
