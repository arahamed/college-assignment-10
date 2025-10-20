import asyncHandler from "../middlewares/asyncHandler.js";
import UserModel from "../models/user.Model.js";
import sendEmail from "../utils/sendEmail.js";
import generateToken from "../utils/create.Token.js";
import bcrypt from "bcryptjs";
import VerificationModel from "../models/verification.Model.js";



const registerUser = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name.trim() || !email.trim() || !password.trim()) {
        res.status(400);
        throw new Error("All fields are required");
    }

    const existingUser = await UserModel.findOne({ email: email?.toLowerCase().trim() });
    if (existingUser) {
        res.status(400);
        throw new Error("User with this email already exists");
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new UserModel({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
    });

    await newUser.save();
     res.status(201).json({
        message: "User registered successfully",
        user: {
            id: newUser._id,
            name: newUser.name,
            email: newUser.email,
        },
    });
});


const sendVerificationEmail = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const trimmedEmail = email?.toLowerCase().trim();
    const user = await UserModel.findOne({ email: trimmedEmail });
    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }
    const token = Math.floor(100000 + Math.random() * 900000).toString();

    const salt = await bcrypt.genSalt(10);
    const hashedToken = await bcrypt.hash(token, salt);

    await VerificationModel.deleteMany({ userId: user._id });
    
    const newVerification = new VerificationModel({
        userId: user._id,
        token: hashedToken,
    });
    await newVerification.save();

    const message = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #ffffff; background-color:#1a202c; padding: 20px; border-radius: 8px; width: 100%; max-width: 600px; margin: auto;text-align: center;">
    <h2 style="color: #63b3ed;">Hello ${user.name},</h2>
    <p>Thank you for registering with us!</p>
    <p>Your verification code is:</p>
    <div style="font-size: 24px; font-weight: bold; color: #63b3ed; margin: 10px 0;">
      ${token}
    </div>
    <p>This code will expire in <strong>5 minutes</strong>.</p>
    <p>If you did not request this, please ignore this email.</p>
    <br />
    <p style="font-size: 14px; color: #a0aec0;">— AR Team</p>
  </div>
`;
    res.json({ message: "Verification email sent successfully" });
    await sendEmail({
        to: user.email,
        subject: "Email Verification Code",
        text: `please verify you email`,
        html: message,
    });
});

const verifyEmail = asyncHandler(async (req, res) => {
    const { email, token } = req.body;

    const trimmedEmail = email?.toLowerCase().trim();
    const user = await UserModel.findOne({ email: trimmedEmail });
    if (!user) {
        res.status(404);
        throw new Error("User not found");
    }

    const verificationRecord = await VerificationModel.findOne({ userId: user._id });
    if (!verificationRecord) {
        res.status(400);
        throw new Error("No verification record found. Please request a new verification code.");
    }

    const isTokenValid = await bcrypt.compare(token, verificationRecord.token);
    if (!isTokenValid) {
        res.status(400);
        throw new Error("Invalid or expired verification code.");
    }

    user.isVerified = true;
    generateToken(res, user._id);
    const newUser = await user.save();


    await VerificationModel.deleteMany({ userId: user._id });

    res.json({ message: "Email verified successfully" , user: newUser});
}   );

export { registerUser, sendVerificationEmail , verifyEmail };