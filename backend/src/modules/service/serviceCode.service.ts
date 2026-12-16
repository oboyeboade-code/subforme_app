import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { ServiceCodeModel } from "./serviceCode.model.js";

const normalizeCode = (value: unknown, label: string): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`${label} is required`, 400);
  }
  return value.trim().toUpperCase();
};

export const serviceCodeService = {
  validateForCustomer: async (userId: string, authCode: unknown, serviceCode: unknown) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new AppError("Invalid user id", 400);
    }

    const normalizedAuthCode = normalizeCode(authCode, "Auth code");
    const normalizedServiceCode = normalizeCode(serviceCode, "Service code");
    const record = await ServiceCodeModel.findOne({
      userId,
      auth_code: normalizedAuthCode,
      serv_code: normalizedServiceCode,
    })
      .select("_id status expiresAt isVoided serviceId")
      .populate("serviceId", "_id name")
      .lean();

    if (!record) throw new AppError("Invalid service code", 404);

    const expired = Boolean(record.expiresAt && record.expiresAt.getTime() <= Date.now());
    const valid = record.status === "active" && !record.isVoided && !expired;
    const service = record.serviceId as unknown as { _id: mongoose.Types.ObjectId; name: string } | null;

    return {
      valid,
      status: expired && record.status === "active" ? "expired" : record.status,
      serviceId: service?._id?.toString() ?? null,
      serviceName: service?.name ?? null,
      expiresAt: record.expiresAt ?? null,
    };
  },
};
