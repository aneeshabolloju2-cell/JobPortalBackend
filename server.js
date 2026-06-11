const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// ==================== IMPORT ROUTES ====================
const authRoutes = require('./routes/authRoutes');
const recruiterRoutes = require('./routes/recruiterRoutes');
const jobRoutes = require('./routes/jobRoutes');

const app = express();

// ==================== VIEW ENGINE ====================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ==================== MIDDLEWARE ====================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.disable('x-powered-by');

// ==================== DATABASE CONNECTION ====================
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/jobportal')
    .then(() => console.log('✅ MongoDB Connected Successfully'))
    .catch(err => {
        console.error('❌ MongoDB Connection Error:', err.message);
        process.exit(1);
    });

// ==================== EJS PAGE ROUTES ====================

// Serve frontend pages
app.get('/login', (req, res) => {
    res.render('login');
});

app.get('/register', (req, res) => {
    res.render('register');
});

app.get('/forgot-password', (req, res) => {
    res.render('forgot-password');
});

app.get('/reset-password/:token', (req, res) => {
    res.render('reset-password', { token: req.params.token });
});

// ==================== API ROUTES ====================

// Authentication routes (users)
app.use('/api/auth', authRoutes);

// Recruiter routes
app.use('/api/recruiter', recruiterRoutes);

// Job routes
app.use('/api/jobs', jobRoutes);

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
    res.status(200).json({ 
        success: true,
        status: 'OK', 
        message: 'Job Portal server is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// ==================== ROOT ROUTE ====================
app.get('/', (req, res) => {
    res.render('index');
});

// ==================== API INDEX ROUTE ====================
app.get('/api', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Job Portal API',
        version: '1.0.0',
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login',
                forgotPassword: 'POST /api/auth/forgot-password',
                resetPassword: 'POST /api/auth/reset-password/:resetToken',
                resendResetToken: 'POST /api/auth/resend-reset-token',
                getMe: 'GET /api/auth/me (Protected)',
                logout: 'POST /api/auth/logout (Protected)',
                updateProfile: 'PUT /api/auth/update-profile (Protected)',
                changePassword: 'POST /api/auth/change-password (Protected)'
            },
            recruiter: {
                register: 'POST /api/recruiter/register',
                login: 'POST /api/recruiter/login',
                profile: 'GET /api/recruiter/profile (Protected)',
                updateProfile: 'PUT /api/recruiter/profile (Protected)',
                dashboard: 'GET /api/recruiter/dashboard (Protected)'
            },
            jobs: {
                create: 'POST /api/jobs (Protected - Recruiter)',
                getAll: 'GET /api/jobs',
                getById: 'GET /api/jobs/:id',
                update: 'PUT /api/jobs/:id (Protected - Recruiter)',
                delete: 'DELETE /api/jobs/:id (Protected - Recruiter)'
            },
            pages: {
                home: 'GET /',
                login: 'GET /login',
                register: 'GET /register',
                forgotPassword: 'GET /forgot-password',
                resetPassword: 'GET /reset-password/:token'
            }
        }
    });
});

// ==================== 404 HANDLER ====================
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        availableRoutes: [
            'GET  /login',
            'GET  /register',
            'GET  /forgot-password',
            'GET  /reset-password/:token',
            'POST /api/auth/register',
            'POST /api/auth/login',
            'POST /api/auth/forgot-password',
            'POST /api/auth/reset-password/:resetToken',
            'GET  /api/auth/me',
            'POST /api/recruiter/register',
            'POST /api/recruiter/login',
            'GET  /api/recruiter/profile',
            'GET  /api/recruiter/dashboard',
            'POST /api/jobs',
            'GET  /api/jobs',
            'GET  /api/jobs/:id',
            'PUT  /api/jobs/:id',
            'DELETE /api/jobs/:id',
            'GET  /health'
        ]
    });
});

// ==================== GLOBAL ERROR HANDLER ====================
app.use((err, req, res, next) => {
    console.error('Global Error:', err.message);
    console.error(err.stack);
    
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// ==================== START SERVER ====================
const PORT = process.env.PORT || 5001;

const server = app.listen(PORT, () => {
    console.log('\n=================================');
    console.log('🚀 Server Started Successfully');
    console.log('=================================');
    console.log(`📡 Server running on: http://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📧 Email Service: ${process.env.EMAIL_SERVICE || 'Not configured'}`);
    console.log(`🔄 MongoDB: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/jobportal'}`);
    console.log('=================================');
    console.log('📄 Pages:');
    console.log(`   Login:          http://localhost:${PORT}/login`);
    console.log(`   Register:       http://localhost:${PORT}/register`);
    console.log(`   Forgot Password: http://localhost:${PORT}/forgot-password`);
    console.log('=================================\n');
});

// ==================== GRACEFUL SHUTDOWN ====================
process.on('SIGINT', () => {
    console.log('\n⚠️  Shutting down server gracefully...');
    server.close(() => {
        console.log('✅ Server closed');
        mongoose.connection.close().then(() => {
            console.log('✅ MongoDB connection closed');
            process.exit(0);
        });
    });
});

module.exports = app;
