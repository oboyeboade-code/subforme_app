// services/admin.service.ts
import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { UserModel, AdminModel } from "../user/user.model.js";
import { ProfileModel } from "../user/profile.model.js";
import { ServiceCodeModel } from "../service/serviceCode.model.js";
import { ServiceModel } from "../service/service.model.js";
import { VendorBusinessModel } from "../vendorBusiness/vendorBusiness.model.js";
import { ContactMessageModel } from "./contactMessage.model.js";
import { ListingRequestModel } from "../listingRequest/listingRequest.model.js";
import { paginateQuery, escapeRegex, } from "../../utils/pagination.js";
const slugify = (value) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const AdminService = {
    /* OVERVIEW */
    async overview() {
        const [providersCount, servicesCount, codesCount, activeProvidersCount, activeCodesCount, unreadMessagesCount, pendingRequestsCount,] = await Promise.all([
            VendorBusinessModel.countDocuments(),
            ServiceModel.countDocuments(),
            ServiceCodeModel.countDocuments(),
            VendorBusinessModel.countDocuments({
                status: "active",
            }),
            ServiceCodeModel.countDocuments({
                status: "active",
            }),
            ContactMessageModel.countDocuments({
                status: "pending",
            }),
            ListingRequestModel.countDocuments({
                status: "pending",
            }),
        ]);
        return {
            providersCount,
            servicesCount,
            codesCount,
            activeProvidersCount,
            activeCodesCount,
            unreadMessagesCount,
            pendingRequestsCount,
            systemStatus: "healthy",
        };
    },
    /* VENDORS */
    async getVendors(query) {
        const baseFilter = {};
        if (query?.status && query.status !== "all") {
            baseFilter.status = query.status;
        }
        if (query?.category && query.category !== "All" && query.category !== "all") {
            baseFilter.category = query.category;
        }
        if (query?.search && typeof query.search === "string" && query.search.trim()) {
            const regex = new RegExp(escapeRegex(query.search.trim()), "i");
            baseFilter.$or = [
                { businessName: regex },
                { address: regex },
                { contactEmail: regex },
                { category: regex },
                { contactPhone: regex },
            ];
        }
        if (query?.all === "true" || query?.paginate === "false") {
            return VendorBusinessModel.find(baseFilter)
                .sort({ createdAt: -1 })
                .lean();
        }
        const result = await paginateQuery(VendorBusinessModel, baseFilter, {
            cursor: query?.cursor,
            limit: query?.limit,
            defaultLimit: 24,
        });
        return {
            items: result.items,
            providers: result.items,
            vendors: result.items,
            pagination: result.pagination,
        };
    },
    async getVendorById(id) {
        const vendor = await VendorBusinessModel.findById(id).lean();
        const services = await ServiceModel.find({
            vendorBusinessId: id,
        }).lean();
        const serviceCodes = await ServiceCodeModel.find({
            vendorBusinessId: id,
        })
            .select("-code")
            .populate("serviceId")
            .populate("userId", "-password")
            .lean();
        return {
            vendor,
            services,
            serviceCodes,
        };
    },
    /* SERVICES */
    async getServices(query) {
        const baseFilter = {};
        if (query?.category && query.category !== "All" && query.category !== "all") {
            baseFilter.category = query.category;
        }
        if (query?.isActive !== undefined && query.isActive !== "all") {
            baseFilter.isActive = query.isActive === "true" || query.isActive === true;
        }
        if (query?.search && typeof query.search === "string" && query.search.trim()) {
            const regex = new RegExp(escapeRegex(query.search.trim()), "i");
            baseFilter.$or = [
                { name: regex },
                { description: regex },
                { category: regex },
            ];
        }
        if (query?.all === "true" || query?.paginate === "false") {
            return ServiceModel.find(baseFilter)
                .populate("vendorBusinessId")
                .sort({ createdAt: -1 })
                .lean();
        }
        const result = await paginateQuery(ServiceModel, baseFilter, {
            cursor: query?.cursor,
            limit: query?.limit,
            defaultLimit: 24,
            populate: "vendorBusinessId",
        });
        return {
            items: result.items,
            services: result.items,
            pagination: result.pagination,
        };
    },
    /* SERVICE CODES */
    async getServiceCodes(query) {
        const baseFilter = {};
        if (query?.status && query.status !== "all") {
            if (query.status === "expired") {
                baseFilter.status = { $in: ["expired", "voided"] };
            }
            else {
                baseFilter.status = query.status;
            }
        }
        if (query?.search && typeof query.search === "string" && query.search.trim()) {
            const trimmed = query.search.trim();
            const regex = new RegExp(escapeRegex(trimmed), "i");
            const orConditions = [
                { auth_code: regex },
                { serv_code: regex },
            ];
            try {
                const matchedUsers = await UserModel.find({ email: regex }).select("_id").lean();
                if (matchedUsers.length > 0) {
                    orConditions.push({ userId: { $in: matchedUsers.map((u) => u._id) } });
                }
            }
            catch {
                // fallback to code matching only
            }
            baseFilter.$or = orConditions;
        }
        if (query?.all === "true" || query?.paginate === "false") {
            return ServiceCodeModel.find(baseFilter)
                .populate("serviceId")
                .populate("userId")
                .sort({ createdAt: -1 })
                .lean();
        }
        const result = await paginateQuery(ServiceCodeModel, baseFilter, {
            cursor: query?.cursor,
            limit: query?.limit,
            defaultLimit: 40,
            populate: ["serviceId", "userId"],
        });
        return {
            items: result.items,
            codes: result.items,
            serviceCodes: result.items,
            pagination: result.pagination,
        };
    },
    /* SETTINGS */
    async settings() {
        const [providers, services, admins] = await Promise.all([
            VendorBusinessModel.find().lean(),
            ServiceModel.find()
                .populate("vendorBusinessId", "businessName")
                .lean(),
            AdminModel.find()
                .select("-password")
                .lean(),
        ]);
        return {
            providers,
            services,
            admins,
        };
    },
    /* PROVIDERS */
    async createProvider(data) {
        if (!data?.ownerUserId || !mongoose.Types.ObjectId.isValid(data.ownerUserId)) {
            throw new AppError("A valid ownerUserId is required", 400);
        }
        if (!data.businessName?.trim() || !data.category?.trim()) {
            throw new AppError("Business name and category are required", 400);
        }
        const slug = data.slug?.trim() || slugify(data.businessName);
        return VendorBusinessModel.create({
            ownerUserId: data.ownerUserId,
            businessName: data.businessName.trim(),
            slug,
            category: data.category.trim(),
            logoUrl: data.logoUrl,
            description: data.description,
            address: data.address,
            contactPhone: data.contactPhone,
            contactEmail: data.contactEmail,
            operatingHours: data.operatingHours,
            status: data.status ?? "pending",
        });
    },
    async updateProvider(id, data) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid provider id", 400);
        const provider = await VendorBusinessModel.findByIdAndUpdate(id, {
            $set: {
                businessName: data.businessName,
                category: data.category,
                logoUrl: data.logoUrl,
                description: data.description,
                address: data.address,
                contactPhone: data.contactPhone,
                contactEmail: data.contactEmail,
                operatingHours: data.operatingHours,
                status: data.status,
            },
        }, {
            returnDocument: 'after',
            runValidators: true,
        });
        if (!provider)
            throw new AppError("Provider not found", 404);
        return provider;
    },
    async deleteProvider(id) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid provider id", 400);
        const provider = await VendorBusinessModel.findByIdAndUpdate(id, { $set: { status: "suspended" } }, { returnDocument: "after", runValidators: true });
        if (!provider)
            throw new AppError("Provider not found", 404);
        return provider;
    },
    /* SERVICES */
    async createService(data) {
        if (!data?.vendorBusinessId || !mongoose.Types.ObjectId.isValid(data.vendorBusinessId)) {
            throw new AppError("A valid vendorBusinessId is required", 400);
        }
        if (!data.name?.trim() || !data.category?.trim() || data.priceNaira === undefined) {
            throw new AppError("Name, category, and price are required", 400);
        }
        const slug = data.slug?.trim() || slugify(data.name);
        return ServiceModel.create({
            vendorBusinessId: data.vendorBusinessId,
            name: data.name.trim(),
            slug,
            description: data.description,
            category: data.category.trim(),
            tags: data.tags ?? [],
            image: data.image,
            gallery: data.gallery ?? [],
            unitName: data.unitName,
            priceNaira: data.priceNaira,
            originalPriceNaira: data.originalPriceNaira,
            discountValue: data.discountValue,
            minQuantity: data.minQuantity ?? 1,
            maxQuantity: data.maxQuantity,
            terms: data.terms,
            isActive: data.isActive ?? true,
            isFeatured: data.isFeatured ?? false,
        });
    },
    async updateService(id, data) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid service id", 400);
        const service = await ServiceModel.findByIdAndUpdate(id, {
            $set: {
                name: data.name,
                description: data.description,
                category: data.category,
                tags: data.tags,
                image: data.image,
                gallery: data.gallery,
                unitName: data.unitName,
                priceNaira: data.priceNaira,
                originalPriceNaira: data.originalPriceNaira,
                discountValue: data.discountValue,
                minQuantity: data.minQuantity,
                maxQuantity: data.maxQuantity,
                terms: data.terms,
                isActive: data.isActive,
                isFeatured: data.isFeatured,
            },
        }, {
            returnDocument: 'after',
            runValidators: true,
        });
        if (!service)
            throw new AppError("Service not found", 404);
        return service;
    },
    async deleteService(id) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid service id", 400);
        const service = await ServiceModel.findByIdAndUpdate(id, { $set: { isActive: false } }, { returnDocument: "after", runValidators: true });
        if (!service)
            throw new AppError("Service not found", 404);
        return service;
    },
    /* ADMINS */
    async getAdmins(query) {
        const baseFilter = {};
        if (query?.search && typeof query.search === "string" && query.search.trim()) {
            const regex = new RegExp(escapeRegex(query.search.trim()), "i");
            baseFilter.$or = [{ email: regex }];
        }
        if (query?.all === "true" || query?.paginate === "false") {
            const admins = await AdminModel.find(baseFilter)
                .select("-password")
                .sort({ createdAt: -1 })
                .lean();
            const adminIds = admins.map((a) => a._id);
            const profiles = await ProfileModel.find({
                _id: { $in: adminIds },
            }).lean();
            return admins.map((admin) => {
                const profile = profiles.find((p) => p._id.toString() === admin._id.toString());
                return {
                    ...admin,
                    profile,
                };
            });
        }
        const result = await paginateQuery(AdminModel, baseFilter, {
            cursor: query?.cursor,
            limit: query?.limit,
            defaultLimit: 50,
            select: "-password",
        });
        const adminIds = result.items.map((a) => a._id);
        const profiles = await ProfileModel.find({
            _id: { $in: adminIds },
        }).lean();
        const items = result.items.map((admin) => {
            const profile = profiles.find((p) => p._id.toString() === admin._id.toString());
            return {
                ...admin,
                profile,
            };
        });
        return {
            items,
            admins: items,
            pagination: result.pagination,
        };
    },
    async createAdmin(data) {
        if (!data?.email?.trim() || !data?.password) {
            throw new AppError("Email and password are required", 400);
        }
        const email = data.email.trim().toLowerCase();
        const existing = await AdminModel.findOne({ email });
        if (existing)
            throw new AppError("An account with this email already exists", 409);
        const admin = await AdminModel.create({
            email,
            password: data.password,
            role: "admin",
            emailVerified: true,
            phone: data.phone ?? null,
        });
        if (data.name?.trim()) {
            await ProfileModel.create({
                _id: admin._id,
                email: admin.email,
                name: data.name.trim(),
            });
        }
        return {
            id: admin._id,
            email: admin.email,
            role: admin.role,
        };
    },
    async updateAdmin(id, data) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid admin id", 400);
        if (data.name?.trim()) {
            await ProfileModel.findByIdAndUpdate(id, { $set: { name: data.name.trim() } }, { upsert: true });
        }
        return { id, updated: true };
    },
    async deleteAdmin(id) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid admin id", 400);
        await Promise.all([
            AdminModel.findByIdAndDelete(id),
            ProfileModel.findByIdAndDelete(id),
        ]);
    },
    /* CONTACT MESSAGES */
    async getContactMessages(query) {
        const baseFilter = {};
        if (query?.status && query.status !== "all") {
            const normStatus = query.status === "unread"
                ? "pending"
                : query.status === "read"
                    ? "resolved"
                    : query.status;
            baseFilter.status = normStatus;
        }
        if (query?.search && typeof query.search === "string" && query.search.trim()) {
            const regex = new RegExp(escapeRegex(query.search.trim()), "i");
            baseFilter.$or = [
                { name: regex },
                { email: regex },
                { subject: regex },
                { message: regex },
            ];
        }
        if (query?.all === "true" || query?.paginate === "false") {
            return ContactMessageModel.find(baseFilter).sort({ createdAt: -1 }).lean();
        }
        const result = await paginateQuery(ContactMessageModel, baseFilter, {
            cursor: query?.cursor,
            limit: query?.limit,
            defaultLimit: 30,
        });
        return {
            items: result.items,
            messages: result.items,
            contactMessages: result.items,
            pagination: result.pagination,
        };
    },
    async updateContactMessage(id, data) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid contact message id", 400);
        if (!["pending", "resolved", "archived"].includes(data.status)) {
            throw new AppError("Invalid contact message status", 400);
        }
        const message = await ContactMessageModel.findByIdAndUpdate(id, { $set: { status: data.status } }, { returnDocument: "after", runValidators: true }).lean();
        if (!message)
            throw new AppError("Contact message not found", 404);
        return message;
    },
    /* LISTING REQUESTS */
    async getListingRequests(query) {
        const baseFilter = {};
        if (query?.status && query.status !== "all") {
            baseFilter.status = query.status;
        }
        if (query?.category && query.category !== "all" && query.category !== "All") {
            baseFilter.category = query.category;
        }
        if (query?.search && typeof query.search === "string" && query.search.trim()) {
            const regex = new RegExp(escapeRegex(query.search.trim()), "i");
            baseFilter.$or = [
                { businessName: regex },
                { contactName: regex },
                { email: regex },
                { phone: regex },
                { serviceName: regex },
                { category: regex },
            ];
        }
        if (query?.all === "true" || query?.paginate === "false") {
            return ListingRequestModel.find(baseFilter)
                .populate("userId", "email role")
                .sort({ createdAt: -1 })
                .lean();
        }
        const result = await paginateQuery(ListingRequestModel, baseFilter, {
            cursor: query?.cursor,
            limit: query?.limit,
            defaultLimit: 30,
            populate: { path: "userId", select: "email role" },
        });
        return {
            items: result.items,
            requests: result.items,
            listingRequests: result.items,
            pagination: result.pagination,
        };
    },
    async reviewListingRequest(id, status, reviewerId, rejectionReason) {
        if (!mongoose.Types.ObjectId.isValid(id))
            throw new AppError("Invalid request id", 400);
        const existing = await ListingRequestModel.findById(id);
        if (!existing)
            throw new AppError("Listing request not found", 404);
        if (existing.status !== "pending") {
            throw new AppError("This request has already been reviewed", 400);
        }
        existing.status = status;
        existing.reviewedBy = new mongoose.Types.ObjectId(reviewerId);
        existing.reviewedAt = new Date();
        if (status === "rejected" && rejectionReason) {
            existing.rejectionReason = rejectionReason;
        }
        await existing.save();
        if (status === "approved") {
            const slug = slugify(existing.businessName);
            const uniqueSlug = `${slug}-${Date.now().toString(36)}`;
            const vendor = await VendorBusinessModel.create({
                ownerUserId: existing.userId,
                businessName: existing.businessName,
                slug: uniqueSlug,
                category: existing.category,
                description: existing.description,
                address: existing.address,
                contactPhone: existing.phone,
                contactEmail: existing.email,
                operatingHours: existing.operatingHours,
                status: "active",
            });
            const serviceSlug = slugify(existing.serviceName);
            const service = await ServiceModel.create({
                vendorBusinessId: vendor._id,
                name: existing.serviceName,
                slug: `${serviceSlug}-${Date.now().toString(36)}`,
                category: existing.category,
                description: existing.description,
                priceNaira: parseInt(existing.pricing) || 0,
                isActive: true,
            });
            await VendorBusinessModel.findByIdAndUpdate(vendor._id, {
                $push: { serviceIds: service._id },
            });
        }
        return existing;
    },
    /* CODES REFRESH (generate codes for active services that have none) */
    async refreshCodes() {
        const services = await ServiceModel.find({ isActive: true }).lean();
        let created = 0;
        for (const service of services) {
            const count = await ServiceCodeModel.countDocuments({
                serviceId: service._id,
                status: "active",
            });
            if (count === 0) {
                const rand = () => Math.random().toString(36).substring(2, 6).toUpperCase();
                await ServiceCodeModel.create({
                    userId: service.vendorBusinessId,
                    vendorBusinessId: service.vendorBusinessId,
                    serviceId: service._id,
                    auth_code: `${rand()}${rand()}`,
                    serv_code: `${rand()}${rand()}`,
                    status: "active",
                    issuedAt: new Date(),
                    isVoided: false,
                });
                created += 1;
            }
        }
        return { created };
    },
};
//# sourceMappingURL=admin.service.js.map