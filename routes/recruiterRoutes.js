// Recruiter Routes
// Defines endpoints for recruiter registration, login, profile, and dashboard

const express = require('express');
const router = express.Router();

// Controller containing all recruiter-related business logic
const recruiterController = require('../controller/recruiterController');

// Middleware to protect routes that require an authenticated recruiter
const { protectRecruiter } = require('../middleware/recruiterAuthMiddleware');

// ============================================================
// Public Routes — No authentication required
// ============================================================

// Register a new recruiter account
router.post('/register', recruiterController.register);

// Log in as a recruiter and receive a JWT
router.post('/login', recruiterController.login);

// ============================================================
// Protected Routes — Require valid recruiter JWT
// ============================================================

// Get the authenticated recruiter's profile
router.get('/profile', protectRecruiter, recruiterController.getProfile);

// Update the authenticated recruiter's profile
router.put('/profile', protectRecruiter, recruiterController.updateProfile);

// Get the recruiter's dashboard data (e.g. posted jobs, applicants)
router.get('/dashboard', protectRecruiter, recruiterController.getDashboard);

module.exports = router;
