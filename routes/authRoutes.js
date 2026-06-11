// Authentication Routes
// Defines all user-facing auth endpoints (public and protected)

const express = require('express');
const router = express.Router();

// Controller containing all auth-related business logic
const authController = require('../controller/authController');

// Middleware to protect routes that require a logged-in user
const { protect } = require('../middleware/authMiddleware');

// ============================================================
// Public Routes — No authentication required
// ============================================================

// Register a new user account
router.post('/register', authController.register);

// Log in with existing credentials and receive a JWT
router.post('/login', authController.login);

// Request a password-reset email / token / OTP
router.post('/forgot-password', authController.forgotPassword);

// Reset password using the token received via email
router.post('/reset-password/:resetToken', authController.resetPassword);

// Reset password using OTP
router.post('/reset-password-otp', authController.resetPasswordOtp);

// Resend a password-reset token (e.g. if the original expired)
router.post('/resend-reset-token', authController.resendResetToken);

// ============================================================
// Protected Routes — Require valid JWT via `protect` middleware
// ============================================================

// Get the currently authenticated user's profile
router.get('/me', protect, authController.getMe);

// Log out the current user (invalidate session / token)
router.post('/logout', protect, authController.logout);

// Update the authenticated user's profile information
router.put('/update-profile', protect, authController.updateProfile);

// Change the authenticated user's password
router.post('/change-password', protect, authController.changePassword);

module.exports = router;
