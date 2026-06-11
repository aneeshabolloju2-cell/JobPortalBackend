/**
 * @fileoverview Recruiter Model - Mongoose schema and model for recruiter accounts.
 * Handles recruiter registration, authentication, and password management.
 * @module models/Recruiter
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

/**
 * @typedef {Object} RecruiterDocument
 * @property {string} companyName - Name of the recruiter's company
 * @property {string} email - Recruiter's email address (unique)
 * @property {string} password - Hashed password (excluded from queries by default)
 * @property {string} phone - 10-digit phone number
 * @property {string} [companyWebsite] - Company website URL
 * @property {string} [companyDescription] - Brief description of the company
 * @property {string} [industry] - Industry sector
 * @property {string} [location] - Company location
 * @property {boolean} isActive - Whether the recruiter account is active
 * @property {Date|null} lastLogin - Timestamp of the last login
 * @property {string} [resetPasswordToken] - Hashed token for password reset
 * @property {Date} [resetPasswordExpire] - Expiry time for the reset token
 * @property {Date} createdAt - Timestamp of account creation
 * @property {Date} updatedAt - Timestamp of last update
 */

/**
 * Mongoose schema for the Recruiter model.
 * @type {mongoose.Schema<RecruiterDocument>}
 */
const recruiterSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters long'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address',
      ],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Exclude password from query results by default
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits'],
    },

    companyWebsite: {
      type: String,
      trim: true,
    },

    companyDescription: {
      type: String,
      maxlength: [1000, 'Company description cannot exceed 1000 characters'],
    },

    industry: {
      type: String,
      trim: true,
    },

    location: {
      type: String,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    lastLogin: {
      type: Date,
      default: null,
    },

    resetPasswordToken: {
      type: String,
    },

    resetPasswordExpire: {
      type: Date,
    },

    resetPasswordOTP: {
      type: String,
    },

    resetPasswordOTPExpire: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Pre-save middleware to hash the password before persisting.
 * Only hashes the password if it has been modified (or is new).
 * Uses bcryptjs with 12 salt rounds for strong hashing.
 */
recruiterSchema.pre('save', async function () {
  // Skip hashing if the password field has not been modified
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Compares a candidate (plain-text) password against the stored hashed password.
 *
 * @method comparePassword
 * @memberof RecruiterDocument
 * @instance
 * @param {string} candidatePassword - The plain-text password to verify
 * @returns {Promise<boolean>} Resolves to `true` if the passwords match, `false` otherwise
 * @example
 *   const recruiter = await Recruiter.findById(id).select('+password');
 *   const isMatch = await recruiter.comparePassword('myPlainPassword');
 */
recruiterSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Generates a password-reset token, hashes it, and stores the hash along with
 * an expiry timestamp (10 minutes from now) on the recruiter document.
 *
 * @method getResetPasswordToken
 * @memberof RecruiterDocument
 * @instance
 * @returns {string} The unhashed reset token (to be sent to the recruiter via email)
 * @example
 *   const resetToken = recruiter.getResetPasswordToken();
 *   await recruiter.save({ validateBeforeSave: false });
 *   // Send `resetToken` to the recruiter's email
 */
recruiterSchema.methods.getResetPasswordToken = function () {
  // Generate a random 20-byte hex token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash the token with SHA-256 and store it on the document
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set the token expiry to 10 minutes from now
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

  // Return the unhashed token so it can be sent to the recruiter
  return resetToken;
};

/**
 * Recruiter model compiled from the recruiterSchema.
 * @type {mongoose.Model<RecruiterDocument>}
 */
const Recruiter = mongoose.model('Recruiter', recruiterSchema);

module.exports = Recruiter;
