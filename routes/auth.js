const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');

// ==============================
// CREATE UPLOADS DIRECTORY
// ==============================
const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// ==============================
// MULTER CONFIG
// ==============================
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
        cb(null, Date.now() + '-' + cleanName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) cb(null, true);
        else cb(new Error('Only images allowed'), false);
    }
});

// ==============================
// AUTH MIDDLEWARE
// ==============================
function authMiddleware(req, res, next) {
    if (req.session.userId) next();
    else res.redirect('/login');
}

// ==============================
// REGISTER (GET)
// ==============================
router.get('/register', (req, res) => {
    res.render('register', { message: null });
});

// ==============================
// REGISTER (POST)
// ==============================
router.post(
    '/register',
    upload.fields([
        { name: 'aadhaarImage', maxCount: 1 },
        { name: 'profilePic', maxCount: 1 }
    ]),
    async (req, res) => {
        try {
            const {
                name,
                username,
                aadhaarNumber,
                email,
                dob,
                age,
                address,
                liveCameraPic,
                password
            } = req.body;

            const existingUser = await User.findOne({
                $or: [{ aadhaarNumber }, { email }, { username }]
            });

            if (existingUser) {
                return res.render('register', { message: 'User already exists!' });
            }

            const passwordHash = await bcrypt.hash(password, 10);

            const user = new User({
                name,
                username,
                aadhaarNumber,
                email,
                dob: new Date(dob),
                age: parseInt(age),
                address,
                aadhaarImage: req.files?.aadhaarImage?.[0]?.path,
                profilePic: req.files?.profilePic?.[0]?.path,
                liveCameraPic,
                passwordHash
            });

            await user.save();
            res.redirect('/login');

        } catch (error) {
            console.error(error);
            res.render('register', { message: 'Registration failed' });
        }
    }
);

// ==============================
// LOGIN (GET)
// ==============================
router.get('/login', (req, res) => {
    res.render('login', { message: null });
});

// ==============================
// LOGIN (POST)
// ==============================
router.post('/login', async (req, res) => {
    try {
        const { aadhaarNumber, password } = req.body;

        const user = await User.findOne({ aadhaarNumber });
        if (!user) return res.render('login', { message: 'User not found!' });

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) return res.render('login', { message: 'Incorrect password!' });

        req.session.userId = user._id;
        res.redirect('/dashboard');

    } catch (error) {
        res.render('login', { message: 'Login failed!' });
    }
});

// ==============================
// DASHBOARD
// ==============================
router.get('/dashboard', authMiddleware, async (req, res) => {
    const user = await User.findById(req.session.userId);
    res.render('dashboard', { user });
});

// ==============================
// DOWNLOAD IMAGE (AADHAAR / PROFILE)
// ==============================
router.get('/download/image/:type', authMiddleware, async (req, res) => {
    try {
        const { type } = req.params;
        const user = await User.findById(req.session.userId);

        if (!user) return res.status(404).send('User not found');

        let filePath;
        if (type === 'aadhaar') filePath = user.aadhaarImage;
        if (type === 'profile') filePath = user.profilePic;

        if (!filePath || !fs.existsSync(filePath)) {
            return res.status(404).send('Image not found');
        }

        res.download(filePath);

    } catch (error) {
        console.error(error);
        res.status(500).send('Server error');
    }
});

// ==============================
// LOGOUT
// ==============================
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

module.exports = router;
