"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
const User_mongo_1 = __importDefault(require("../models/User.mongo"));
dotenv_1.default.config();
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/damascus_tour_guide';
const promoteUser = async (email) => {
    try {
        await mongoose_1.default.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB');
        const result = await User_mongo_1.default.findOneAndUpdate({ email }, { role: 'admin' }, { new: true });
        if (result) {
            console.log(`✅ User ${email} promoted to admin successfully!`);
            console.log('User details:', result);
        }
        else {
            console.log(`❌ User with email ${email} not found.`);
        }
    }
    catch (error) {
        console.error('❌ Error promoting user:', error);
    }
    finally {
        await mongoose_1.default.connection.close();
    }
};
const email = process.argv[2];
if (!email) {
    console.log('Usage: npx ts-node promote-admin.ts <email>');
    process.exit(1);
}
promoteUser(email);
