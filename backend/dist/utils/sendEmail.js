/**
 * Sends transactional email through Brevo's HTTP API (HTTPS, port 443).
 * Render's free web services block outbound SMTP ports, so Gmail/nodemailer
 * can't be used there.
 *
 * Env:
 *   BREVO_API_KEY  – Brevo → SMTP & API → API keys
 *   EMAIL          – verified sender address in Brevo (Senders, domains & dedicated IPs)
 *   EMAIL_FROM_NAME (optional) – display name, defaults to "Subforme"
 */
const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const SEND_TIMEOUT_MS = 10_000;
export const sendEmail = async ({ to, subject, html, text }) => {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.EMAIL;
    if (!apiKey || !senderEmail) {
        throw new Error("Email is not configured: BREVO_API_KEY and EMAIL are required");
    }
    const res = await fetch(BREVO_ENDPOINT, {
        method: "POST",
        headers: {
            "api-key": apiKey,
            "content-type": "application/json",
            accept: "application/json",
        },
        body: JSON.stringify({
            sender: { email: senderEmail, name: process.env.EMAIL_FROM_NAME || "Subforme" },
            to: [{ email: to }],
            subject,
            htmlContent: html,
            ...(text && { textContent: text }),
        }),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error(`Brevo send failed (${res.status}): ${detail.slice(0, 300)}`);
    }
};
//# sourceMappingURL=sendEmail.js.map