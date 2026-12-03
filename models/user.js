const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
{
    fullName: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },

    password: {
        type: String,
        required: true,
        minlength: 6,
        select: false,
    },

    profileImageURL: {
        type: String,
        default: "/images/default.svg",
    },

},
{ timestamps: true }
);


userSchema.pre("save", async function () {
    if (this.isModified("password")) {
        this.password = await bcrypt.hash(this.password, 10);
    }
});


userSchema.methods.comparePassword = function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};


userSchema.methods.toJSON = function () {

    const obj = this.toObject();
    delete obj.password;
    return obj;

};


const User = mongoose.model("user", userSchema);

module.exports = User;