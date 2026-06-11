const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendResetPasswordEmail, sendWelcomeEmail, sendOtpEmail } = require('../config/mailConfig');

// Helper: Generate JWT Token
const generateToken = (userId, email, role) => {
    return jwt.sign(
        { userId, email, role },
        process.env.JWT_SECRET || 'your_jwt_secret_key',
        { expiresIn: '7d' }
    );
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
    try {
        const { fullName, email, password, phoneNumber, role } = req.body;

        // Check required fields
        if (!fullName || !email || !password || !phoneNumber) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields: fullName, email, password, phoneNumber'
            });
        }

        // Validate password length
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        // Check if user exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(409).json({
                success: false,
                message: 'Email already registered. Please login.'
            });
        }

        // Create user
        const user = await User.create({
            fullName,
            email,
            password,
            phoneNumber,
            role: role || 'jobseeker'
        });

        // Send welcome email (don't fail registration if email fails)
        try {
            await sendWelcomeEmail(user.email, user.fullName.split(' ')[0]);
        } catch (emailError) {
            console.log('Welcome email not sent, but user registered successfully');
        }

        // Generate token
        const token = generateToken(user._id, user.email, user.role);

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            data: {
                user: {
                    id: user._id,
                    fullName: user.fullName,
                    email: user.email,
                    phoneNumber: user.phoneNumber,
                    role: user.role
                },
                token
            }
        });

    } catch (error) {
        console.error('Register error:', error);
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server error during registration'
        });
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password'
            });
        }

        // Find user with password field
        const user = await User.findOne({ email }).select('+password');
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check if account is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated. Please contact support.'
            });
        }

        // Verify password
        const isMatch = await user.comparePassword(password);
        
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Update last login
        user.lastLogin = Date.now();
        await user.save();

        // Generate token
        const token = generateToken(user._id, user.email, user.role);

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user._id,
                    fullName: user.fullName,
                    email: user.email,
                    phoneNumber: user.phoneNumber,
                    role: user.role
                },
                token
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during login'
        });
    }
};

// @desc    Forgot password - Send reset token via email
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email address'
            });
        }

        // Find user
        const user = await User.findOne({ email });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No account found with this email address'
            });
        }

        // Generate reset token
        const resetToken = user.getResetPasswordToken();
        
        // Generate a 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
        
        user.resetPasswordOTP = hashedOtp;
        user.resetPasswordOTPExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
        
        await user.save({ validateBeforeSave: false });

        // Send email with reset OTP using mailConfig
        const emailSent = await sendOtpEmail(
            user.email, 
            otp, 
            user.fullName.split(' ')[0]
        );

        if (!emailSent) {
            // Reset the token and OTP fields if sending fails
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            user.resetPasswordOTP = undefined;
            user.resetPasswordOTPExpire = undefined;
            await user.save({ validateBeforeSave: false });
            
            return res.status(500).json({
                success: false,
                message: 'Failed to send reset OTP. Please try again later.'
            });
        }

        res.status(200).json({
            success: true,
            message: `Verification code (OTP) sent to ${email}. Please check your inbox.`
        });

    } catch (error) {
        console.error('Forgot password error:', error);
        
        res.status(500).json({
            success: false,
            message: 'Error processing request. Please try again.'
        });
    }
};

// @desc    Reset password using token
// @route   PUT /api/auth/reset-password/:resetToken
// @access  Public
exports.resetPassword = async (req, res) => {
    try {
        const { resetToken } = req.params;
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide new password'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        // Hash the token from URL
        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Find user with valid token
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpire: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token. Please request a new one.'
            });
        }

        // Update password
        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();

        // Generate new JWT token for auto-login
        const jwtToken = generateToken(user._id, user.email, user.role);

        res.status(200).json({
            success: true,
            message: 'Password reset successful. You can now login with your new password.',
            data: {
                token: jwtToken
            }
        });

    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error resetting password. Please try again.'
        });
    }
};

// @desc    Reset password using OTP
// @route   POST /api/auth/reset-password-otp
// @access  Public
exports.resetPasswordOtp = async (req, res) => {
    try {
        const { email, otp, password } = req.body;

        if (!email || !otp || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email, OTP verification code, and new password'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        // Find user by email
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No account found with this email address'
            });
        }

        // Hash the incoming OTP to match stored hash
        const hashedOtp = crypto
            .createHash('sha256')
            .update(otp)
            .digest('hex');

        // Check if OTP matches and is not expired
        const isOtpValid = user.resetPasswordOTP === hashedOtp;
        const isOtpNotExpired = user.resetPasswordOTPExpire && user.resetPasswordOTPExpire > Date.now();

        if (!isOtpValid || !isOtpNotExpired) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired OTP verification code. Please request a new one.'
            });
        }

        // Update password and clear OTP/Reset fields
        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        user.resetPasswordOTP = undefined;
        user.resetPasswordOTPExpire = undefined;
        await user.save();

        // Generate new JWT token for auto-login
        const jwtToken = generateToken(user._id, user.email, user.role);

        res.status(200).json({
            success: true,
            message: 'Password reset successful. You can now login with your new password.',
            data: {
                token: jwtToken
            }
        });

    } catch (error) {
        console.error('Reset password OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Error resetting password. Please try again.'
        });
    }
};

// @desc    Resend reset token (if expired)
// @route   POST /api/auth/resend-reset-token
// @access  Public
exports.resendResetToken = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email address'
            });
        }

        const user = await User.findOne({ email });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No account found with this email'
            });
        }

        // Generate new token
        const resetToken = user.getResetPasswordToken();
        await user.save({ validateBeforeSave: false });

        // Send new email
        const emailSent = await sendResetPasswordEmail(
            user.email,
            resetToken,
            user.fullName.split(' ')[0]
        );

        if (!emailSent) {
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            await user.save({ validateBeforeSave: false });
            
            return res.status(500).json({
                success: false,
                message: 'Failed to send email. Please try again.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'New reset link sent to your email. Expires in 10 minutes.'
        });

    } catch (error) {
        console.error('Resend error:', error);
        res.status(500).json({
            success: false,
            message: 'Error sending reset link'
        });
    }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        
        res.status(200).json({
            success: true,
            data: { user }
        });
        
    } catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user data'
        });
    }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            message: 'Logout successful. Please remove token from client.'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error during logout'
        });
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/update-profile
// @access  Private
exports.updateProfile = async (req, res) => {
    try {
        const allowedUpdates = ['fullName', 'phoneNumber'];
        const updates = Object.keys(req.body);
        
        const isValidUpdate = updates.every(update => allowedUpdates.includes(update));
        
        if (!isValidUpdate) {
            return res.status(400).json({
                success: false,
                message: 'Invalid update fields. Allowed: fullName, phoneNumber'
            });
        }

        // Update user
        updates.forEach(update => {
            req.user[update] = req.body[update];
        });

        await req.user.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: { 
                user: {
                    id: req.user._id,
                    fullName: req.user.fullName,
                    email: req.user.email,
                    phoneNumber: req.user.phoneNumber,
                    role: req.user.role
                }
            }
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating profile'
        });
    }
};

// @desc    Change password (when logged in)
// @route   POST /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Please provide current and new password'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 6 characters long'
            });
        }

        // Get user with password
        const user = await User.findById(req.user._id).select('+password');
        
        // Verify current password
        const isMatch = await user.comparePassword(currentPassword);
        
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Update password
        user.password = newPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error changing password'
        });
    }
};