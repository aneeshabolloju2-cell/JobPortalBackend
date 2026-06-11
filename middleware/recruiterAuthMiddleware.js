// Recruiter Authentication Middleware
// Handles JWT-based authentication specifically for recruiter users

const jwt = require('jsonwebtoken');
const Recruiter = require('../models/Recruiter');

/**
 * protectRecruiter - Middleware to authenticate and authorize recruiter users.
 *
 * Flow:
 *  1. Extracts the Bearer token from the Authorization header.
 *  2. Returns 401 if no token is present.
 *  3. Verifies the JWT using the server's secret key.
 *  4. Looks up the recruiter in the database (excluding the password field).
 *  5. Returns 401 if the recruiter is not found or is inactive.
 *  6. Attaches the recruiter document to req.recruiter for downstream use.
 *  7. Handles JsonWebTokenError and TokenExpiredError with specific messages.
 */
const protectRecruiter = async (req, res, next) => {
  let token;

  try {
    // Check for Bearer token in the Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      // Extract the token (strip the "Bearer " prefix)
      token = req.headers.authorization.split(' ')[1];
    }

    // If no token was found, respond with 401 Unauthorized
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, no token provided',
      });
    }

    // Verify the token using the JWT secret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find the recruiter by the userId encoded in the token, excluding the password
    const recruiter = await Recruiter.findById(decoded.userId).select(
      '-password'
    );

    // If no recruiter is found for the decoded userId, deny access
    if (!recruiter) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, recruiter not found',
      });
    }

    // If the recruiter account is inactive, deny access
    if (!recruiter.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, recruiter account is inactive',
      });
    }

    // Attach the authenticated recruiter to the request object
    req.recruiter = recruiter;

    // Proceed to the next middleware / route handler
    next();
  } catch (error) {
    // Handle specific JWT errors for clearer client-side feedback
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token is invalid',
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token has expired',
      });
    }

    // Generic server error fallback
    console.error('Recruiter auth middleware error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication',
    });
  }
};

module.exports = { protectRecruiter };
