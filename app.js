const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const session = require('express-session');
const dotenv = require('dotenv');

// Load dotenv FIRST (before any other requires that use env vars)
dotenv.config();

// Debug: Verify env vars loaded
console.log('MONGO_URI loaded:', !!process.env.MONGO_URI);
console.log('SESSION_SECRET loaded:', !!process.env.SESSION_SECRET);

const app = express();

// Middleware (session AFTER app setup)
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');

// Session AFTER env vars confirmed
app.use(session({
    secret: process.env.SESSION_SECRET || 'fallback_secret',
    resave: false,
    saveUninitialized: true
}));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000
})
.then(() => console.log('✅ MongoDB connected successfully!'))
.catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
});

// Routes
const authRoutes = require('./routes/auth');
app.use('/', authRoutes);

// Redirect root to register
app.get('/', (req, res) => res.redirect('/register'));

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
