"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const businessController_1 = require("../controllers/businessController");
const router = express_1.default.Router();
router.use(auth_1.protect, (0, auth_1.authorize)('business_owner'));
router.get('/', businessController_1.getOwnBusiness);
router.post('/', businessController_1.registerBusiness);
router.patch('/profile', businessController_1.updateOwnBusiness);
router.get('/bookings', businessController_1.getOwnBookings);
router.patch('/bookings/:id', businessController_1.updateOwnBooking);
exports.default = router;
