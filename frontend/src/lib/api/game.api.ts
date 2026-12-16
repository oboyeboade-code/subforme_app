import { ApiResponse } from "./client";
import { api } from "./client";

export type StartResponse = {
  sessionId: string;
};

export type PlayResponse = {
  won: boolean;
  spiderIndex: number;
  reward: number;
  streak: number;
  totalEarned: number;
  rounds: number;
};

export type CashoutResponse = {
  balance: number;
  coinsEarned: number;
};

export type SpiderSessionState = {
  sessionId: string;
  difficulty: "easy" | "medium" | "hard";
  lastRound?: {
    won: boolean;
    spiderIndex: number;
    reward: number;
    streak: number;
    totalEarned: number;
  };
};

export const gameApi = {
  startSpiderHunt(difficulty: string): Promise<ApiResponse<StartResponse>> {
    return api.post<StartResponse>("/api/games/spider-hunt/start", { difficulty });
  },

  playSpiderHunt(payload: {
    sessionId: string;
    choice: number;
    difficulty: string;
  }): Promise<ApiResponse<PlayResponse>> {
    return api.post<PlayResponse>("/api/games/spider-hunt/play", payload);
  },

  cashoutSpiderHunt(payload: {
    sessionId: string;
  }): Promise<ApiResponse<CashoutResponse>> {
    return api.post<CashoutResponse>("/api/games/spider-hunt/cashout", payload);
  },
};