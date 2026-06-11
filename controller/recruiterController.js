/**
 * @fileoverview Recruiter Controller - Contains all recruiter business logic.
 * @module controller/recruiterController
 */

const Recruiter = require('../models/Recruiter');
const Job = require('../models/Job');
const jwt = require('jsonwebtoken');

/**
 * Helper to generate JWT token for Recruiters.
 * @param {string} userId - Recruiter's ID
 * @param {string} email - Recruiter's email
 * @returns {string} Signed JWT token
 */
const generateToken = (userId, email) => {
  return jwt.sign(
    { userId, email, role: 'recruiter' },
    process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_this_in_production_123456789',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * @desc    Register a new recruiter account
 * @route   POST /api/recruiter/register
 * @access  Public
 */
exports.register = async (req, res) => {
  try {
    const {
      companyName,
      email,
      password,
      phone,
      companyWebsite,
      companyDescription,
      industry,
      location,
    } = req.body;

    // Validate required fields
    if (!companyName || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: companyName, email, password, phone',
      });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    // Check duplicate email in recruiter database
    const recruiterExists = await Recruiter.findOne({ email });
    if (recruiterExists) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered. Please log in.',
      });
    }

    // Create recruiter
    const recruiter = await Recruiter.create({
      companyName,
      email,
      password,
      phone,
      companyWebsite,
      companyDescription,
      industry,
      location,
    });

    // Generate token
    const token = generateToken(recruiter._id, recruiter.email);

    res.status(201).json({
      success: true,
      message: 'Recruiter registered successfully',
      data: {
        recruiter: {
          id: recruiter._id,
          companyName: recruiter.companyName,
          email: recruiter.email,
          phone: recruiter.phone,
          companyWebsite: recruiter.companyWebsite,
          companyDescription: recruiter.companyDescription,
          industry: recruiter.industry,
          location: recruiter.location,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Recruiter register error:', error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error during recruiter registration',
    });
  }
};

/**
 * @desc    Login recruiter
 * @route   POST /api/recruiter/login
 * @access  Public
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find recruiter and explicitly select password
    const recruiter = await Recruiter.findOne({ email }).select('+password');
    if (!recruiter) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check if recruiter is active
    if (!recruiter.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Recruiter account is deactivated. Please contact support.',
      });
    }

    // Verify password
    const isMatch = await recruiter.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Update lastLogin
    recruiter.lastLogin = Date.now();
    await recruiter.save();

    // Generate token
    const token = generateToken(recruiter._id, recruiter.email);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        recruiter: {
          id: recruiter._id,
          companyName: recruiter.companyName,
          email: recruiter.email,
          phone: recruiter.phone,
          companyWebsite: recruiter.companyWebsite,
          companyDescription: recruiter.companyDescription,
          industry: recruiter.industry,
          location: recruiter.location,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Recruiter login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during recruiter login',
    });
  }
};

/**
 * @desc    Get current logged in recruiter profile
 * @route   GET /api/recruiter/profile
 * @access  Private (Recruiter)
 */
exports.getProfile = async (req, res) => {
  try {
    const recruiter = await Recruiter.findById(req.recruiter._id).select('-password');
    if (!recruiter) {
      return res.status(404).json({
        success: false,
        message: 'Recruiter not found',
      });
    }

    res.status(200).json({
      success: true,
      data: { recruiter },
    });
  } catch (error) {
    console.error('Get recruiter profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving profile',
    });
  }
};

/**
 * @desc    Update recruiter profile
 * @route   PUT /api/recruiter/profile
 * @access  Private (Recruiter)
 */
exports.updateProfile = async (req, res) => {
  try {
    const allowedUpdates = [
      'companyName',
      'phone',
      'companyWebsite',
      'companyDescription',
      'industry',
      'location',
    ];
    const updates = Object.keys(req.body);

    const isValidUpdate = updates.every((update) => allowedUpdates.includes(update));
    if (!isValidUpdate) {
      return res.status(400).json({
        success: false,
        message: 'Invalid update fields. Allowed: companyName, phone, companyWebsite, companyDescription, industry, location',
      });
    }

    // Apply updates
    updates.forEach((update) => {
      req.recruiter[update] = req.body[update];
    });

    await req.recruiter.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        recruiter: {
          id: req.recruiter._id,
          companyName: req.recruiter.companyName,
          email: req.recruiter.email,
          phone: req.recruiter.phone,
          companyWebsite: req.recruiter.companyWebsite,
          companyDescription: req.recruiter.companyDescription,
          industry: req.recruiter.industry,
          location: req.recruiter.location,
        },
      },
    });
  } catch (error) {
    console.error('Update recruiter profile error:', error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error updating profile',
    });
  }
};

/**
 * @desc    Get recruiter dashboard statistics
 * @route   GET /api/recruiter/dashboard
 * @access  Private (Recruiter)
 */
exports.getDashboard = async (req, res) => {
  try {
    // Total jobs posted by this recruiter
    const totalJobs = await Job.countDocuments({ postedBy: req.recruiter._id });

    // Active jobs
    const activeJobs = await Job.countDocuments({ postedBy: req.recruiter._id, isActive: true });

    // Find all jobs by this recruiter to calculate applicant count
    const jobs = await Job.find({ postedBy: req.recruiter._id });
    let totalApplicants = 0;
    jobs.forEach((job) => {
      totalApplicants += job.applicants.length;
    });

    res.status(200).json({
      success: true,
      data: {
        statistics: {
          totalJobs,
          activeJobs,
          inactiveJobs: totalJobs - activeJobs,
          totalApplicants,
        },
      },
    });
  } catch (error) {
    console.error('Get recruiter dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving dashboard statistics',
    });
  }
};
