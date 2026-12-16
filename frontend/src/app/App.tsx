import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { UIVersionProvider } from "@/components/uiversion/UIVersionContext";
import NotFound from "@/pages/NotFound";

// Pages load on demand, so each design (and the admin area) only ships its own code.
const EdIndex = lazy(() => import("@/pages/editorial/Landing"));
const EdLineup = lazy(() => import("@/pages/editorial/customer/Lineup"));
const EdPinned = lazy(() => import("@/pages/editorial/customer/Pinned"));
const EdLogin = lazy(() => import("@/pages/editorial/customer/Login"));
const EdRegister = lazy(() => import("@/pages/editorial/customer/Register"));
const EdForgotPassword = lazy(() => import("@/pages/editorial/customer/ForgotPassword"));
const EdResetPassword = lazy(() => import("@/pages/editorial/customer/ResetPassword"));
const EdVerify = lazy(() => import("@/pages/editorial/customer/Verify"));
const EdAppHome = lazy(() => import("@/pages/editorial/customer/AppHome"));
const EdServices = lazy(() => import("@/pages/editorial/customer/Services"));
const EdDashboard = lazy(() => import("@/pages/editorial/customer/Dashboard"));
const EdSubs = lazy(() => import("@/pages/editorial/customer/Subs"));
const EdReadmore = lazy(() => import("@/pages/editorial/customer/Readmore"));
const EdBook = lazy(() => import("@/pages/editorial/customer/Book"));
const EdBookingHistory = lazy(() => import("@/pages/editorial/customer/BookingHistory"));
const EdPaid = lazy(() => import("@/pages/editorial/customer/Paid"));
const EdVoucher = lazy(() => import("@/pages/editorial/customer/Voucher"));
const EdVendorLogin = lazy(() => import("@/pages/editorial/vendor/VendorLogin"));
const EdVendorForgotPassword = lazy(() => import("@/pages/editorial/vendor/VendorForgotPassword"));
const EdVendorResetPassword = lazy(() => import("@/pages/editorial/vendor/VendorResetPassword"));
const EdVendorServiceRequest = lazy(() => import("@/pages/editorial/vendor/VendorServiceRequest"));
const EdVendorHome = lazy(() => import("@/pages/editorial/vendor/VendorHome"));
const EdVendorDashboard = lazy(() => import("@/pages/editorial/vendor/VendorDashboard"));
const EdVendorEarnings = lazy(() => import("@/pages/editorial/vendor/VendorEarnings"));
const EdProviderDetail = lazy(() => import("@/pages/editorial/customer/ProviderDetail"));
const Index = lazy(() => import("@/pages/modern/Landing"));
const Login = lazy(() => import("@/pages/modern/customer/Login"));
const Register = lazy(() => import("@/pages/modern/customer/Register"));
const ForgotPassword = lazy(() => import("@/pages/modern/customer/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/modern/customer/ResetPassword"));
const Verify = lazy(() => import("@/pages/modern/customer/Verify"));
const AppHome = lazy(() => import("@/pages/modern/customer/AppHome"));
const Services = lazy(() => import("@/pages/modern/customer/Services"));
const Dashboard = lazy(() => import("@/pages/modern/customer/Dashboard"));
const Subs = lazy(() => import("@/pages/modern/customer/Subs"));
const Readmore = lazy(() => import("@/pages/modern/customer/Readmore"));
const Book = lazy(() => import("@/pages/modern/customer/Book"));
const BookingHistory = lazy(() => import("@/pages/modern/customer/BookingHistory"));
const Paid = lazy(() => import("@/pages/modern/customer/Paid"));
const Voucher = lazy(() => import("@/pages/modern/customer/Voucher"));
const Lineup = lazy(() => import("@/pages/modern/customer/Lineup"));
const Pinned = lazy(() => import("@/pages/modern/customer/Pinned"));
const VendorLogin = lazy(() => import("@/pages/modern/vendor/VendorLogin"));
const VendorForgotPassword = lazy(() => import("@/pages/modern/vendor/VendorForgotPassword"));
const VendorResetPassword = lazy(() => import("@/pages/modern/vendor/VendorResetPassword"));
const VendorServiceRequest = lazy(() => import("@/pages/modern/vendor/VendorServiceRequest"));
const VendorHome = lazy(() => import("@/pages/modern/vendor/VendorHome"));
const VendorDashboard = lazy(() => import("@/pages/modern/vendor/VendorDashboard"));
const VendorEarnings = lazy(() => import("@/pages/modern/vendor/VendorEarnings"));
const ProviderDetail = lazy(() => import("@/pages/modern/customer/ProviderDetail"));
const AdminCodes = lazy(() => import("@/pages/admin/AdminCodes"));
const AdminContactMessages = lazy(() => import("@/pages/admin/AdminContactMessages"));
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminForgotPassword = lazy(() => import("@/pages/admin/AdminForgotPassword"));
const AdminHome = lazy(() => import("@/pages/admin/AdminHome"));
const AdminLogin = lazy(() => import("@/pages/admin/AdminLogin"));
const AdminProviders = lazy(() => import("@/pages/admin/AdminProviders"));
const AdminResetPassword = lazy(() => import("@/pages/admin/AdminResetPassword"));
const AdminServices = lazy(() => import("@/pages/admin/AdminServices"));
const AdminSettings = lazy(() => import("@/pages/admin/AdminSettings"));
const AdminVendorRequests = lazy(() => import("@/pages/admin/AdminVendorRequests"));

