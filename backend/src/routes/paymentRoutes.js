"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const paymentController_1 = require("../controllers/paymentController");
const router = express_1.default.Router();
router.use(auth_1.protect);
router.post('/create-session', paymentController_1.createPaymentSession);
router.get('/booking/:bookingId', paymentController_1.getPaymentDetails);
exports.default = router;
