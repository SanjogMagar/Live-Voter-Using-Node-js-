const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    aadhaarNumber: { type: String, required: true, unique: true },
    username: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    dob: { type: Date, required: true },
    age: { type: Number, required: true },
    address: { type: String, required: true },
    aadhaarImage: { type: String },
    profilePic: { type: String },
    liveCameraPic: { type: String },
    passwordHash: { type: String, required: true },
    isVerified: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
