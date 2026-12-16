import dotenv from "dotenv";
// Load local development values. Production should inject environment variables
// through the hosting platform; dotenv never overrides an already-set value.
dotenv.config();
export const env = {
    nodeEnv: process.env.NODE_ENV ?? "development",
    port: Number(process.env.PORT ?? 5000),
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
    clientUrl: process.env.CLIENT_URL,
    email: process.env.EMAIL,
    emailFromName: process.env.EMAIL_FROM_NAME,
    brevoApiKey: process.env.BREVO_API_KEY,
    paystackSecretKey: process.env.PAYSTACK_SECRET_KEY,
};
//# sourceMappingURL=env.js.map