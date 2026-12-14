export interface Testimonial {
  quote: string;
  author: string;
  role: string;
  location: string;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    quote: "Foodailo doesn't feel like a delivery app. It feels like a partner that actually wants my restaurant to grow.",
    author: "Ramesh Basnet",
    role: "Owner, Kathmandu Momo House",
    location: "Baneshwor, Kathmandu",
  },
  {
    quote: "I ordered from my office for the whole team. Group ordering and monthly invoices just work.",
    author: "Sachin Joshi",
    role: "Finance Lead, Himalayan Ventures",
    location: "Kathmandu",
  },
  {
    quote: "The rider app is simple. I see the earnings before I accept, and payout lands weekly.",
    author: "Sunita Limbu",
    role: "Delivery Partner",
    location: "Lalitpur",
  },
  {
    quote: "Food costing told me my momo was underpriced by Rs. 40. That changed my margins overnight.",
    author: "Sarita Maharjan",
    role: "Owner, Kirtipur Khaaja Ghar",
    location: "Kirtipur",
  },
];

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: "What exactly is Foodailo?",
    a: "Foodailo is a food technology ecosystem — a food marketplace for customers, a full restaurant operating system (orders, menu, inventory, food costing, staff, CRM), a delivery network for riders, and corporate food management — all in one platform built for Nepal.",
  },
  {
    q: "Is Foodailo only for big restaurants?",
    a: "No. A cloud kitchen with a single burner can start on the Free plan with a digital menu, QR ordering and marketplace listing. You grow into Starter and Professional as you grow.",
  },
  {
    q: "How much does Foodailo charge restaurants?",
    a: "Pricing is configurable by our admin team and varies by plan and city. Restaurants typically pay a transparent platform commission on orders plus a monthly SaaS plan for dashboards. There are never hidden charges.",
  },
  {
    q: "How do delivery partners get paid?",
    a: "Riders earn per delivery fare plus incentives and peak-hour bonuses, paid out weekly to their Foodailo Wallet or bank account. All earnings are visible in the rider dashboard.",
  },
  {
    q: "Can I order food corporately for my office?",
    a: "Yes. Set a per-employee meal budget, let staff order from approved restaurants, and pay one monthly invoice. Approvals, limits and reports are built in.",
  },
  {
    q: "Do customers earn rewards?",
    a: "Every eligible order earns Foodailo Points that can be redeemed for food, delivery discounts, drinks and combo upgrades. Loyalty levels (Member, Silver, Gold, Premium) unlock more benefits.",
  },
  {
    q: "Is the platform really multi-tenant?",
    a: "Yes. Every restaurant can only see its own orders, customers, inventory and financials. Branches are isolated logically, and Foodailo admins get role-based access.",
  },
  {
    q: "Which cities are live right now?",
    a: "Foodailo starts in Lalitpur and Kathmandu. City expansion is driven by the admin dashboard — launch cities, zones and delivery pricing without any developer.",
  },
];

export interface CityBlock {
  name: string;
  status: "LIVE" | "LAUNCHING" | "COMING SOON";
  restaurants: number;
  note: string;
}

export const CITY_BLOCKS: CityBlock[] = [
  { name: "Lalitpur", status: "LIVE", restaurants: 24, note: "Sankhamul, Jhamsikhel, Kupondole" },
  { name: "Kathmandu", status: "LIVE", restaurants: 18, note: "Baneshwor, Maitidevi, New Road" },
  { name: "Bhaktapur", status: "LAUNCHING", restaurants: 0, note: "Restaurant onboarding open now" },
  { name: "Pokhara", status: "COMING SOON", restaurants: 0, note: "Join the launch waitlist" },
  { name: "Chitwan", status: "COMING SOON", restaurants: 0, note: "Join the launch waitlist" },
  { name: "Biratnagar", status: "COMING SOON", restaurants: 0, note: "Join the launch waitlist" },
];

export const DEMO_NOTICE =
  "You are viewing a demo build of the Foodailo platform. All statistics are simulated demo data and are marked as such. Real figures will come from the live database.";

export const HOME_SECTIONS = [
  { id: "hero", label: "Hero" },
  { id: "trust", label: "Trust statistics" },
  { id: "how", label: "How Foodailo works" },
  { id: "customer", label: "Customer experience" },
  { id: "restaurant", label: "Restaurant SaaS" },
  { id: "growth", label: "Restaurant growth" },
  { id: "verified", label: "Foodailo Verified" },
  { id: "cloud-kitchen", label: "Cloud kitchen" },
  { id: "rider", label: "Rider platform" },
  { id: "corporate", label: "Corporate" },
  { id: "ai", label: "AI food assistant" },
  { id: "loyalty", label: "Loyalty" },
  { id: "qr", label: "QR ordering" },
  { id: "testimonials", label: "Testimonials" },
  { id: "cities", label: "Cities" },
  { id: "faq", label: "FAQ" },
  { id: "cta", label: "Final CTA" },
];