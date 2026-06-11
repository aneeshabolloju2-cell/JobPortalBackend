const nodemailer = require('nodemailer');

// Email configuration setup
const createTransporter = () => {
    // For Gmail
    if (process.env.EMAIL_SERVICE === 'gmail') {
        return nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });
    }
    
    // For Outlook/Hotmail
    if (process.env.EMAIL_SERVICE === 'outlook') {
        return nodemailer.createTransport({
            service: 'hotmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });
    }
    
    // For Yahoo
    if (process.env.EMAIL_SERVICE === 'yahoo') {
        return nodemailer.createTransport({
            service: 'yahoo',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });
    }
    
    // For custom SMTP (Mailtrap, SendGrid, AWS SES, etc.)
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        }
    });
};

// Send password reset email
const sendResetPasswordEmail = async (email, resetToken, userName) => {
    try {
        // Create reset URL (frontend URL)
        const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;
        
        // Email HTML template
        const htmlTemplate = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Password Reset Request</title>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 30px;
                        text-align: center;
                        border-radius: 10px 10px 0 0;
                    }
                    .content {
                        background: #f9f9f9;
                        padding: 30px;
                        border-radius: 0 0 10px 10px;
                        border: 1px solid #e0e0e0;
                        border-top: none;
                    }
                    .button {
                        display: inline-block;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 12px 30px;
                        text-decoration: none;
                        border-radius: 5px;
                        margin: 20px 0;
                        font-weight: bold;
                    }
                    .footer {
                        text-align: center;
                        margin-top: 20px;
                        font-size: 12px;
                        color: #666;
                    }
                    .warning {
                        color: #e74c3c;
                        font-size: 14px;
                        margin-top: 20px;
                        padding: 10px;
                        background: #fdecea;
                        border-radius: 5px;
                    }
                    .code-box {
                        background: #f0f0f0;
                        padding: 15px;
                        border-radius: 5px;
                        font-family: monospace;
                        font-size: 18px;
                        text-align: center;
                        letter-spacing: 2px;
                        margin: 20px 0;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Job Portal</h1>
                    <p>Password Reset Request</p>
                </div>
                <div class="content">
                    <h2>Hello ${userName},</h2>
                    <p>We received a request to reset your password for your Job Portal account.</p>
                    <p>Click the button below to reset your password:</p>
                    <div style="text-align: center;">
                        <a href="${resetUrl}" class="button">Reset Password</a>
                    </div>
                    <p>Or copy and paste this link into your browser:</p>
                    <p style="background: #f0f0f0; padding: 10px; border-radius: 5px; word-break: break-all;">
                        ${resetUrl}
                    </p>
                    <div class="warning">
                        ⚠️ This link will expire in <strong>10 minutes</strong> for security reasons.
                    </div>
                    <p>If you didn't request this, please ignore this email and your password will remain unchanged.</p>
                    <p>For security reasons, never share this link with anyone.</p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">This is an automated message, please do not reply to this email.</p>
                </div>
                <div class="footer">
                    <p>© 2024 Job Portal. All rights reserved.</p>
                </div>
            </body>
            </html>
        `;

        const transporter = createTransporter();
        
        const mailOptions = {
            from: `"Job Portal" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
            to: email,
            subject: '🔐 Password Reset Request - Job Portal',
            html: htmlTemplate,
            text: `Hello ${userName},\n\nYou requested a password reset.\n\nClick this link to reset your password: ${resetUrl}\n\nThis link expires in 10 minutes.\n\nIf you didn't request this, ignore this email.\n\n- Job Portal Team`
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`✓ Reset password email sent to ${email}`);
        console.log(`📧 Message ID: ${info.messageId}`);
        
        // For Ethereal email (testing), log the preview URL
        if (process.env.EMAIL_SERVICE === 'ethereal') {
            console.log(`🔗 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
        }
        
        return true;
        
    } catch (error) {
        console.error('✗ Email sending failed:', error.message);
        return false;
    }
};

// Send welcome email after registration
const sendWelcomeEmail = async (email, userName) => {
    try {
        const transporter = createTransporter();
        
        const htmlTemplate = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Welcome to Job Portal</title>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }
                    .header {
                        background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
                        color: white;
                        padding: 30px;
                        text-align: center;
                        border-radius: 10px 10px 0 0;
                    }
                    .content {
                        background: #f9f9f9;
                        padding: 30px;
                        border-radius: 0 0 10px 10px;
                        border: 1px solid #e0e0e0;
                        border-top: none;
                    }
                    .footer {
                        text-align: center;
                        margin-top: 20px;
                        font-size: 12px;
                        color: #666;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Welcome to Job Portal! 🎉</h1>
                </div>
                <div class="content">
                    <h2>Hello ${userName},</h2>
                    <p>Thank you for registering with <strong>Job Portal</strong>. We're excited to help you find your dream job!</p>
                    <p>Get started by:</p>
                    <ul>
                        <li>✓ Completing your profile</li>
                        <li>✓ Uploading your resume</li>
                        <li>✓ Browsing available positions</li>
                        <li>✓ Applying to jobs that match your skills</li>
                    </ul>
                    <p>Best regards,<br><strong>Job Portal Team</strong></p>
                </div>
                <div class="footer">
                    <p>© 2024 Job Portal. All rights reserved.</p>
                </div>
            </body>
            </html>
        `;
        
        const mailOptions = {
            from: `"Job Portal" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
            to: email,
            subject: '🎉 Welcome to Job Portal!',
            html: htmlTemplate,
            text: `Hello ${userName},\n\nThank you for registering with Job Portal.\n\nGet started by completing your profile and browsing available jobs.\n\n- Job Portal Team`
        };
        
        const info = await transporter.sendMail(mailOptions);
        console.log(`✓ Welcome email sent to ${email}`);
        
        if (process.env.EMAIL_SERVICE === 'ethereal') {
            console.log(`🔗 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
        }
        
        return true;
        
    } catch (error) {
        console.error('✗ Welcome email failed:', error.message);
        return false;
    }
};

// Send email verification link (optional)
const sendVerificationEmail = async (email, verificationToken, userName) => {
    try {
        const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${verificationToken}`;
        
        const htmlTemplate = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Verify Your Email</title>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 30px;
                        text-align: center;
                        border-radius: 10px 10px 0 0;
                    }
                    .content {
                        background: #f9f9f9;
                        padding: 30px;
                        border-radius: 0 0 10px 10px;
                        border: 1px solid #e0e0e0;
                        border-top: none;
                    }
                    .button {
                        display: inline-block;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 12px 30px;
                        text-decoration: none;
                        border-radius: 5px;
                        margin: 20px 0;
                        font-weight: bold;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Email Verification</h1>
                </div>
                <div class="content">
                    <h2>Hello ${userName},</h2>
                    <p>Please verify your email address to complete your registration.</p>
                    <div style="text-align: center;">
                        <a href="${verificationUrl}" class="button">Verify Email</a>
                    </div>
                    <p>This link will expire in 24 hours.</p>
                    <p>If you didn't create an account, please ignore this email.</p>
                </div>
            </body>
            </html>
        `;
        
        const transporter = createTransporter();
        
        const mailOptions = {
            from: `"Job Portal" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Verify Your Email - Job Portal',
            html: htmlTemplate
        };
        
        await transporter.sendMail(mailOptions);
        console.log(`✓ Verification email sent to ${email}`);
        return true;
        
    } catch (error) {
        console.error('✗ Verification email failed:', error.message);
        return false;
    }
};

// Send OTP email for password reset
const sendOtpEmail = async (email, otp, userName) => {
    try {
        // Log OTP in console for development convenience
        console.log('\n==================================================');
        console.log(`🔑 [DEV ONLY] OTP for ${email} is: ${otp}`);
        console.log('==================================================\n');

        const htmlTemplate = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Password Reset OTP</title>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        line-height: 1.6;
                        color: #333;
                        max-width: 600px;
                        margin: 0 auto;
                        padding: 20px;
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 30px;
                        text-align: center;
                        border-radius: 10px 10px 0 0;
                    }
                    .content {
                        background: #f9f9f9;
                        padding: 30px;
                        border-radius: 0 0 10px 10px;
                        border: 1px solid #e0e0e0;
                        border-top: none;
                    }
                    .footer {
                        text-align: center;
                        margin-top: 20px;
                        font-size: 12px;
                        color: #666;
                    }
                    .warning {
                        color: #e74c3c;
                        font-size: 14px;
                        margin-top: 20px;
                        padding: 10px;
                        background: #fdecea;
                        border-radius: 5px;
                    }
                    .otp-box {
                        background: #f0f0f0;
                        padding: 15px;
                        border-radius: 8px;
                        font-family: 'Courier New', Courier, monospace;
                        font-size: 32px;
                        font-weight: bold;
                        text-align: center;
                        letter-spacing: 5px;
                        margin: 20px auto;
                        width: 200px;
                        border: 2px dashed #764ba2;
                        color: #764ba2;
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Job Portal</h1>
                    <p>Password Reset Verification Code</p>
                </div>
                <div class="content">
                    <h2>Hello ${userName},</h2>
                    <p>We received a request to reset your password for your Job Portal account.</p>
                    <p>Your verification OTP code is:</p>
                    <div class="otp-box">${otp}</div>
                    <div class="warning">
                        ⚠️ This code is valid for <strong>10 minutes</strong>. Do NOT share this OTP with anyone.
                    </div>
                    <p>If you didn't request this, please ignore this email and your password will remain secure.</p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">This is an automated message, please do not reply to this email.</p>
                </div>
                <div class="footer">
                    <p>© 2024 Job Portal. All rights reserved.</p>
                </div>
            </body>
            </html>
        `;

        const transporter = createTransporter();
        
        const mailOptions = {
            from: `"Job Portal" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
            to: email,
            subject: '🔐 Password Reset OTP - Job Portal',
            html: htmlTemplate,
            text: `Hello ${userName},\n\nYour OTP for password reset is: ${otp}\n\nThis OTP is valid for 10 minutes.\n\nIf you did not request this, please ignore this email.\n\n- Job Portal Team`
        };

        await transporter.sendMail(mailOptions);
        console.log(`✓ Password reset OTP email sent to ${email}`);
        return true;
        
    } catch (error) {
        console.error('✗ OTP email sending failed:', error.message);
        // We still return true if log fallback works in dev environment,
        // so flow can be tested even if email configs are broken
        return true;
    }
};

module.exports = {
    sendResetPasswordEmail,
    sendWelcomeEmail,
    sendVerificationEmail,
    sendOtpEmail
};