import type { Restaurant, MenuCategory, MenuCombo, MenuItem, OpeningHour } from "@/lib/types";
import { mulberry32, intBetween, daysAgo } from "./random";

const HUES = [
  { hue: "#E8590C", light: "#FFE8D6" },
  { hue: "#C73E1D", light: "#FBE3D8" },
  { hue: "#147D64", light: "#DCF2EA" },
  { hue: "#8B5CF6", light: "#EDE9FE" },
  { hue: "#0B7285", light: "#D8F0F5" },
  { hue: "#B8860B", light: "#FBF0D9" },
  { hue: "#1E6F5C", light: "#DFF3EE" },
  { hue: "#A61E4D", light: "#F8E0EA" },
];

export function buildRestaurants(): Restaurant[] {
  const r = mulberry32(20260101);

const base: Array<
    Omit<Restaurant, "branches" | "id" | "deliveryFee" | "minOrder" | "commissionPct" | "imageHue" | "priceLevel" | "coverHue" | "openingHours">
  > = [
    {
      name: "Foodailo Kitchen",
      slug: "foodailo-kitchen",
      tagline: "Demo restaurant — the Foodailo Powerhouse kitchen.",
      cuisine: "Nepali • Healthy",
      city: "Lalitpur",
      area: "Sankhamul",
      status: "APPROVED",
      verified: true,
      rating: 4.8,
      reviewCount: 214,
      deliveryTimeMin: 32,
      primaryOwnerId: "u_rst1",
      kind: "MULTI_BRANCH",
      tier: "SCALE",
      cap: { dineIn: true, takeaway: true, delivery: true, reservations: true, qrOrdering: true },
      groupId: "grp_foodailo",
    },
    {
      name: "Kathmandu Momo House",
      slug: "kathmandu-momo-house",
      tagline: "Steamed, fried and jhol momo made by hand.",
      cuisine: "Momo • Newari",
      city: "Kathmandu",
      area: "Baneshwor",
      status: "APPROVED",
      verified: true,
      rating: 4.7,
      reviewCount: 892,
      deliveryTimeMin: 28,
      primaryOwnerId: "u_rst2",
      kind: "FAST_FOOD",
      tier: "GROWTH",
      cap: { dineIn: true, takeaway: true, delivery: true, reservations: true, qrOrdering: true },
      groupId: "grp_1",
    },
    {
      name: "Patan Burger Hub",
      slug: "patan-burger-hub",
      tagline: "Smash burgers with Nepali masala flair — delivery only.",
      cuisine: "Burger • Fast Food",
      city: "Lalitpur",
      area: "Patan Durbar Square",
      status: "APPROVED",
      verified: false,
      rating: 4.4,
      reviewCount: 341,
      deliveryTimeMin: 24,
      primaryOwnerId: "u_rst2",
      kind: "CLOUD_KITCHEN",
      tier: "GROWTH",
      cap: { dineIn: false, takeaway: false, delivery: true, reservations: false, qrOrdering: false },
      groupId: "grp_1",
    },
    {
      name: "Sankhamul Biryani",
      slug: "sankhamul-biryani",
      tagline: "Slow-cooked dum biryani and kebabs.",
      cuisine: "Biryani • Indian",
      city: "Lalitpur",
      area: "Sankhamul",
      status: "APPROVED",
      verified: true,
      rating: 4.6,
      reviewCount: 520,
      deliveryTimeMin: 38,
      primaryOwnerId: "u_rst1",
      kind: "FINE_DINING",
      tier: "STARTUP",
      cap: { dineIn: true, takeaway: true, delivery: false, reservations: true, qrOrdering: true },
      groupId: null,
    },
    {
      name: "Lalitpur Cafe",
      slug: "lalitpur-cafe",
      tagline: "Specialty coffee, all-day breakfast, calm vibes.",
      cuisine: "Cafe • Bakery",
      city: "Lalitpur",
      area: "Mangal Bazar",
      status: "APPROVED",
      verified: false,
      rating: 4.5,
      reviewCount: 166,
      deliveryTimeMin: 20,
      primaryOwnerId: "u_rst3",
      kind: "CAFE",
      tier: "STARTUP",
      cap: { dineIn: true, takeaway: true, delivery: false, reservations: false, qrOrdering: true },
      groupId: null,
    },
    {
      name: "Foodailo Kitchen — Patan",
      slug: "foodailo-kitchen-patan",
      tagline: "The Foodailo family kitchen in Patan.",
      cuisine: "Nepali • Healthy",
      city: "Lalitpur",
      area: "Patan",
      status: "APPROVED",
      verified: true,
      rating: 4.6,
      reviewCount: 87,
      deliveryTimeMin: 34,
      primaryOwnerId: "u_rst1",
      kind: "MULTI_BRANCH",
      tier: "GROWTH",
      cap: { dineIn: true, takeaway: true, delivery: true, reservations: true, qrOrdering: true },
      groupId: "grp_foodailo",
    },
    {
      name: "Foodailo Kitchen — Jawalakhel",
      slug: "foodailo-kitchen-jawalakhel",
      tagline: "Fresh food, local flavours — now at Jawalakhel.",
      cuisine: "Nepali • Healthy",
      city: "Lalitpur",
      area: "Jawalakhel",
      status: "APPROVED",
      verified: true,
      rating: 4.7,
      reviewCount: 64,
      deliveryTimeMin: 26,
      primaryOwnerId: "u_rst1",
      kind: "MULTI_BRANCH",
      tier: "GROWTH",
      cap: { dineIn: true, takeaway: true, delivery: true, reservations: true, qrOrdering: true },
      groupId: "grp_foodailo",
    },
    {
      name: "Foodailo Kitchen — Baneshwor",
      slug: "foodailo-kitchen-baneshwor",
      tagline: "Family meals and healthy bowls on the east side.",
      cuisine: "Nepali • Healthy",
      city: "Kathmandu",
      area: "Baneshwor",
      status: "APPROVED",
      verified: true,
      rating: 4.4,
      reviewCount: 51,
      deliveryTimeMin: 30,
      primaryOwnerId: "u_rst1",
      kind: "MULTI_BRANCH",
      tier: "STARTUP",
      cap: { dineIn: true, takeaway: true, delivery: true, reservations: true, qrOrdering: true },
      groupId: "grp_foodailo",
    },
  ];

  return base.map((b, i) => {
    const hue = HUES[i % HUES.length];
    return {
      ...b,
      id: `rst_${i + 1}`,
      deliveryFee: intBetween(r, 25, 55),
      minOrder: intBetween(r, 150, 250),
      commissionPct: 10,
      imageHue: hue.hue,
      coverHue: hue.light,
      priceLevel: ((i % 3) + 1) as 1 | 2 | 3,
      openingHours: buildOpeningHours(i),
      branches: [
        {
          id: `br_${i + 1}`,
          restaurantId: `rst_${i + 1}`,
          name: b.groupId ? `${b.area} Branch` : `${b.name} — Flagship`,
          address: `${b.area}, ${b.city}`,
          city: b.city,
          area: b.area,
          phone: `+977 9800${(100000 + i * 1111)}`,
          isActive: true,
        },
        ...(i === 0
          ? [
              {
                id: "br_1b",
                restaurantId: "rst_1",
                name: "Foodailo Kitchen — Arya Tower",
                address: "Arya Tower, Durbar Marg",
                city: "Kathmandu",
                area: "Durbar Marg",
                phone: "+977 9800000909",
                isActive: true,
              },
            ]
          : []),
      ],
    };
  });
}

