"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateBookingStatus = exports.getAllBookings = exports.deleteReview = exports.getAllReviews = exports.deletePlace = exports.updatePlace = exports.createPlace = exports.getAllPlaces = exports.deleteUser = exports.updateUser = exports.getAllUsers = void 0;
const User_mongo_1 = __importDefault(require("../models/User.mongo"));
const Place_mongo_1 = __importDefault(require("../models/Place.mongo"));
const Booking_mongo_1 = __importDefault(require("../models/Booking.mongo"));
const Review_mongo_1 = __importDefault(require("../models/Review.mongo"));
// --- User Management ---
const getAllUsers = async (req, res) => {
    try {
        const users = await User_mongo_1.default.find().select('-password');
        res.json({ success: true, data: users });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.getAllUsers = getAllUsers;
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User_mongo_1.default.findByIdAndUpdate(id, req.body, { new: true }).select('-password');
        if (!user)
            return res.status(404).json({ success: false, message: 'User not found' });
        res.json({ success: true, data: user });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.updateUser = updateUser;
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User_mongo_1.default.findByIdAndDelete(id);
        if (!user)
            return res.status(404).json({ success: false, message: 'User not found' });
        res.json({ success: true, message: 'User deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.deleteUser = deleteUser;
// --- Place Management ---
const getAllPlaces = async (req, res) => {
    try {
        console.log('@@@ [admin] Fetching all places...');
        const places = await Place_mongo_1.default.find();
        console.log(`@@@ [admin] Found ${places.length} places`);
        res.json({ success: true, data: places });
    }
    catch (error) {
        console.error('@@@ [admin] Error fetching places:', error.message);
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.getAllPlaces = getAllPlaces;
const createPlace = async (req, res) => {
    try {
        const place = await Place_mongo_1.default.create(req.body);
        res.status(201).json({ success: true, data: place });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.createPlace = createPlace;
const updatePlace = async (req, res) => {
    try {
        const { id } = req.params;
        const place = await Place_mongo_1.default.findByIdAndUpdate(id, req.body, { new: true });
        if (!place)
            return res.status(404).json({ success: false, message: 'Place not found' });
        res.json({ success: true, data: place });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.updatePlace = updatePlace;
const deletePlace = async (req, res) => {
    try {
        const { id } = req.params;
        const place = await Place_mongo_1.default.findByIdAndDelete(id);
        if (!place)
            return res.status(404).json({ success: false, message: 'Place not found' });
        res.json({ success: true, message: 'Place deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.deletePlace = deletePlace;
// --- Review Management ---
const getAllReviews = async (req, res) => {
    try {
        const reviews = await Review_mongo_1.default.find().populate('userId', 'firstName lastName email').populate('placeId', 'nameAr nameEn');
        res.json({ success: true, data: reviews });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.getAllReviews = getAllReviews;
const deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        const review = await Review_mongo_1.default.findByIdAndDelete(id);
        if (!review)
            return res.status(404).json({ success: false, message: 'Review not found' });
        res.json({ success: true, message: 'Review deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.deleteReview = deleteReview;
// --- Booking Management ---
const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking_mongo_1.default.find().populate('userId', 'firstName lastName email').populate('placeId', 'nameAr nameEn');
        res.json({ success: true, data: bookings });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.getAllBookings = getAllBookings;
const updateBookingStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const booking = await Booking_mongo_1.default.findByIdAndUpdate(id, { status }, { new: true });
        if (!booking)
            return res.status(404).json({ success: false, message: 'Booking not found' });
        res.json({ success: true, data: booking });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.updateBookingStatus = updateBookingStatus;
