import { env } from "../src/config/env.js";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  UserModel,
  AdminModel,
  CustomerModel,
  VendorModel,
  SuperAdminModel,
} from "../src/modules/user/user.model.js";
import { ProfileModel } from "../src/modules/user/profile.model.js";
import { NotificationModel } from "../src/modules/user/notification.model.js";
import { VendorBusinessModel } from "../src/modules/vendorBusiness/vendorBusiness.model.js";
import { ServiceModel } from "../src/modules/service/service.model.js";
import { ServiceCodeModel } from "../src/modules/service/serviceCode.model.js";
import { OrderModel } from "../src/modules/order/order.model.js";
import { PaymentModel } from "../src/modules/payment/payment.model.js";
import { BookingModel } from "../src/modules/booking/booking.model.js";
import { VoucherModel } from "../src/modules/voucher/voucher.model.js";
import { CoinLedgerModel } from "../src/modules/coin/coin.model.js";
import { SpiderHuntModel } from "../src/modules/game/spiderHunt.model.js";
import { SpiderHuntSessionModel } from "../src/modules/game/spiderHuntSession.model.js";
import { PlatformMetricModel } from "../src/modules/home/home.model.js";
import { ListingRequestModel } from "../src/modules/listingRequest/listingRequest.model.js";
import { ContactMessageModel } from "../src/modules/admin/contactMessage.model.js";
import { EmailLogModel } from "../src/modules/admin/emailLog.model.js";
import { RedemptionLogModel } from "../src/modules/admin/redemptionLog.model.js";
import { InvitationModel } from "../src/modules/auth/invitation.model.js";
import BlacklistModel from "../src/modules/auth/blacklist.model.js";

const args = new Set(process.argv.slice(2));
const isDryRun = args.has("--dry-run");
const isValidateOnly = args.has("--validate-only");
const shouldReset = args.has("--reset");
const shouldHelp = args.has("--help") || args.has("-h");

const printHelp = (): void => {
  console.log(`Usage: npm run seed -- [--reset] [--dry-run]

Options:
  --reset     Delete records from the collections managed by this seed before inserting.
  --dry-run   Print the seed plan without connecting to MongoDB or writing data.
  --validate-only  Validate every seed document against its Mongoose schema without writing data.
  --help      Show this help text.

The default mode is non-destructive and upserts deterministic seed documents by _id.`);
};

if (shouldHelp) {
  printHelp();
  process.exit(0);
}

const mongoUri = env.mongoUri;
if (!mongoUri && !isDryRun && !isValidateOnly) {
  throw new Error("MONGO_URI is required. Copy .env.example to .env or inject it in the environment.");
}

const oid = (value: string): mongoose.Types.ObjectId => new mongoose.Types.ObjectId(value);
const date = (value: string): Date => new Date(value);
const baseDate = date("2026-01-15T12:00:00.000Z");
const updatedDate = date("2026-08-20T12:00:00.000Z");

const ids = {
  superAdmin: oid("650000000000000000000001"),
  admin: oid("650000000000000000000002"),
  vendorOneUser: oid("650000000000000000000003"),
  vendorTwoUser: oid("650000000000000000000004"),
  customerOne: oid("650000000000000000000005"),
  customerTwo: oid("650000000000000000000006"),
  customerThree: oid("650000000000000000000007"),
  vendorOneBusiness: oid("650000000000000000000011"),
  vendorTwoBusiness: oid("650000000000000000000012"),
  serviceOne: oid("650000000000000000000021"),
  serviceTwo: oid("650000000000000000000022"),
  serviceThree: oid("650000000000000000000023"),
  serviceFour: oid("650000000000000000000024"),
  codeOne: oid("650000000000000000000031"),
  codeTwo: oid("650000000000000000000032"),
  codeThree: oid("650000000000000000000033"),
  codeFour: oid("650000000000000000000034"),
  orderOne: oid("650000000000000000000041"),
  orderTwo: oid("650000000000000000000042"),
  orderThree: oid("650000000000000000000043"),
  paymentOne: oid("650000000000000000000051"),
  paymentTwo: oid("650000000000000000000052"),
  paymentThree: oid("650000000000000000000053"),
  bookingOne: oid("650000000000000000000061"),
  bookingTwo: oid("650000000000000000000062"),
  bookingThree: oid("650000000000000000000063"),
  bookingFour: oid("650000000000000000000064"),
  bookingFive: oid("650000000000000000000065"),
  voucherOne: oid("650000000000000000000071"),
  voucherTwo: oid("650000000000000000000072"),
  voucherThree: oid("650000000000000000000073"),
  gameSessionOne: oid("650000000000000000000081"),
  gameSessionTwo: oid("650000000000000000000082"),
  gameSessionThree: oid("650000000000000000000083"),
  gameRoundOne: oid("650000000000000000000091"),
  gameRoundTwo: oid("650000000000000000000092"),
  gameRoundThree: oid("650000000000000000000093"),
  gameRoundFour: oid("650000000000000000000094"),
  gameRoundFive: oid("650000000000000000000095"),
  metricOne: oid("6500000000000000000000a1"),
  listingOne: oid("6500000000000000000000b1"),
  listingTwo: oid("6500000000000000000000b2"),
  listingThree: oid("6500000000000000000000b3"),
  messageOne: oid("6500000000000000000000c1"),
  messageTwo: oid("6500000000000000000000c2"),
  emailLogOne: oid("6500000000000000000000d1"),
  emailLogTwo: oid("6500000000000000000000d2"),
  emailLogThree: oid("6500000000000000000000d3"),
  emailLogFour: oid("6500000000000000000000d4"),
  redemptionOne: oid("6500000000000000000000e1"),
  invitationOne: oid("6500000000000000000000f1"),
  invitationTwo: oid("6500000000000000000000f2"),
};

