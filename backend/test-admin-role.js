"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const User_mongo_1 = __importDefault(require("./src/models/User.mongo"));
const dotenv_1 = __importDefault(require("dotenv"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
dotenv_1.default.config();
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/damascus_tour_guide';
async function test() {
    try {
        await mongoose_1.default.connect(MONGO_URI);
        const user = await User_mongo_1.default.findOne({ email: 'admin@damascus.com' });
        if (user) {
            console.log('User found:', {
                email: user.email,
                role: user.role,
                passwordHash: user.password
            });
            const isMatch = await bcryptjs_1.default.compare('password123', user.password);
            console.log('Password match ("password123"):', isMatch);
        }
        else {
            console.log('User not found');
        }
    }
    catch (err) {
        console.error(err);
    }
    finally {
        await mongoose_1.default.connection.close();
    }
}
test();
