/**
 * @fileoverview Job Model - Mongoose schema and model for job listings.
 * Supports full-text search via indexes on title, location, and jobType.
 * @module models/Job
 */

const mongoose = require('mongoose');

/**
 * @typedef {Object} ApplicantEntry
 * @property {mongoose.Types.ObjectId} user - Reference to the User who applied
 * @property {Date} appliedAt - Timestamp when the application was submitted
 */

/**
 * @typedef {Object} SalaryRange
 * @property {number} min - Minimum salary (defaults to 0)
 * @property {number} max - Maximum salary (defaults to 0)
 */

/**
 * @typedef {Object} JobDocument
 * @property {string} title - Job title
 * @property {string} description - Detailed job description
 * @property {string} company - Name of the hiring company
 * @property {string} location - Job location
 * @property {SalaryRange} salary - Salary range for the position
 * @property {string} jobType - Type of employment
 * @property {string} experienceLevel - Required experience level
 * @property {string[]} skills - List of required / preferred skills
 * @property {string[]} requirements - List of job requirements
 * @property {mongoose.Types.ObjectId} postedBy - Recruiter who created the listing
 * @property {Date} [applicationDeadline] - Deadline for applications
 * @property {boolean} isActive - Whether the job listing is currently active
 * @property {ApplicantEntry[]} applicants - Array of users who applied
 * @property {Date} createdAt - Timestamp of listing creation
 * @property {Date} updatedAt - Timestamp of last update
 */

/**
 * Sub-schema for individual applicant entries.
 * Embedded in the Job document's `applicants` array.
 * @type {mongoose.Schema<ApplicantEntry>}
 */
const applicantSchema = new mongoose.Schema(
  {
    /** Reference to the User model */
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    /** Date the user submitted their application */
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false } // No need for a separate _id on embedded sub-documents
);

/**
 * Mongoose schema for the Job model.
 * @type {mongoose.Schema<JobDocument>}
 */
const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },

    description: {
      type: String,
      required: [true, 'Job description is required'],
    },

    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },

    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
    },

    /** @type {SalaryRange} */
    salary: {
      min: {
        type: Number,
        default: 0,
      },
      max: {
        type: Number,
        default: 0,
      },
    },

    jobType: {
      type: String,
      enum: {
        values: ['full-time', 'part-time', 'contract', 'internship', 'remote'],
        message: '{VALUE} is not a supported job type',
      },
      default: 'full-time',
    },

    experienceLevel: {
      type: String,
      enum: {
        values: ['entry', 'mid', 'senior', 'lead'],
        message: '{VALUE} is not a supported experience level',
      },
      default: 'entry',
    },

    /** List of skills required or preferred for the role */
    skills: {
      type: [String],
    },

    /** List of requirements / qualifications */
    requirements: {
      type: [String],
    },

    /** Recruiter who posted the job — references the Recruiter model */
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recruiter',
      required: [true, 'A recruiter reference is required to post a job'],
    },

    applicationDeadline: {
      type: Date,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    /** Embedded array of applicant entries */
    applicants: [applicantSchema],
  },
  {
    timestamps: true,
  }
);

// ---------------------------------------------------------------------------
// Indexes — optimise common search queries
// ---------------------------------------------------------------------------

/**
 * Compound index on title, location, and jobType to speed up
 * filtered search queries across the most frequently queried fields.
 */
jobSchema.index({ title: 1, location: 1, jobType: 1 });

/**
 * Job model compiled from the jobSchema.
 * @type {mongoose.Model<JobDocument>}
 */
const Job = mongoose.model('Job', jobSchema);

module.exports = Job;
