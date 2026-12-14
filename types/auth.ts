import type { RestaurantCapabilities, RestaurantKind, RestaurantTier } from "./restaurant";

export type Role =
  | "CUSTOMER"
  | "RESTAURANT_OWNER"
  | "RESTAURANT_MANAGER"
  | "RESTAURANT_STAFF"
  | "RIDER"
  | "CORPORATE_ADMIN"
  | "CORPORATE_EMPLOYEE"
  | "FOODAILO_ADMIN"
  | "SUPER_ADMIN";

export interface RoleDefinition {
  role: Role;
  label: string;
  description: string;
}

export const ROLES: RoleDefinition[] = [
  { role: "CUSTOMER", label: "Customer", description: "Order food, track deliveries, earn points." },
  { role: "RESTAURANT_OWNER", label: "Restaurant Owner", description: "Run your whole restaurant from one dashboard." },
  { role: "RESTAURANT_MANAGER", label: "Restaurant Manager", description: "Manage daily operations for a branch." },
  { role: "RESTAURANT_STAFF", label: "Restaurant Staff", description: "Handle orders, kitchen line and stock." },
  { role: "RIDER", label: "Delivery Partner", description: "Deliver orders and earn on your schedule." },
  { role: "CORPORATE_ADMIN", label: "Corporate Admin", description: "Manage company food budgets and orders." },
  { role: "CORPORATE_EMPLOYEE", label: "Corporate Employee", description: "Order meals within your company policy." },
  { role: "FOODAILO_ADMIN", label: "Foodailo Admin", description: "Operate the Foodailo ecosystem." },
  { role: "SUPER_ADMIN", label: "Super Admin", description: "Full system control incl. permissions." },
];

export interface User {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: Role;
  avatarColor: string;
  active: boolean;
  createdAt: string;
  /** Restaurant tenant binding for restaurant team members (managers, staff). */
  restaurantId?: string | null;
  /** Branch binding for staff assigned to a specific branch. */
  branchId?: string | null;
  /** Groups this user belongs to (group owners see all group restaurants). */
  groupId?: string | null;
  /** Corporate account binding for corporate admins & employees. */
  corporateId?: string | null;
  /** Job title, e.g. "Operations Manager". */
  title?: string | null;
}

export interface Workspace {
  tenant: { type: "restaurant" | "rider" | "customer" | "corporate" | "foodailo" };
  restaurant: {
    id: string;
    name: string;
    kind: RestaurantKind;
    tier: RestaurantTier;
    cap: RestaurantCapabilities;
    branchId: string | null;
  } | null;
  group: { id: string; name: string; restaurantIds: string[] } | null;
}

export interface Session {
  token: string;
  user: User;
}