interface SeedMenuItem {
  name: string;
  emoji: string;
  price: number;
  mrp: number;
  desc: string;
  veg: boolean;
  tags: string[];
  cost: number;
}

const MENUS: Record<string, { category: string; items: SeedMenuItem[] }[]> = {
  "Foodailo Kitchen": [
    {
      category: "Mains",
      items: [
        { name: "Dal Bhat Power Set", emoji: "🍛", price: 320, mrp: 360, veg: true, tags: ["Best Seller"], desc: "Organic dal, rice, seasonal tarkari, pickles and papad.", cost: 110 },
        { name: "Steamed Chicken Momo (8)", emoji: "🥟", price: 250, mrp: 280, veg: false, tags: ["Popular"], desc: "Handmade momo with mild timur-tomato chutney.", cost: 90 },
        { name: "Chicken Chowmein", emoji: "🍜", price: 220, mrp: 250, veg: false, tags: [], desc: "Wok-tossed noodles with fresh vegetables and egg.", cost: 72 },
        { name: "Two Veg Thali", emoji: "🥦", price: 260, mrp: 290, veg: true, tags: ["Healthy"], desc: "Two seasonal veggie curries, dal, rice and salad.", cost: 85 },
        { name: "Grilled Chicken Plate", emoji: "🍗", price: 430, mrp: 480, veg: false, tags: ["Popular"], desc: "Tandoori-marinated chicken with mint chutney.", cost: 150 },
      ],
    },
    {
      category: "Healthy Bowls",
      items: [
        { name: "Quinoa Protein Bowl", emoji: "🥗", price: 380, mrp: 420, veg: true, tags: ["Healthy"], desc: "Quinoa, chickpeas, avocado, crunchy greens.", cost: 130 },
        { name: "Chicken Salad Bowl", emoji: "🥙", price: 400, mrp: 440, veg: false, tags: ["Healthy"], desc: "Grilled chicken, garden greens, house dressing.", cost: 140 },
      ],
    },
    {
      category: "Drinks",
      items: [
        { name: "Fresh Lime Soda", emoji: "🍋", price: 120, mrp: 140, veg: true, tags: [], desc: "Sweet or salty, made to order.", cost: 25 },
        { name: "Masala Lemonade", emoji: "🥤", price: 150, mrp: 170, veg: true, tags: [], desc: "Cold-pressed lemon with roasted masala.", cost: 35 },
      ],
    },
  ],
  "Kathmandu Momo House": [
    {
      category: "Momo",
      items: [
        { name: "Steam Chicken Momo (10)", emoji: "🥟", price: 220, mrp: 250, veg: false, tags: ["Best Seller"], desc: "Steamed to order with special golbheda ko achar.", cost: 75 },
        { name: "Jhol Momo — Chicken", emoji: "🍲", price: 260, mrp: 290, veg: false, tags: ["Local Favourite"], desc: "Served in a hot sesame-timur jhol.", cost: 90 },
        { name: "Fried Veg Momo (10)", emoji: "🥟", price: 200, mrp: 230, veg: true, tags: [], desc: "Crisp-fried with fresh vegetable filling.", cost: 62 },
        { name: "Buff Momo Steamed (10)", emoji: "🥟", price: 240, mrp: 270, veg: false, tags: [], desc: "Classic Kathmandu-style buff momo.", cost: 80 },
        { name: "Kothey Momo (8)", emoji: "🥟", price: 280, mrp: 310, veg: false, tags: ["New"], desc: "Pan-seared on one side, steamed on the other.", cost: 95 },
      ],
    },
    {
      category: "Sides & Soup",
      items: [
        { name: "Hot Chicken Soup", emoji: "🍵", price: 160, mrp: 180, veg: false, tags: [], desc: "Slow-simmered bone broth, light spices.", cost: 55 },
        { name: "Wai Wai Chatpate", emoji: "🍿", price: 130, mrp: 150, veg: true, tags: [], desc: "Street-style chatpate with fresh coriander.", cost: 35 },
      ],
    },
    {
      category: "Drinks",
      items: [
        { name: "Lassi Glass", emoji: "🥛", price: 120, mrp: 140, veg: true, tags: [], desc: "Sweet, salted or mango.", cost: 40 },
        { name: "Tongba (Served Hot)", emoji: "🍶", price: 180, mrp: 200, veg: true, tags: [], desc: "Traditional millet jar drink, local style.", cost: 70 },
      ],
    },
  ],
  "Patan Burger Hub": [
    {
      category: "Burgers",
      items: [
        { name: "Classic Smash Burger", emoji: "🍔", price: 350, mrp: 390, veg: false, tags: ["Best Seller"], desc: "Double smashed patty, cheddar, house sauce.", cost: 120 },
        { name: "Masala Fried Chicken Burger", emoji: "🍔", price: 330, mrp: 370, veg: false, tags: ["Popular"], desc: "Crispy chicken strips with Nepali masala mayo.", cost: 110 },
        { name: "Paneer Tikka Burger", emoji: "🧀", price: 290, mrp: 330, veg: true, tags: [], desc: "Charred paneer, mint mayo, crunchy slaw.", cost: 90 },
        { name: "Mushroom Melt Burger", emoji: "🍄", price: 310, mrp: 350, veg: true, tags: ["New"], desc: "Grilled mushrooms with double cheese.", cost: 100 },
      ],
    },
    {
      category: "Sides",
      items: [
        { name: "Loaded Fries", emoji: "🍟", price: 180, mrp: 210, veg: true, tags: [], desc: "Cheese sauce, chili mayo, jalapeños.", cost: 45 },
        { name: "Crispy Chicken Wings (6)", emoji: "🍗", price: 300, mrp: 340, veg: false, tags: [], desc: "Buffalo, BBQ or timur-tomato.", cost: 95 },
      ],
    },
    {
      category: "Drinks",
      items: [
        { name: "Cold Coffee", emoji: "☕", price: 200, mrp: 230, veg: true, tags: [], desc: "Shaken with milk and vanilla.", cost: 70 },
        { name: "Cola 500ml", emoji: "🥤", price: 100, mrp: 120, veg: true, tags: [], desc: "Ice-cold bottled cola.", cost: 55 },
      ],
    },
  ],
  "Sankhamul Biryani": [
    {
      category: "Signature Biryani",
      items: [
        { name: "Chicken Dum Biryani", emoji: "🍚", price: 400, mrp: 450, veg: false, tags: ["Best Seller"], desc: "Sealed-pot dum biryani, saffron basmati, raita.", cost: 150 },
        { name: "Mutton Biryani", emoji: "🍚", price: 550, mrp: 620, veg: false, tags: ["Premium"], desc: "Tender mutton layered with fragrant rice.", cost: 210 },
        { name: "Veg Dum Biryani", emoji: "🥘", price: 320, mrp: 360, veg: true, tags: [], desc: "Garden vegetables, cashew, saffron rice.", cost: 110 },
        { name: "Egg Biryani", emoji: "🥚", price: 340, mrp: 380, veg: true, tags: [], desc: "Golden-fried egg on classic spicy biryani.", cost: 115 },
      ],
    },
    {
      category: "Kebabs & Grill",
      items: [
        { name: "Chicken Seekh Kebab (4)", emoji: "🍢", price: 280, mrp: 320, veg: false, tags: [], desc: "Spiced mince kebab, char-grilled.", cost: 90 },
        { name: "Tandoori Chicken Quarter", emoji: "🍗", price: 320, mrp: 360, veg: false, tags: ["Popular"], desc: "Overnight-marinated, tandoor-roasted.", cost: 110 },
      ],
    },
  ],
  "Lalitpur Cafe": [
    {
      category: "Breakfast",
      items: [
        { name: "Butter Croissant", emoji: "🥐", price: 150, mrp: 170, veg: true, tags: ["Best Seller"], desc: "Laminated in-house, baked every dawn.", cost: 45 },
        { name: "Avocado Toast", emoji: "🥑", price: 340, mrp: 380, veg: true, tags: ["Healthy"], desc: "Sourdough, smashed avocado, chili flake.", cost: 115 },
        { name: "Shakshuka Skillet", emoji: "🍳", price: 380, mrp: 420, veg: true, tags: [], desc: "Tomato, bell pepper, baked eggs, toast.", cost: 130 },
        { name: "Chicken Club Sandwich", emoji: "🥪", price: 350, mrp: 390, veg: false, tags: [], desc: "Triple-decker with fries.", cost: 120 },
      ],
    },
    {
      category: "Coffee",
      items: [
        { name: "Espresso", emoji: "☕", price: 140, mrp: 160, veg: true, tags: [], desc: "Single-origin, roasted in Patan.", cost: 30 },
        { name: "Flat White", emoji: "☕", price: 240, mrp: 270, veg: true, tags: ["Popular"], desc: "Signature blend with silky microfoam.", cost: 60 },
        { name: "Mocha", emoji: "🍫", price: 280, mrp: 310, veg: true, tags: [], desc: "Espresso, cocoa, steamed milk.", cost: 70 },
        { name: "V60 Pour Over", emoji: "🫖", price: 260, mrp: 290, veg: true, tags: [], desc: "Brewed to order, tasting notes card included.", cost: 75 },
      ],
    },
    {
      category: "Dessert",
      items: [
        { name: "Basque Cheesecake", emoji: "🍰", price: 330, mrp: 370, veg: true, tags: ["Popular"], desc: "Burnt-top, caramelised, creamy centre.", cost: 100 },
        { name: "Patan Sourdough Slice", emoji: "🍞", price: 110, mrp: 130, veg: true, tags: [], desc: "Fresh from the morning bake.", cost: 35 },
      ],
    },
  ],
};

