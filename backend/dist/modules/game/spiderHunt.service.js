import crypto from "crypto";
import mongoose from "mongoose";
import { coinService } from "../coin/coin.service.js";
import { CoinLedgerModel } from "../coin/coin.model.js";
import { SpiderHuntModel } from "./spiderHunt.model.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import { SpiderHuntSessionModel } from "./spiderHuntSession.model.js";
const PRESETS = {
    easy: { size: 3, reward: 2 },
    medium: { size: 4, reward: 5 },
    hard: { size: 5, reward: 10 },
};
/**
 * Limits that stop the game being farmed for vouchers (1 coin buys ₦10 of
 * voucher). Tune these to the budget you want to give away per customer.
 */
export const SPIDER_HUNT_LIMITS = {
    /** Most coins one customer can cash out from the game per UTC day. */
    dailyCoinCap: 20,
    /** Most rounds one customer can play per UTC day. */
    maxRoundsPerDay: 50,
    /** Minimum gap between rounds in the same session. */
    roundCooldownMs: 1000,
    /** Largest streak bonus added to one win. */
    maxStreakBonus: 5,
};
const isDifficulty = (value) => typeof value === "string" && Object.prototype.hasOwnProperty.call(PRESETS, value);
const startOfUtcDay = () => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};
const assertSessionId = (sessionId) => {
    if (typeof sessionId !== "string" || !mongoose.Types.ObjectId.isValid(sessionId)) {
        throw new AppError("Invalid session", 400);
    }
    return sessionId;
};
/** Coins already cashed out from the game today. */
const coinsCashedOutToday = async (userId) => {
    const [row] = await CoinLedgerModel.aggregate([
        {
            $match: {
                userId: new mongoose.Types.ObjectId(userId),
                source: "game",
                createdAt: { $gte: startOfUtcDay() },
            },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    return row?.total ?? 0;
};
export const spiderHuntService = {
    startSession: async (userId, difficulty) => {
        if (!isDifficulty(difficulty))
            throw new AppError("Invalid difficulty", 400);
        // One active session per customer: starting a new one ends the old one.
        // Its unclaimed coins are forfeited, as they were before.
        await SpiderHuntSessionModel.updateMany({ userId, active: true }, { $set: { active: false } });
        const session = await SpiderHuntSessionModel.create({
            userId,
            difficulty,
            totalEarned: 0,
            streak: 0,
            rounds: 0,
            active: true,
        });
        return { sessionId: session._id };
    },
    play: async (userId, rawSessionId, rawChoice) => {
        const sessionId = assertSessionId(rawSessionId);
        const existing = await SpiderHuntSessionModel.findOne({ _id: sessionId, userId, active: true }).lean();
        if (!existing)
            throw new AppError("Invalid session", 400);
        // The difficulty comes from the session, never from the request.
        const difficulty = isDifficulty(existing.difficulty) ? existing.difficulty : "easy";
        const config = PRESETS[difficulty];
        const gridSize = config.size * config.size;
        if (typeof rawChoice !== "number" || !Number.isInteger(rawChoice) || rawChoice < 0 || rawChoice >= gridSize) {
            throw new AppError("Invalid choice", 400);
        }
        const choice = rawChoice;
        const roundsToday = await SpiderHuntModel.countDocuments({ userId, createdAt: { $gte: startOfUtcDay() } });
        if (roundsToday >= SPIDER_HUNT_LIMITS.maxRoundsPerDay) {
            throw new AppError("You've played all your rounds for today. Come back tomorrow!", 429);
        }
        // Claim the round atomically: only one request per cooldown window gets through,
        // so firing many requests at once can't play extra rounds.
        const now = new Date();
        const claimed = await SpiderHuntSessionModel.findOneAndUpdate({
            _id: sessionId,
            userId,
            active: true,
            $or: [
                { lastPlayedAt: { $exists: false } },
                { lastPlayedAt: null },
                { lastPlayedAt: { $lte: new Date(now.getTime() - SPIDER_HUNT_LIMITS.roundCooldownMs) } },
            ],
        }, { $set: { lastPlayedAt: now }, $inc: { rounds: 1 } }, { returnDocument: "after" });
        if (!claimed)
            throw new AppError("Slow down a little and try again", 429);
        const spiderIndex = crypto.randomInt(gridSize);
        const won = spiderIndex === choice;
        let reward = 0;
        if (won) {
            const streakBonus = claimed.streak >= 2 ? Math.min(claimed.streak, SPIDER_HUNT_LIMITS.maxStreakBonus) : 0;
            const remainingToday = Math.max(0, SPIDER_HUNT_LIMITS.dailyCoinCap - (await coinsCashedOutToday(userId)) - claimed.totalEarned);
            reward = Math.min(config.reward + streakBonus, remainingToday);
        }
        const updated = await SpiderHuntSessionModel.findOneAndUpdate({ _id: sessionId, userId }, won ? { $inc: { streak: 1, totalEarned: reward } } : { $set: { streak: 0 } }, { returnDocument: "after" });
        if (!updated)
            throw new AppError("Invalid session", 400);
        await SpiderHuntModel.create({
            userId,
            sessionId,
            difficulty,
            choice,
            spiderIndex,
            won,
            reward,
        });
        return {
            won,
            spiderIndex,
            reward,
            streak: updated.streak,
            totalEarned: updated.totalEarned,
            rounds: updated.rounds,
        };
    },
    cashout: async (userId, rawSessionId) => {
        const sessionId = assertSessionId(rawSessionId);
        // Close the session atomically first, so two cashouts can't both pay.
        const session = await SpiderHuntSessionModel.findOneAndUpdate({ _id: sessionId, userId, active: true }, { $set: { active: false } }, { returnDocument: "before" });
        if (!session)
            throw new AppError("Invalid session", 400);
        // Re-check the daily cap here too: it covers coins earned in parallel sessions.
        const remainingToday = Math.max(0, SPIDER_HUNT_LIMITS.dailyCoinCap - (await coinsCashedOutToday(userId)));
        const earned = Math.min(session.totalEarned, remainingToday);
        if (earned <= 0) {
            return { balance: null, coinsEarned: 0 };
        }
        try {
            const res = await coinService.addCoins(userId, earned, "game", {
                game: "spider_hunt",
                sessionId,
            });
            return { balance: res.balance, coinsEarned: earned };
        }
        catch (error) {
            // Paying failed, so reopen the session and let the customer try again.
            await SpiderHuntSessionModel.updateOne({ _id: sessionId, userId }, { $set: { active: true } });
            throw error;
        }
    },
};
//# sourceMappingURL=spiderHunt.service.js.map