const managedModels: mongoose.Model<any>[] = [
  UserModel,
  ProfileModel,
  NotificationModel,
  VendorBusinessModel,
  ServiceModel,
  ServiceCodeModel,
  OrderModel,
  PaymentModel,
  BookingModel,
  VoucherModel,
  CoinLedgerModel,
  SpiderHuntModel,
  SpiderHuntSessionModel,
  PlatformMetricModel,
  ListingRequestModel,
  ContactMessageModel,
  EmailLogModel,
  RedemptionLogModel,
  InvitationModel,
  BlacklistModel,
];

const upsert = async (model: mongoose.Model<any>, documents: Record<string, unknown>[]): Promise<void> => {
  if (documents.length === 0) return;
  await model.bulkWrite(
    documents.map((document) => ({
      replaceOne: {
        filter: { _id: document._id },
        replacement: document,
        upsert: true,
      },
    }))
  );
};

const seedPlan = {
  users: 7,
  profiles: 7,
  vendorBusinesses: 2,
  services: 4,
  serviceCodes: 4,
  orders: 3,
  payments: 3,
  bookings: 5,
  vouchers: 3,
  coinLedgerEntries: 6,
  gameSessions: 3,
  gameRounds: 5,
  platformMetrics: 1,
  listingRequests: 3,
  contactMessages: 2,
  emailLogs: 4,
  redemptionLogs: 1,
  invitations: 2,
  blacklistEntries: 1,
  notifications: 3,
};

