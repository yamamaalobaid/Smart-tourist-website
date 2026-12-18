"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const bookingController_1 = require("../controllers/bookingController");
const router = express_1.default.Router();
router.use(auth_1.protect);
router.get('/', bookingController_1.getUserBookings);
router.get('/:id', bookingController_1.getBookingById);
router.post('/', bookingController_1.createBooking);
router.put('/:id/cancel', bookingController_1.cancelBooking);
exports.default = router;