const EdAppLayout = lazy(() => import("@/components/editorial/AppLayout"));
const EdVendorLayout = lazy(() => import("@/components/editorial/VendorLayout"));
const AppLayout = lazy(() => import("@/components/modern/AppLayout"));
const VendorLayout = lazy(() => import("@/components/modern/VendorLayout"));
const AdminLayout = lazy(() => import("@/components/admin/AdminLayout"));

const queryClient = new QueryClient();

// Older Paystack transactions may still redirect to the retired /v3 callback.
const LegacyPaidRedirect = () => {
  const { search } = useLocation();
  return <Navigate to={`/app/paid${search}`} replace />;
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <UIVersionProvider>
              <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
                <Routes>
                  {/* Editorial Auth */}
                  <Route path="/editorial" element={<EdIndex />} />
                  <Route path="/editorial/login" element={<EdLogin />} />
                  <Route path="/editorial/forgot-password" element={<EdForgotPassword />} />
                  <Route path="/editorial/reset-password" element={<EdResetPassword />} />
                  <Route path="/editorial/vendor-login" element={<EdVendorLogin />} />
                  <Route
                    path="/editorial/vendor/forgot-password"
                    element={<EdVendorForgotPassword />}
                  />
                  <Route
                    path="/editorial/vendor/reset-password"
                    element={<EdVendorResetPassword />}
                  />
                  <Route
                    path="/editorial/vendor/request-listing"
                    element={<EdVendorServiceRequest />}
                  />
                  <Route
                    path="/editorial/vendor/listing-request"
                    element={<EdVendorServiceRequest />}
                  />
                  <Route path="/editorial/register" element={<EdRegister />} />

                  {/* Modern Auth */}
                  <Route path="/" element={<Index />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/vendor-login" element={<VendorLogin />} />
                  <Route path="/vendor/forgot-password" element={<VendorForgotPassword />} />
                  <Route path="/vendor/reset-password" element={<VendorResetPassword />} />
                  <Route path="/vendor/request-listing" element={<VendorServiceRequest />} />
                  <Route path="/vendor/listing-request" element={<VendorServiceRequest />} />

                  {/* Editorial App */}
                  <Route path="/editorial/app" element={<EdAppLayout />}>
                    <Route index element={<EdAppHome />} />
                    <Route path="services" element={<EdServices />} />
                    <Route path="dashboard" element={<EdDashboard />} />
                    <Route path="subs" element={<EdSubs />} />
                    <Route path="readmore/:id" element={<EdReadmore />} />
                    <Route path="book" element={<EdBook />} />
                    <Route path="bookings" element={<EdBookingHistory />} />
                    <Route
                      path="booking-history"
                      element={<Navigate to="/editorial/app/bookings" replace />}
                    />
                    <Route path="paid" element={<EdPaid />} />
                    <Route path="verify" element={<EdVerify />} />
                    <Route path="voucher" element={<EdVoucher />} />
                    <Route path="lineup" element={<EdLineup />} />
                    <Route path="pinned" element={<EdPinned />} />
                    <Route path="provider/:id" element={<EdProviderDetail />} />
                    <Route path="providers/:id" element={<EdProviderDetail />} />
                  </Route>

                  {/* Modern App */}
                  <Route path="/app" element={<AppLayout />}>
                    <Route index element={<AppHome />} />
                    <Route path="services" element={<Services />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="subs" element={<Subs />} />
                    <Route path="readmore/:id" element={<Readmore />} />
                    <Route path="book" element={<Book />} />
                    <Route path="bookings" element={<BookingHistory />} />
                    <Route
                      path="booking-history"
                      element={<Navigate to="/app/bookings" replace />}
                    />
                    <Route path="paid" element={<Paid />} />
                    <Route path="verify" element={<Verify />} />
                    <Route path="voucher" element={<Voucher />} />
                    <Route path="lineup" element={<Lineup />} />
                    <Route path="pinned" element={<Pinned />} />
                    <Route path="provider/:id" element={<ProviderDetail />} />
                    <Route path="providers/:id" element={<ProviderDetail />} />
                  </Route>

                  <Route path="/editorial/vendor" element={<EdVendorLayout />}>
                    <Route index element={<EdVendorHome />} />
                    <Route path="dashboard" element={<EdVendorDashboard />} />
                    <Route path="earnings" element={<EdVendorEarnings />} />
                  </Route>

                  <Route path="/vendor" element={<VendorLayout />}>
                    <Route index element={<VendorHome />} />
                    <Route path="dashboard" element={<VendorDashboard />} />
                    <Route path="earnings" element={<VendorEarnings />} />
                  </Route>

                  <Route path="/v3/app/paid" element={<LegacyPaidRedirect />} />

                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
                  <Route path="/admin/reset-password" element={<AdminResetPassword />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminHome />} />
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="providers" element={<AdminProviders />} />
                    <Route path="services" element={<AdminServices />} />
                    <Route path="codes" element={<AdminCodes />} />
                    <Route path="settings" element={<AdminSettings />} />
                    <Route path="messages" element={<AdminContactMessages />} />
                    <Route path="vendor-requests" element={<AdminVendorRequests />} />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </UIVersionProvider>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