// Chain branches serve the flagship menu (locations keep the same dishes; each
// branch still gets its own order volume and sales mix).
MENUS["Foodailo Kitchen — Patan"] = MENUS["Foodailo Kitchen"];
MENUS["Foodailo Kitchen — Jawalakhel"] = MENUS["Foodailo Kitchen"];
MENUS["Foodailo Kitchen — Baneshwor"] = MENUS["Foodailo Kitchen"];

export function buildCuisineCategories() {
  return [
    { name: "Nepali", emoji: "🏔️", hue: "#E8590C" },
    { name: "Momo", emoji: "🥟", hue: "#C73E1D" },
    { name: "Chinese", emoji: "🥡", hue: "#B8860B" },
    { name: "Burger & Fast Food", emoji: "🍔", hue: "#A61E4D" },
    { name: "Biryani & Indian", emoji: "🍛", hue: "#8B5CF6" },
    { name: "Cafe & Bakery", emoji: "☕", hue: "#147D64" },
    { name: "Healthy", emoji: "🥗", hue: "#1E6F5C" },
    { name: "Drinks & Dessert", emoji: "🧋", hue: "#0B7285" },
  ];
}

export function buildMenu(restaurants: Restaurant[]): { categories: MenuCategory[]; menu: MenuItem[] } {
  const categories: MenuCategory[] = [];
  const menu: MenuItem[] = [];
  const rand = mulberry32(777);

  let catSeq = 0;
  let itemSeq = 0;

  for (const rest of restaurants) {
    const groups = MENUS[rest.name];
    if (!groups) continue;
    for (const group of groups) {
      catSeq += 1;
      const catId = `cat_${catSeq}`;
      categories.push({
        id: catId,
        restaurantId: rest.id,
        name: group.category,
        slug: "",
        description: null,
        sortOrder: catSeq,
      });
      for (const it of group.items) {
        itemSeq += 1;
        const sold = intBetween(rand, 40, 640);
        menu.push({
          id: `item_${itemSeq}`,
          restaurantId: rest.id,
          categoryId: catId,
          name: it.name,
          description: it.desc,
          basePrice: it.price,
          mrp: it.mrp,
          imageHue: HUES[(itemSeq * 3) % HUES.length].hue,
          emoji: it.emoji,
          tags: it.tags,
          available: rand() > 0.06,
          isVeg: it.veg,
          prepMinutes: intBetween(rand, 10, 28),
          soldCount: sold,
          popularity: Math.min(98, Math.round(30 + sold / 8)),
          cost: it.cost,
          variations: [
            { id: `var_${itemSeq}_1`, label: "Regular", priceDelta: 0 },
            { id: `var_${itemSeq}_2`, label: "Large", priceDelta: Math.round(it.price * 0.28) },
          ],
          addons: [
            { id: `add_${itemSeq}_1`, label: "Extra Cheese", price: 60 },
            { id: `add_${itemSeq}_2`, label: "Extra Chutney", price: 30 },
          ],
        });
      }
    }
  }

  return { categories, menu };
}

