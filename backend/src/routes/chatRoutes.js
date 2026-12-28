"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const chatController_1 = require("../controllers/chatController");
const router = express_1.default.Router();
router.post('/ai', chatController_1.generateAiReply);
router.use(auth_1.protect);
// محادثات المستخدم العادي
router.get('/', chatController_1.getUserChats);
router.get('/support', (0, auth_1.authorize)('admin', 'agent'), chatController_1.getSupportChats);
router.get('/:id', chatController_1.getChat);
router.post('/', chatController_1.startChat);
router.put('/:id/close', chatController_1.closeChat);
router.put('/support/:id/accept', (0, auth_1.authorize)('admin', 'agent'), chatController_1.acceptSupportChat);
exports.default = router;
