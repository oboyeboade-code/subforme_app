import { ApiResponse } from "./client";
import { api } from "./client";

export type Profile = {
  _id: string;

  email: string;
  name: string;

  avatarUrl?: string;
  bio?: string;
  timezone?: string;

  notificationsEnabled: boolean;
  emailReceipts: boolean;

  uiVersion: "editorial" | "modern";

  phone?: string;
  subscriptionPlan?: "basic" | "premium";

  createdAt: string;
  updatedAt: string;
};

export const userApi = {
  updateProfile(data: Partial<Profile>): Promise<ApiResponse<Profile>> {
    return api.patch<Profile>("/api/profile", data);
  },

  getProfile(): Promise<ApiResponse<Profile>> {
    return api.get<Profile>("/api/profile");
  },
};