const COMBO_TEMPLATES: Array<{ name: string; desc: string; emoji: string; picks: number; discountPct: number }> = [
  { name: "Best-Seller Duo", desc: "Two of the most ordered dishes, bundled at a better price.", emoji: "🔥", picks: 2, discountPct: 10 },
  { name: "Family Feast", desc: "Three crowd favourites for the whole table.", emoji: "🍽️", picks: 3, discountPct: 18 },
  { name: "Everyday Value", desc: "Light bites for two, priced under the free-delivery threshold.", emoji: "💸", picks: 2, discountPct: 8 },
];

export function buildCombos(restaurants: Restaurant[], menu: MenuItem[]): MenuCombo[] {
  const combos: MenuCombo[] = [];
  for (const rest of restaurants) {
    const items = menu
      .filter((m) => m.restaurantId === rest.id)
      .sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0));
    if (items.length < 2) continue;
    const cheapest = [...items].sort((a, b) => a.basePrice - b.basePrice);
    const pools: MenuItem[][] = [items.slice(0, 3), items.slice(0, 4), cheapest.slice(0, 2)];
    COMBO_TEMPLATES.forEach((t, i) => {
      const pool = pools[i] ?? items.slice(0, 2);
      if (pool.length < 2) return;
      const picks = pool.slice(0, t.picks);
      combos.push({
        id: `combo_${rest.id}_${i + 1}`,
        restaurantId: rest.id,
        name: t.name,
        description: t.desc,
        emoji: t.emoji,
        itemIds: picks.map((p) => p.id),
        discountPct: t.discountPct,
        available: true,
        createdAt: daysAgo(90 - i * 21),
      });
    });
  }
  return combos;
}

export function createdAt() {
  return daysAgo(140);
}

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function buildOpeningHours(restIndex: number): OpeningHour[] {
  const open = restIndex === 4 ? "07:30" : restIndex === 2 ? "11:00" : "09:00";
  const close = restIndex === 4 ? "20:00" : restIndex === 1 ? "23:30" : "22:00";
  const extraClosed: number[] = restIndex === 2 ? [4] : restIndex % 2 === 0 ? [] : [1];
  return WEEK.map((day, di) => {
    const closed = (restIndex === 4 && (di === 0 || di === 6)) || extraClosed.includes(di);
    return { day, open: closed ? "" : open, close: closed ? "" : close, closed };
  });
}