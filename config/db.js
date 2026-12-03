const mongoose = require("mongoose");
const User = require("../models/user");

async function connectDb() {
    try {
        await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    } catch (error) {
        if (error.code === 18 || error.codeName === "AuthenticationFailed" || /^bad auth\b/i.test(error.message)) {
            throw new Error("MongoDB rejected MONGO_URI credentials. Check the database user, password encoding, and authentication database.", { cause: error });
        }
        throw error;
    }
    await User.init();
    console.log("MongoDB connected");
}

module.exports = connectDb;
