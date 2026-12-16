/** Types for admin-only fixtures and screens. */

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
};

export type AdminAccount = {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Regional Admin";
  country: string;
  state: string;
};

export type VendorProfile = {
  name: string;
  tagline: string;
  category: string;
  location: string;
  joined: string;
  rating: number;
  totalRedemptions: number;
};
