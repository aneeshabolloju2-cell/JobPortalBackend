// Job Routes
// Defines endpoints for browsing, creating, updating, and deleting jobs

const express = require('express');
const router = express.Router();

// Controller containing all job-related business logic
const jobController = require('../controller/jobController');

// Middleware to protect routes that require an authenticated recruiter
const { protectRecruiter } = require('../middleware/recruiterAuthMiddleware');

// ============================================================
// Public Routes — No authentication required
// ============================================================

// Get a paginated / filtered list of all available jobs
router.get('/', jobController.getAllJobs);

// Get full details for a single job by its ID
router.get('/:id', jobController.getJobById);

// ============================================================
// Protected Routes — Recruiter only (requires valid recruiter JWT)
// ============================================================

// Create a new job listing (recruiter must be authenticated)
router.post('/', protectRecruiter, jobController.createJob);

// Update an existing job listing by ID (recruiter must be authenticated)
router.put('/:id', protectRecruiter, jobController.updateJob);

// Delete a job listing by ID (recruiter must be authenticated)
router.delete('/:id', protectRecruiter, jobController.deleteJob);

module.exports = router;