const buildDocuments = async () => {
  const password = await bcrypt.hash("SeedPass123!", 10);
  const userBase = {
    emailVerified: true,
    lastSignInAt: updatedDate,
    createdAt: baseDate,
    updatedAt: updatedDate,
  };

  const users: Record<string, unknown>[] = [
    {
      _id: ids.superAdmin,
      ...userBase,
      email: "superadmin@subforme.local",
      password,
      role: "super-admin",
      isGodMode: true,
      canManageAdmins: true,
      canAccessFinancials: true,
      canManageSettings: true,
      canPerformBackups: true,
      managedAdmins: [ids.admin],
    },
    {
      _id: ids.admin,
      ...userBase,
      email: "admin@subforme.local",
      password,
      role: "admin",
      createdBy: ids.superAdmin,
      permissions: ["users:read", "services:write", "requests:review"],
      region: "Lagos",
      listingReviewCount: 2,
    },
    {
      _id: ids.vendorOneUser,
      ...userBase,
      email: "vendor.one@subforme.local",
      password,
      role: "vendor",
      phone: "+2348010000001",
      vendorBusinessIds: [ids.vendorOneBusiness],
      isOwner: true,
      totalRedemptions: 1,
      lastActiveAt: updatedDate,
    },
    {
      _id: ids.vendorTwoUser,
      ...userBase,
      email: "vendor.two@subforme.local",
      password,
      role: "vendor",
      phone: "+2348010000002",
      vendorBusinessIds: [ids.vendorTwoBusiness],
      isOwner: true,
      totalRedemptions: 0,
      lastActiveAt: date("2026-08-18T10:00:00.000Z"),
    },
    {
      _id: ids.customerOne,
      ...userBase,
      email: "customer.one@subforme.local",
      password,
      role: "customer",
      phone: "+2348010000011",
      wishlist: [
        { serviceId: ids.serviceTwo, name: "Premium Home Cleaning", image: "https://images.example.com/cleaning.jpg", addedAt: updatedDate },
        { serviceId: ids.serviceThree, name: "AC Maintenance", image: "https://images.example.com/ac.jpg", addedAt: baseDate },
      ],
      cartItems: [
        { serviceId: ids.serviceOne, name: "Deep Home Cleaning", image: "https://images.example.com/deep-cleaning.jpg", priceNaira: 25000, quantity: 2, addedAt: updatedDate },
        { serviceId: ids.serviceFour, name: "Office Sanitization", image: "https://images.example.com/office.jpg", priceNaira: 40000, quantity: 1, addedAt: baseDate },
      ],
      coins: 1250,
      savedVendors: [ids.vendorOneBusiness],
      totalSpentNaira: 112500,
      referralCode: "CUSTONE2026",
      preferredPaymentChannel: "card",
      subscriptions: [ids.codeOne, ids.codeTwo],
    },
    {
      _id: ids.customerTwo,
      ...userBase,
      email: "customer.two@subforme.local",
      password,
      role: "customer",
      phone: "+2348010000012",
      wishlist: [{ serviceId: ids.serviceFour, name: "Office Sanitization", image: "https://images.example.com/office.jpg", addedAt: updatedDate }],
      cartItems: [{ serviceId: ids.serviceThree, name: "AC Maintenance", image: "https://images.example.com/ac.jpg", priceNaira: 18000, quantity: 1, addedAt: updatedDate }],
      coins: 640,
      savedVendors: [ids.vendorTwoBusiness],
      totalSpentNaira: 45000,
      referralCode: "CUSTTWO2026",
      preferredPaymentChannel: "transfer",
      subscriptions: [ids.codeThree],
    },
    {
      _id: ids.customerThree,
      ...userBase,
      email: "customer.three@subforme.local",
      password,
      role: "customer",
      phone: "+2348010000013",
      wishlist: [],
      cartItems: [],
      coins: 80,
      savedVendors: [],
      totalSpentNaira: 0,
      referralCode: "CUSTTHREE26",
      preferredPaymentChannel: "ussd",
      subscriptions: [],
    },
  ];

  const profiles: Record<string, unknown>[] = [
    { _id: ids.superAdmin, email: "superadmin@subforme.local", name: "Ada Okafor", avatarUrl: "https://images.example.com/ada.jpg", bio: "Platform operations lead.", timezone: "Africa/Lagos", notificationsEnabled: true, emailReceipts: true, uiVersion: "modern", phone: "+2348010000000", subscriptionPlan: "premium", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.admin, email: "admin@subforme.local", name: "Tunde Adeyemi", avatarUrl: "https://images.example.com/tunde.jpg", bio: "Marketplace administrator.", timezone: "Africa/Lagos", notificationsEnabled: true, emailReceipts: true, uiVersion: "editorial", phone: "+2348010000009", subscriptionPlan: "premium", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.vendorOneUser, email: "vendor.one@subforme.local", name: "Chioma Services", avatarUrl: "https://images.example.com/chioma.jpg", bio: "Home and office care specialist.", timezone: "Africa/Lagos", notificationsEnabled: true, emailReceipts: true, uiVersion: "modern", phone: "+2348010000001", subscriptionPlan: "basic", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.vendorTwoUser, email: "vendor.two@subforme.local", name: "BreezePoint Repairs", avatarUrl: "https://images.example.com/breeze.jpg", bio: "Reliable appliance maintenance.", timezone: "Africa/Lagos", notificationsEnabled: false, emailReceipts: true, uiVersion: "editorial", phone: "+2348010000002", subscriptionPlan: "basic", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.customerOne, email: "customer.one@subforme.local", name: "Mariam Bello", avatarUrl: "https://images.example.com/mariam.jpg", bio: "Busy professional and repeat customer.", timezone: "Africa/Lagos", notificationsEnabled: true, emailReceipts: true, uiVersion: "modern", phone: "+2348010000011", subscriptionPlan: "premium", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.customerTwo, email: "customer.two@subforme.local", name: "Emeka Nwosu", avatarUrl: "https://images.example.com/emeka.jpg", bio: "Small business owner.", timezone: "Africa/Lagos", notificationsEnabled: true, emailReceipts: false, uiVersion: "editorial", phone: "+2348010000012", subscriptionPlan: "basic", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.customerThree, email: "customer.three@subforme.local", name: "Zainab Yusuf", avatarUrl: "https://images.example.com/zainab.jpg", bio: "New customer.", timezone: "Africa/Lagos", notificationsEnabled: true, emailReceipts: true, uiVersion: "modern", phone: "+2348010000013", subscriptionPlan: "basic", createdAt: baseDate, updatedAt: updatedDate },
  ];

  const vendorBusinesses: Record<string, unknown>[] = [
    { _id: ids.vendorOneBusiness, ownerUserId: ids.vendorOneUser, serviceIds: [ids.serviceOne, ids.serviceTwo], businessName: "Chioma Care Co.", slug: "chioma-care-co", logoUrl: "https://images.example.com/chioma-logo.jpg", description: "Trusted home and office care services.", category: "Home Services", address: "14 Admiralty Way, Lagos", contactPhone: "+2348090000001", contactEmail: "hello@chiomacare.local", operatingHours: "Mon-Sat, 08:00-18:00", bankAccountDetails: { bankName: "Seed Bank", accountNumber: "0123456789", accountName: "Chioma Care Co." }, status: "active", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.vendorTwoBusiness, ownerUserId: ids.vendorTwoUser, serviceIds: [ids.serviceThree, ids.serviceFour], businessName: "BreezePoint Repairs", slug: "breezepoint-repairs", logoUrl: "https://images.example.com/breeze-logo.jpg", description: "Appliance and facility maintenance professionals.", category: "Repairs", address: "8 Wuse Zone 4, Abuja", contactPhone: "+2348090000002", contactEmail: "support@breezepoint.local", operatingHours: "Mon-Fri, 09:00-17:00", bankAccountDetails: { bankName: "Seed Bank", accountNumber: "9876543210", accountName: "BreezePoint Repairs" }, status: "active", createdAt: baseDate, updatedAt: updatedDate },
  ];

  const services: Record<string, unknown>[] = [
    { _id: ids.serviceOne, vendorBusinessId: ids.vendorOneBusiness, name: "Deep Home Cleaning", slug: "deep-home-cleaning", description: "Full apartment deep-cleaning service.", category: "Cleaning", tags: ["home", "cleaning", "deep-clean"], image: "https://images.example.com/deep-cleaning.jpg", gallery: ["https://images.example.com/deep-cleaning-1.jpg", "https://images.example.com/deep-cleaning-2.jpg"], unitName: "visit", priceNaira: 25000, originalPriceNaira: 30000, discountValue: 5000, minQuantity: 1, maxQuantity: 5, terms: "Bookings must be made 24 hours ahead.", isActive: true, isFeatured: true, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.serviceTwo, vendorBusinessId: ids.vendorOneBusiness, name: "Premium Home Cleaning", slug: "premium-home-cleaning", description: "Premium cleaning with supplies included.", category: "Cleaning", tags: ["home", "premium"], image: "https://images.example.com/cleaning.jpg", gallery: ["https://images.example.com/cleaning-1.jpg"], unitName: "visit", priceNaira: 45000, originalPriceNaira: 50000, discountValue: 5000, minQuantity: 1, maxQuantity: 3, terms: "Service covers up to three bedrooms.", isActive: true, isFeatured: true, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.serviceThree, vendorBusinessId: ids.vendorTwoBusiness, name: "AC Maintenance", slug: "ac-maintenance", description: "Preventive maintenance for split AC units.", category: "Repairs", tags: ["ac", "maintenance", "repairs"], image: "https://images.example.com/ac.jpg", gallery: ["https://images.example.com/ac-1.jpg", "https://images.example.com/ac-2.jpg"], unitName: "unit", priceNaira: 18000, originalPriceNaira: 20000, discountValue: 2000, minQuantity: 1, maxQuantity: 10, terms: "Parts are billed separately.", isActive: true, isFeatured: false, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.serviceFour, vendorBusinessId: ids.vendorTwoBusiness, name: "Office Sanitization", slug: "office-sanitization", description: "After-hours office sanitization.", category: "Facilities", tags: ["office", "sanitization"], image: "https://images.example.com/office.jpg", gallery: ["https://images.example.com/office-1.jpg"], unitName: "floor", priceNaira: 40000, originalPriceNaira: 45000, discountValue: 5000, minQuantity: 1, maxQuantity: 20, terms: "Access must be provided to the service team.", isActive: true, isFeatured: false, createdAt: baseDate, updatedAt: updatedDate },
  ];

  const serviceCodes: Record<string, unknown>[] = [
    { _id: ids.codeOne, userId: ids.customerOne, vendorBusinessId: ids.vendorOneBusiness, serviceId: ids.serviceOne, orderId: ids.orderOne, auth_code: "AUTH0001", serv_code: "SERV0001", purchasePrice: 25000, status: "used", issuedAt: date("2026-02-01T10:00:00.000Z"), expiresAt: date("2026-08-01T10:00:00.000Z"), redeemedAt: date("2026-03-10T15:00:00.000Z"), redeemedBy: ids.vendorOneUser, isVoided: false, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.codeTwo, userId: ids.customerOne, vendorBusinessId: ids.vendorOneBusiness, serviceId: ids.serviceTwo, orderId: ids.orderOne, auth_code: "AUTH0002", serv_code: "SERV0002", purchasePrice: 45000, status: "active", issuedAt: date("2026-08-05T10:00:00.000Z"), expiresAt: date("2027-02-05T10:00:00.000Z"), isVoided: false, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.codeThree, userId: ids.customerTwo, vendorBusinessId: ids.vendorTwoBusiness, serviceId: ids.serviceThree, orderId: ids.orderTwo, auth_code: "AUTH0003", serv_code: "SERV0003", purchasePrice: 18000, status: "expired", issuedAt: date("2025-08-01T10:00:00.000Z"), expiresAt: date("2026-02-01T10:00:00.000Z"), isVoided: false, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.codeFour, userId: ids.customerTwo, vendorBusinessId: ids.vendorTwoBusiness, serviceId: ids.serviceFour, orderId: ids.orderTwo, auth_code: "AUTH0004", serv_code: "SERV0004", purchasePrice: 40000, status: "voided", issuedAt: date("2026-02-02T10:00:00.000Z"), expiresAt: date("2026-08-02T10:00:00.000Z"), isVoided: true, createdAt: baseDate, updatedAt: updatedDate },
  ];

  const orders: Record<string, unknown>[] = [
    { _id: ids.orderOne, ref: "PSK-SEED-ORDER-001", userId: ids.customerOne, bookingIds: [ids.bookingOne, ids.bookingTwo], paymentId: ids.paymentOne, currency: "NGN", subtotal: 70000, discount: 5000, total: 65000, totalPaid: 65000, status: "paid", voucherCode: "VCH-SEED0001", voucherDiscount: 5000, paidAt: date("2026-03-10T12:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.orderTwo, ref: "PSK-SEED-ORDER-002", userId: ids.customerTwo, bookingIds: [ids.bookingThree], paymentId: ids.paymentTwo, currency: "NGN", subtotal: 58000, discount: 0, total: 58000, totalPaid: 0, status: "pending", voucherCode: undefined, voucherDiscount: 0, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.orderThree, ref: "PSK-SEED-ORDER-003", userId: ids.customerThree, bookingIds: [ids.bookingFour, ids.bookingFive], paymentId: ids.paymentThree, currency: "NGN", subtotal: 40000, discount: 0, total: 40000, totalPaid: 0, status: "failed", voucherCode: undefined, voucherDiscount: 0, createdAt: baseDate, updatedAt: updatedDate },
  ];

  const payments: Record<string, unknown>[] = [
    { _id: ids.paymentOne, userId: ids.customerOne, orderId: ids.orderOne, bookingIds: [ids.bookingOne, ids.bookingTwo], transactionReference: "PSK-SEED-ORDER-001", channel: "card", status: "succeeded", errorMessage: undefined, paidAt: date("2026-03-10T12:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.paymentTwo, userId: ids.customerTwo, orderId: ids.orderTwo, bookingIds: [ids.bookingThree], transactionReference: "PSK-SEED-ORDER-002", channel: "bank_transfer", status: "pending", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.paymentThree, userId: ids.customerThree, orderId: ids.orderThree, bookingIds: [ids.bookingFour, ids.bookingFive], transactionReference: "PSK-SEED-ORDER-003", channel: "ussd", status: "failed", errorMessage: "Bank authorization timed out", createdAt: baseDate, updatedAt: updatedDate },
  ];

  const bookings: Record<string, unknown>[] = [
    { _id: ids.bookingOne, userId: ids.customerOne, vendorId: ids.vendorOneBusiness, serviceId: ids.serviceOne, orderId: ids.orderOne, serviceCodeIds: [ids.codeOne], quantity: 1, totalPriceNaira: 25000, status: "completed", bookedAt: date("2026-03-10T13:00:00.000Z"), confirmedAt: date("2026-03-10T13:30:00.000Z"), completedAt: date("2026-03-10T15:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.bookingTwo, userId: ids.customerOne, vendorId: ids.vendorOneBusiness, serviceId: ids.serviceTwo, orderId: ids.orderOne, serviceCodeIds: [ids.codeTwo], quantity: 1, totalPriceNaira: 45000, status: "confirmed", bookedAt: date("2026-08-25T10:00:00.000Z"), confirmedAt: date("2026-08-20T09:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.bookingThree, userId: ids.customerTwo, vendorId: ids.vendorTwoBusiness, serviceId: ids.serviceThree, orderId: ids.orderTwo, serviceCodeIds: [ids.codeThree], quantity: 2, totalPriceNaira: 36000, status: "pending", bookedAt: date("2026-09-01T09:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.bookingFour, userId: ids.customerThree, vendorId: ids.vendorTwoBusiness, serviceId: ids.serviceFour, orderId: ids.orderThree, serviceCodeIds: [ids.codeFour], quantity: 1, totalPriceNaira: 40000, status: "cancelled", bookedAt: date("2026-04-01T09:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.bookingFive, userId: ids.customerThree, vendorId: ids.vendorTwoBusiness, serviceId: ids.serviceThree, orderId: ids.orderThree, serviceCodeIds: [], quantity: 1, totalPriceNaira: 18000, status: "no_show", bookedAt: date("2026-04-15T09:00:00.000Z"), confirmedAt: date("2026-04-14T09:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
  ];

  const vouchers: Record<string, unknown>[] = [
    { _id: ids.voucherOne, userId: ids.customerOne, code: "VCH-SEED0001", valueNaira: 5000, type: "purchase", minOrderValue: 25000, status: "used", issuedAt: date("2026-03-01T10:00:00.000Z"), expiresAt: date("2026-04-01T10:00:00.000Z"), usedAt: date("2026-03-10T12:00:00.000Z"), buyerUserIds: [ids.customerOne], isMarketplace: false, priceInCoins: 500, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.voucherTwo, userId: ids.customerOne, code: "VCH-SEED0002", valueNaira: 10000, type: "reward", minOrderValue: 40000, status: "active", issuedAt: date("2026-08-01T10:00:00.000Z"), expiresAt: date("2026-12-31T10:00:00.000Z"), buyerUserIds: [ids.customerOne, ids.customerTwo], isMarketplace: true, priceInCoins: 1000, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.voucherThree, userId: ids.customerTwo, code: "VCH-SEED0003", valueNaira: 2500, type: "welcome", minOrderValue: 10000, status: "expired", issuedAt: date("2025-12-01T10:00:00.000Z"), expiresAt: date("2026-01-01T10:00:00.000Z"), buyerUserIds: [ids.customerTwo], isMarketplace: false, priceInCoins: 250, createdAt: baseDate, updatedAt: updatedDate },
  ];

  const coinLedgerEntries: Record<string, unknown>[] = [
    { _id: oid("650000000000000000000101"), userId: ids.customerOne, voucherId: ids.voucherOne, amount: 500, balanceAfter: 1500, source: "admin_adjustment", metadata: { reason: "Welcome credit", serviceId: ids.serviceOne }, createdAt: baseDate, updatedAt: updatedDate },
    { _id: oid("650000000000000000000102"), userId: ids.customerOne, voucherId: ids.voucherOne, amount: -500, balanceAfter: 1000, source: "purchase", metadata: { reason: "Voucher purchase", serviceId: ids.serviceTwo }, createdAt: baseDate, updatedAt: updatedDate },
    { _id: oid("650000000000000000000103"), userId: ids.customerOne, amount: 250, balanceAfter: 1250, source: "game", metadata: { gameId: ids.gameSessionOne.toString(), reason: "Spider Hunt reward" }, createdAt: baseDate, updatedAt: updatedDate },
    { _id: oid("650000000000000000000104"), userId: ids.customerTwo, amount: 1000, balanceAfter: 640, source: "payment", metadata: { paymentId: ids.paymentOne, reason: "Promotional payment coins" }, createdAt: baseDate, updatedAt: updatedDate },
    { _id: oid("650000000000000000000105"), userId: ids.customerTwo, amount: -250, balanceAfter: 390, source: "voucher", voucherId: ids.voucherThree, metadata: { reason: "Voucher redemption" }, createdAt: baseDate, updatedAt: updatedDate },
    { _id: oid("650000000000000000000106"), userId: ids.customerThree, amount: 100, balanceAfter: 80, source: "refund", metadata: { reason: "Order refund", paymentId: ids.paymentThree }, createdAt: baseDate, updatedAt: updatedDate },
  ];

  const gameSessions: Record<string, unknown>[] = [
    { _id: ids.gameSessionOne, userId: ids.customerOne, difficulty: "easy", totalEarned: 250, streak: 3, rounds: 5, active: true, lastPlayedAt: updatedDate, createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.gameSessionTwo, userId: ids.customerTwo, difficulty: "medium", totalEarned: 400, streak: 2, rounds: 4, active: false, lastPlayedAt: date("2026-08-10T16:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.gameSessionThree, userId: ids.customerThree, difficulty: "hard", totalEarned: 0, streak: 0, rounds: 1, active: true, lastPlayedAt: date("2026-08-19T16:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
  ];

  const gameRounds: Record<string, unknown>[] = [
    { _id: ids.gameRoundOne, userId: ids.customerOne, sessionId: ids.gameSessionOne, difficulty: "easy", choice: 2, spiderIndex: 4, won: true, reward: 100, createdAt: baseDate },
    { _id: ids.gameRoundTwo, userId: ids.customerOne, sessionId: ids.gameSessionOne, difficulty: "easy", choice: 1, spiderIndex: 1, won: true, reward: 50, createdAt: date("2026-08-19T16:01:00.000Z") },
    { _id: ids.gameRoundThree, userId: ids.customerTwo, sessionId: ids.gameSessionTwo, difficulty: "medium", choice: 3, spiderIndex: 2, won: true, reward: 200, createdAt: baseDate },
    { _id: ids.gameRoundFour, userId: ids.customerTwo, sessionId: ids.gameSessionTwo, difficulty: "medium", choice: 4, spiderIndex: 4, won: false, reward: 0, createdAt: date("2026-08-10T16:01:00.000Z") },
    { _id: ids.gameRoundFive, userId: ids.customerThree, sessionId: ids.gameSessionThree, difficulty: "hard", choice: 1, spiderIndex: 3, won: false, reward: 0, createdAt: date("2026-08-19T16:01:00.000Z") },
  ];

  const platformMetrics: Record<string, unknown>[] = [
    { _id: ids.metricOne, weekIdentifier: "2026-W34", topProviders: [{ id: ids.vendorOneBusiness.toString(), providerName: "Chioma Care Co.", services: ["Deep Home Cleaning", "Premium Home Cleaning"], logoUrl: "https://images.example.com/chioma-logo.jpg" }, { id: ids.vendorTwoBusiness.toString(), providerName: "BreezePoint Repairs", services: ["AC Maintenance", "Office Sanitization"], logoUrl: "https://images.example.com/breeze-logo.jpg" }], mostOrderedServices: ["Deep Home Cleaning", "Premium Home Cleaning", "AC Maintenance"], totalRevenue: 146000, activeUsersCount: 3, lastUpdatedBy: ids.admin, systemHealthStatus: "healthy", metadata: { totalBookings: 5, detailedServices: [{ id: ids.serviceOne.toString(), name: "Deep Home Cleaning", totalOrders: 2 }, { id: ids.serviceThree.toString(), name: "AC Maintenance", totalOrders: 2 }], generatedBy: "seed" }, createdAt: baseDate, updatedAt: updatedDate },
  ];

  const listingRequests: Record<string, unknown>[] = [
    { _id: ids.listingOne, userId: ids.vendorOneUser, businessName: "Chioma Care Co.", contactName: "Chioma Okafor", email: "hello@chiomacare.local", phone: "+2348090000001", website: "https://chiomacare.local", address: "14 Admiralty Way, Lagos", serviceName: "Deep Home Cleaning", category: "Cleaning", pricing: "From NGN 25,000", estCodesPerMonth: 150, operatingHours: "Mon-Sat, 08:00-18:00", description: "Residential and office cleaning.", redemptionInstructions: "Customer presents service code on arrival.", payoutMethod: "bank_transfer", payoutName: "Chioma Care Co.", bankName: "Seed Bank", accountNumber: "0123456789", mobileNumber: "+2348090000001", walletAddress: "0xseedchioma", platformFee: 10, termsAccepted: true, status: "approved", reviewedBy: ids.admin, reviewedAt: date("2026-02-10T12:00:00.000Z"), uiVersion: "modern", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.listingTwo, userId: ids.vendorTwoUser, businessName: "BreezePoint Repairs", contactName: "Ibrahim Musa", email: "support@breezepoint.local", phone: "+2348090000002", website: "https://breezepoint.local", address: "8 Wuse Zone 4, Abuja", serviceName: "AC Maintenance", category: "Repairs", pricing: "From NGN 18,000", estCodesPerMonth: 90, operatingHours: "Mon-Fri, 09:00-17:00", description: "Appliance maintenance services.", redemptionInstructions: "Verify both codes before work.", payoutMethod: "mobile_money", payoutName: "Ibrahim Musa", bankName: "Seed Bank", accountNumber: "9876543210", mobileNumber: "+2348090000002", walletAddress: "0xseedbreeze", platformFee: 12, termsAccepted: true, status: "rejected", rejectionReason: "Please provide a clearer service catalogue.", reviewedBy: ids.admin, reviewedAt: date("2026-03-01T12:00:00.000Z"), uiVersion: "editorial", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.listingThree, userId: ids.customerThree, businessName: "Zainab Events", contactName: "Zainab Yusuf", email: "zainab.events@subforme.local", phone: "+2348010000013", website: "https://zainab-events.local", address: "22 Gwarinpa, Abuja", serviceName: "Event Cleaning", category: "Cleaning", pricing: "Custom quote", estCodesPerMonth: 30, operatingHours: "By appointment", description: "Event cleanup crew.", redemptionInstructions: "Contact customer support for event details.", payoutMethod: "bank_transfer", payoutName: "Zainab Yusuf", bankName: "Seed Bank", accountNumber: "1234509876", mobileNumber: "+2348010000013", walletAddress: "0xseedzainab", platformFee: 8, termsAccepted: true, status: "pending", uiVersion: "modern", createdAt: baseDate, updatedAt: updatedDate },
  ];

  const contactMessages: Record<string, unknown>[] = [
    { _id: ids.messageOne, name: "Mariam Bello", email: "customer.one@subforme.local", subject: "Booking question", message: "Can I reschedule my confirmed service?", userId: ids.customerOne, status: "pending", ipAddress: "203.0.113.10", createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.messageTwo, name: "Emeka Nwosu", email: "customer.two@subforme.local", subject: "Voucher support", message: "My voucher was applied successfully.", userId: ids.customerTwo, status: "resolved", ipAddress: "203.0.113.11", createdAt: baseDate, updatedAt: updatedDate },
  ];

  const emailLogs: Record<string, unknown>[] = [
    { _id: ids.emailLogOne, recipient: ids.customerOne, templateName: "welcome", status: "sent", providerMessageId: "seed-msg-001", sentAt: date("2026-01-15T12:05:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.emailLogTwo, recipient: ids.customerTwo, templateName: "password-reset", status: "failed", error: "Seeded provider failure example", sentAt: date("2026-02-01T12:05:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.emailLogThree, recipient: ids.customerThree, templateName: "payment-receipt", status: "opened", providerMessageId: "seed-msg-003", sentAt: date("2026-03-10T12:05:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.emailLogFour, recipient: ids.customerOne, templateName: "booking-confirmation", status: "clicked", providerMessageId: "seed-msg-004", sentAt: date("2026-08-20T12:05:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
  ];

  const redemptionLogs: Record<string, unknown>[] = [
    { _id: ids.redemptionOne, serviceCodeId: ids.codeOne, vendorId: ids.vendorOneBusiness, ipAddress: "203.0.113.20", deviceInfo: "Seed browser", location: "Lagos", timestamp: date("2026-03-10T15:00:00.000Z"), createdAt: baseDate, updatedAt: updatedDate },
  ];

  const invitations: Record<string, unknown>[] = [
    { _id: ids.invitationOne, email: "new.admin@subforme.local", inviteToken: "seed-invite-token-admin", role: "admin", invitedBy: ids.superAdmin, isUsed: false, expiresAt: date("2026-12-31T23:59:59.000Z"), createdAt: baseDate, updatedAt: updatedDate },
    { _id: ids.invitationTwo, email: "new.vendor@subforme.local", inviteToken: "seed-invite-token-vendor", role: "vendor", invitedBy: ids.admin, isUsed: true, expiresAt: date("2026-06-30T23:59:59.000Z"), createdAt: baseDate, updatedAt: updatedDate },
  ];

  const blacklistEntries: Record<string, unknown>[] = [
    { _id: oid("6500000000000000000000a2"), token: "seed-blacklisted-jwt-token", createdAt: date("2026-08-20T12:00:00.000Z") },
  ];

  const notifications: Record<string, unknown>[] = [
    { _id: oid("6500000000000000000000a3"), userId: ids.customerOne, title: "Booking confirmed", message: "Your Premium Home Cleaning booking is confirmed.", type: "booking", link: "/app/bookings", isRead: false, createdAt: baseDate, updatedAt: updatedDate },
    { _id: oid("6500000000000000000000a4"), userId: ids.customerTwo, title: "Voucher expiring", message: "Your welcome voucher has expired.", type: "voucher", link: "/app/vouchers", isRead: true, createdAt: baseDate, updatedAt: updatedDate },
    { _id: oid("6500000000000000000000a5"), userId: ids.vendorOneUser, title: "Code redeemed", message: "A customer service code was redeemed.", type: "redemption", link: "/vendor/redeemptions", isRead: false, createdAt: baseDate, updatedAt: updatedDate },
  ];

  return { users, profiles, vendorBusinesses, services, serviceCodes, orders, payments, bookings, vouchers, coinLedgerEntries, gameSessions, gameRounds, platformMetrics, listingRequests, contactMessages, emailLogs, redemptionLogs, invitations, blacklistEntries, notifications };
};

const resetManagedCollections = async (): Promise<void> => {
  for (const model of managedModels) {
    await model.deleteMany({});
  }
};

const idKey = (value: unknown): string =>
  value instanceof mongoose.Types.ObjectId ? value.toString() : String(value);

const validateReferences = (documents: Awaited<ReturnType<typeof buildDocuments>>): void => {
  const idsFor = (items: Record<string, unknown>[]) =>
    new Set(items.map((item) => idKey(item._id)));
  const userIds = idsFor(documents.users);
  const profileIds = idsFor(documents.profiles);
  const vendorBusinessIds = idsFor(documents.vendorBusinesses);
  const serviceIds = idsFor(documents.services);
  const serviceCodeIds = idsFor(documents.serviceCodes);
  const orderIds = idsFor(documents.orders);
  const paymentIds = idsFor(documents.payments);
  const bookingIds = idsFor(documents.bookings);
  const voucherIds = idsFor(documents.vouchers);
  const gameSessionIds = idsFor(documents.gameSessions);

  const requireRef = (set: Set<string>, value: unknown, label: string): void => {
    if (value !== undefined && value !== null && !set.has(idKey(value))) {
      throw new Error(`Seed reference ${label} points to a missing record: ${idKey(value)}`);
    }
  };
  const requireRefs = (set: Set<string>, values: unknown, label: string): void => {
    if (Array.isArray(values)) values.forEach((value) => requireRef(set, value, label));
  };

  documents.users.forEach((user) => {
    requireRef(profileIds, user._id, "user -> profile");
    requireRefs(userIds, user.managedAdmins, "super-admin -> managed admin");
    requireRefs(vendorBusinessIds, user.vendorBusinessIds, "vendor -> business");
    requireRefs(vendorBusinessIds, user.savedVendors, "customer -> saved vendor");
    requireRefs(serviceCodeIds, user.subscriptions, "customer -> subscription service code");
  });
  documents.profiles.forEach((profile) => requireRef(userIds, profile._id, "profile -> user"));
  documents.vendorBusinesses.forEach((vendor) => {
    requireRef(userIds, vendor.ownerUserId, "business -> owner");
    requireRefs(serviceIds, vendor.serviceIds, "business -> service");
  });
  documents.services.forEach((service) => requireRef(vendorBusinessIds, service.vendorBusinessId, "service -> business"));
  documents.serviceCodes.forEach((code) => {
    requireRef(userIds, code.userId, "service code -> customer");
    requireRef(vendorBusinessIds, code.vendorBusinessId, "service code -> business");
    requireRef(serviceIds, code.serviceId, "service code -> service");
    requireRef(orderIds, code.orderId, "service code -> order");
    requireRef(userIds, code.redeemedBy, "service code -> redeemer");
  });
  documents.orders.forEach((order) => {
    requireRef(userIds, order.userId, "order -> customer");
    requireRef(paymentIds, order.paymentId, "order -> payment");
    requireRefs(bookingIds, order.bookingIds, "order -> booking");
    requireRef(voucherIds, documents.vouchers.find((voucher) => voucher.code === order.voucherCode)?._id, "order -> voucher");
  });
  documents.payments.forEach((payment) => {
    requireRef(userIds, payment.userId, "payment -> customer");
    requireRef(orderIds, payment.orderId, "payment -> order");
    requireRefs(bookingIds, payment.bookingIds, "payment -> booking");
  });
  documents.bookings.forEach((booking) => {
    requireRef(userIds, booking.userId, "booking -> customer");
    requireRef(vendorBusinessIds, booking.vendorId, "booking -> business");
    requireRef(serviceIds, booking.serviceId, "booking -> service");
    requireRef(orderIds, booking.orderId, "booking -> order");
    requireRefs(serviceCodeIds, booking.serviceCodeIds, "booking -> service code");
  });
  documents.vouchers.forEach((voucher) => {
    requireRef(userIds, voucher.userId, "voucher -> owner");
    requireRefs(userIds, voucher.buyerUserIds, "voucher -> buyer");
  });
  documents.coinLedgerEntries.forEach((entry) => {
    requireRef(userIds, entry.userId, "coin ledger -> user");
    requireRef(voucherIds, entry.voucherId, "coin ledger -> voucher");
    const metadata = entry.metadata as Record<string, unknown> | undefined;
    requireRef(paymentIds, metadata?.paymentId, "coin ledger -> payment");
    requireRef(serviceIds, metadata?.serviceId, "coin ledger -> service");
  });
  documents.gameSessions.forEach((session) => requireRef(userIds, session.userId, "game session -> user"));
  documents.gameRounds.forEach((round) => {
    requireRef(userIds, round.userId, "game round -> user");
    requireRef(gameSessionIds, round.sessionId, "game round -> session");
  });
  documents.platformMetrics.forEach((metric) => {
    requireRef(userIds, metric.lastUpdatedBy, "metric -> updater");
    const providers = metric.topProviders as Array<Record<string, unknown>> | undefined;
    providers?.forEach((provider) => requireRef(vendorBusinessIds, provider.id, "metric -> provider"));
    const metadata = metric.metadata as Record<string, unknown> | undefined;
    const detailed = metadata?.detailedServices as Array<Record<string, unknown>> | undefined;
    detailed?.forEach((service) => requireRef(serviceIds, service.id, "metric -> service"));
  });
  documents.listingRequests.forEach((request) => {
    requireRef(userIds, request.userId, "listing request -> user");
    requireRef(userIds, request.reviewedBy, "listing request -> reviewer");
  });
  documents.contactMessages.forEach((message) => requireRef(userIds, message.userId, "contact message -> user"));
  documents.emailLogs.forEach((log) => requireRef(userIds, log.recipient, "email log -> recipient"));
  documents.redemptionLogs.forEach((log) => {
    requireRef(serviceCodeIds, log.serviceCodeId, "redemption log -> service code");
    requireRef(vendorBusinessIds, log.vendorId, "redemption log -> business");
  });
  documents.invitations.forEach((invitation) => requireRef(userIds, invitation.invitedBy, "invitation -> inviter"));
  documents.notifications.forEach((notification) => requireRef(userIds, notification.userId, "notification -> user"));
};

const validateDocuments = async (documents: Awaited<ReturnType<typeof buildDocuments>>): Promise<void> => {
  const groups: Array<[mongoose.Model<any>, Record<string, unknown>[]]> = [
    [SuperAdminModel, documents.users.filter((user) => user.role === "super-admin")],
    [AdminModel, documents.users.filter((user) => user.role === "admin")],
    [VendorModel, documents.users.filter((user) => user.role === "vendor")],
    [CustomerModel, documents.users.filter((user) => user.role === "customer")],
    [ProfileModel, documents.profiles],
    [VendorBusinessModel, documents.vendorBusinesses],
    [ServiceModel, documents.services],
    [OrderModel, documents.orders],
    [PaymentModel, documents.payments],
    [ServiceCodeModel, documents.serviceCodes],
    [BookingModel, documents.bookings],
    [VoucherModel, documents.vouchers],
    [CoinLedgerModel, documents.coinLedgerEntries],
    [SpiderHuntSessionModel, documents.gameSessions],
    [SpiderHuntModel, documents.gameRounds],
    [PlatformMetricModel, documents.platformMetrics],
    [ListingRequestModel, documents.listingRequests],
    [ContactMessageModel, documents.contactMessages],
    [EmailLogModel, documents.emailLogs],
    [RedemptionLogModel, documents.redemptionLogs],
    [InvitationModel, documents.invitations],
    [BlacklistModel, documents.blacklistEntries],
    [NotificationModel, documents.notifications],
  ];

  for (const [model, modelDocuments] of groups) {
    for (const document of modelDocuments) {
      await new model(document).validate();
    }
  }
};

const seed = async (): Promise<void> => {
  const documents = await buildDocuments();

  if (isDryRun || isValidateOnly) {
    validateReferences(documents);
    await validateDocuments(documents);
    console.log(JSON.stringify({ mode: isValidateOnly ? "validate-only" : "dry-run", reset: shouldReset, database: mongoUri ? "configured" : "not configured", counts: seedPlan, references: "passed", validation: "passed" }, null, 2));
    return;
  }

  await mongoose.connect(mongoUri!);
  console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
  if (shouldReset) {
    console.warn("--reset supplied: clearing seed-managed collections");
    await resetManagedCollections();
  }

  // Dependencies are written in graph order. Every foreign key below points to
  // one of the deterministic records declared above.
  await upsert(SuperAdminModel, documents.users.filter((user) => user.role === "super-admin"));
  await upsert(AdminModel, documents.users.filter((user) => user.role === "admin"));
  await upsert(VendorModel, documents.users.filter((user) => user.role === "vendor"));
  await upsert(CustomerModel, documents.users.filter((user) => user.role === "customer"));
  await upsert(ProfileModel, documents.profiles);
  await upsert(VendorBusinessModel, documents.vendorBusinesses);
  await upsert(ServiceModel, documents.services);
  await upsert(OrderModel, documents.orders);
  await upsert(PaymentModel, documents.payments);
  await upsert(ServiceCodeModel, documents.serviceCodes);
  await upsert(BookingModel, documents.bookings);
  await upsert(VoucherModel, documents.vouchers);
  await upsert(CoinLedgerModel, documents.coinLedgerEntries);
  await upsert(SpiderHuntSessionModel, documents.gameSessions);
  await upsert(SpiderHuntModel, documents.gameRounds);
  await upsert(PlatformMetricModel, documents.platformMetrics);
  await upsert(ListingRequestModel, documents.listingRequests);
  await upsert(ContactMessageModel, documents.contactMessages);
  await upsert(EmailLogModel, documents.emailLogs);
  await upsert(RedemptionLogModel, documents.redemptionLogs);
  await upsert(InvitationModel, documents.invitations);
  await upsert(BlacklistModel, documents.blacklistEntries);
  await upsert(NotificationModel, documents.notifications);

  console.log(JSON.stringify({ mode: shouldReset ? "reset-and-seed" : "upsert", database: mongoose.connection.name, counts: seedPlan, credentials: { passwordForAllSeedUsers: "SeedPass123!" } }, null, 2));
};

try {
  await seed();
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
