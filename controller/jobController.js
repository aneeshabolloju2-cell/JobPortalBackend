/**
 * @fileoverview Job Controller - Contains all job listing business logic.
 * @module controller/jobController
 */

const Job = require('../models/Job');
const mongoose = require('mongoose');

/**
 * @desc    Create a new job listing
 * @route   POST /api/jobs
 * @access  Private (Recruiter)
 */
exports.createJob = async (req, res) => {
  try {
    const {
      title,
      description,
      company,
      location,
      salary,
      jobType,
      experienceLevel,
      skills,
      requirements,
      applicationDeadline,
    } = req.body;

    // Validate required fields
    if (!title || !description || !company || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: title, description, company, location',
      });
    }

    // Create job linked to recruiter
    const job = await Job.create({
      title,
      description,
      company,
      location,
      salary,
      jobType,
      experienceLevel,
      skills: Array.isArray(skills) ? skills : (skills ? skills.split(',').map(s => s.trim()) : []),
      requirements: Array.isArray(requirements) ? requirements : (requirements ? requirements.split(',').map(r => r.trim()) : []),
      postedBy: req.recruiter._id,
      applicationDeadline,
    });

    res.status(201).json({
      success: true,
      message: 'Job listing created successfully',
      data: { job },
    });
  } catch (error) {
    console.error('Create job error:', error);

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
      message: 'Server error during job creation',
    });
  }
};

/**
 * @desc    Get all active jobs (with search filtering and pagination)
 * @route   GET /api/jobs
 * @access  Public
 */
exports.getAllJobs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      location,
      jobType,
      experienceLevel,
    } = req.query;

    const query = { isActive: true };

    // Search filter (text search on title and description)
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
      ];
    }

    // Filter by location
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    // Filter by jobType
    if (jobType) {
      query.jobType = jobType;
    }

    // Filter by experienceLevel
    if (experienceLevel) {
      query.experienceLevel = experienceLevel;
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skipNum = (pageNum - 1) * limitNum;

    // Query jobs
    const jobs = await Job.find(query)
      .populate('postedBy', 'companyName email location')
      .sort({ createdAt: -1 })
      .skip(skipNum)
      .limit(limitNum);

    // Get total count
    const total = await Job.countDocuments(query);

    res.status(200).json({
      success: true,
      count: jobs.length,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
      data: { jobs },
    });
  } catch (error) {
    console.error('Get all jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving jobs',
    });
  }
};

/**
 * @desc    Get job by ID
 * @route   GET /api/jobs/:id
 * @access  Public
 */
exports.getJobById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format',
      });
    }

    const job = await Job.findById(id).populate('postedBy', 'companyName email location companyWebsite');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
      });
    }

    res.status(200).json({
      success: true,
      data: { job },
    });
  } catch (error) {
    console.error('Get job by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving job details',
    });
  }
};

/**
 * @desc    Update a job listing
 * @route   PUT /api/jobs/:id
 * @access  Private (Recruiter)
 */
exports.updateJob = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format',
      });
    }

    const job = await Job.findById(id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job listing not found',
      });
    }

    // Verify ownership: only the recruiter who posted the job can update it
    if (job.postedBy.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not authorized to update this job listing.',
      });
    }

    const allowedUpdates = [
      'title',
      'description',
      'company',
      'location',
      'salary',
      'jobType',
      'experienceLevel',
      'skills',
      'requirements',
      'applicationDeadline',
      'isActive',
    ];

    // Apply updates
    Object.keys(req.body).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        if (key === 'skills' || key === 'requirements') {
          job[key] = Array.isArray(req.body[key])
            ? req.body[key]
            : req.body[key].split(',').map((s) => s.trim());
        } else {
          job[key] = req.body[key];
        }
      }
    });

    await job.save();

    res.status(200).json({
      success: true,
      message: 'Job listing updated successfully',
      data: { job },
    });
  } catch (error) {
    console.error('Update job error:', error);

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
      message: 'Server error updating job listing',
    });
  }
};

/**
 * @desc    Delete a job listing
 * @route   DELETE /api/jobs/:id
 * @access  Private (Recruiter)
 */
exports.deleteJob = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid job ID format',
      });
    }

    const job = await Job.findById(id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job listing not found',
      });
    }

    // Verify ownership
    if (job.postedBy.toString() !== req.recruiter._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not authorized to delete this job listing.',
      });
    }

    await Job.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Job listing deleted successfully',
    });
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting job listing',
    });
  }
};
