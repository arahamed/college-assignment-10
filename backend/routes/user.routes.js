import express from "express";
import { registerUser, sendVerificationEmail, verifyEmail } from "../controllers/user.Controllers.js";


const userRoutes = express.Router();

userRoutes.route("/").post(registerUser);
userRoutes.post("/send-verification-email", sendVerificationEmail);
userRoutes.post("/verify-email", verifyEmail);



export default userRoutes;