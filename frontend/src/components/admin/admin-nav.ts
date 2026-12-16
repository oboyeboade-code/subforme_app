import {
  Home,
  LayoutDashboard,
  Users,
  Briefcase,
  Ticket,
  MessageSquare,
  ClipboardList,
  Settings,
} from "lucide-react";

export type AdminNavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "platform" | "support";
  hint?: string;
  end?: boolean;
};

export const ADMIN_NAV: AdminNavItem[] = [
  { to: "/admin", label: "Hub", icon: Home, group: "platform", end: true, hint: "Mission control" },
  {
    to: "/admin/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    group: "platform",
    hint: "Live metrics",
  },
  {
    to: "/admin/providers",
    label: "Providers",
    icon: Users,
    group: "platform",
    hint: "Vendor accounts",
  },
  { to: "/admin/services", label: "Services", icon: Briefcase, group: "platform", hint: "Catalog" },
  { to: "/admin/codes", label: "Codes", icon: Ticket, group: "platform", hint: "Redemptions" },
  {
    to: "/admin/messages",
    label: "Messages",
    icon: MessageSquare,
    group: "support",
    hint: "Contact inbox",
  },
  {
    to: "/admin/vendor-requests",
    label: "Petitions",
    icon: ClipboardList,
    group: "support",
    hint: "Listing requests",
  },
  {
    to: "/admin/settings",
    label: "Operations",
    icon: Settings,
    group: "support",
    hint: "Platform config",
  },
];
