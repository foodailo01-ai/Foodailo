"use client";

import * as React from "react";

export type SavedAddress = {
  id: string;
  label: string;
  line: string;
  area: string;
  city: string;
  phone: string;
  notes?: string;
  isDefault: boolean;
};

export type RecentOrder = {
  restaurantId: string;
  restaurantName: string;
  orderId: string;
  total: number;
  items: number;
  at: string;
};

type PrefsStore = {
  favorites: Record<string, string[]>;
  addresses: Record<string, SavedAddress[]>;
  recent: Record<string, RecentOrder[]>;
};

const STORAGE_KEY = "fa_customer_prefs_v1";
const CHANGE_EVENT = "fa-customer-prefs";
const MAX_RECENT = 6;

const SEED_ADDRESSES: Omit<SavedAddress, "id">[] = [
  {
    label: "Home",
    line: "Sankhamul Marg, House 24",
    area: "Sankhamul",
    city: "Lalitpur",
    phone: "+977 9800000000",
    notes: "Ring the bell twice — second floor.",
    isDefault: true,
  },
  {
    label: "Office",
    line: "Jhamsikhel Road 12, 3rd floor",
    area: "Jhamsikhel",
    city: "Lalitpur",
    phone: "+977 9811111111",
    notes: "Leave at reception if I'm in a meeting.",
    isDefault: false,
  },
];

function emptyStore(): PrefsStore {
  return { favorites: {}, addresses: {}, recent: {} };
}

function makeId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readStore(): PrefsStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<PrefsStore>;
    return {
      favorites: parsed.favorites ?? {},
      addresses: parsed.addresses ?? {},
      recent: parsed.recent ?? {},
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: PrefsStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage may be unavailable — keep the UI working */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function seededAddresses(): SavedAddress[] {
  return SEED_ADDRESSES.map((a, i) => ({ ...a, id: `addr_seed_${i + 1}` }));
}

export function getSavedAddresses(customerId: string): SavedAddress[] {
  const store = readStore();
  const existing = store.addresses[customerId];
  if (existing?.length) return existing;
  const seeded = seededAddresses();
  store.addresses[customerId] = seeded;
  writeStore(store);
  return seeded;
}

export function getFavoriteRestaurants(customerId: string): string[] {
  return readStore().favorites[customerId] ?? [];
}

export function getRecentOrders(customerId: string): RecentOrder[] {
  return readStore().recent[customerId] ?? [];
}

export function addSavedAddress(customerId: string, input: Omit<SavedAddress, "id">): SavedAddress {
  const store = readStore();
  const list = getSavedAddresses(customerId);
  const makeDefault = input.isDefault || list.length === 0;
  const next: SavedAddress = {
    ...input,
    id: makeId("addr"),
    isDefault: makeDefault,
  };
  const updated = makeDefault ? list.map((a) => ({ ...a, isDefault: false })).concat(next) : list.concat(next);
  store.addresses[customerId] = updated;
  writeStore(store);
  return next;
}

export function deleteSavedAddress(customerId: string, addressId: string): SavedAddress[] {
  const store = readStore();
  const list = getSavedAddresses(customerId).filter((a) => a.id !== addressId);
  if (list.length && !list.some((a) => a.isDefault)) list[0] = { ...list[0], isDefault: true };
  store.addresses[customerId] = list;
  writeStore(store);
  return list;
}

export function setDefaultAddress(customerId: string, addressId: string): SavedAddress[] {
  const store = readStore();
  const updated = getSavedAddresses(customerId).map((a) => ({ ...a, isDefault: a.id === addressId }));
  store.addresses[customerId] = updated;
  writeStore(store);
  return updated;
}

export function toggleFavoriteRestaurant(customerId: string, restaurantId: string): string[] {
  const store = readStore();
  const current = store.favorites[customerId] ?? [];
  const updated = current.includes(restaurantId) ? current.filter((id) => id !== restaurantId) : [...current, restaurantId];
  store.favorites[customerId] = updated;
  writeStore(store);
  return updated;
}

export function recordRecentOrder(customerId: string, order: RecentOrder): RecentOrder[] {
  const store = readStore();
  const current = store.recent[customerId] ?? [];
  const updated = [order, ...current.filter((o) => o.restaurantId !== order.restaurantId && o.orderId !== order.orderId)].slice(0, MAX_RECENT);
  store.recent[customerId] = updated;
  writeStore(store);
  return updated;
}

type PrefsSnapshot = {
  favorites: string[];
  addresses: SavedAddress[];
  recent: RecentOrder[];
};

const EMPTY: PrefsSnapshot = { favorites: [], addresses: [], recent: [] };

/** Subscribes to the localStorage-backed customer profile and keeps actions in sync. */
export function useCustomerPrefs(customerId: string) {
  const [snapshot, setSnapshot] = React.useState<PrefsSnapshot>(EMPTY);

  React.useEffect(() => {
    const sync = () =>
      setSnapshot({
        favorites: getFavoriteRestaurants(customerId),
        addresses: getSavedAddresses(customerId),
        recent: getRecentOrders(customerId),
      });
    sync();
    const onChange = () => sync();
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [customerId]);

  return React.useMemo(
    () => ({
      ...snapshot,
      toggleFavorite: (restaurantId: string) => toggleFavoriteRestaurant(customerId, restaurantId),
      addAddress: (input: Omit<SavedAddress, "id">) => addSavedAddress(customerId, input),
      deleteAddress: (addressId: string) => deleteSavedAddress(customerId, addressId),
      setDefaultAddress: (addressId: string) => setDefaultAddress(customerId, addressId),
      recordOrder: (order: RecentOrder) => recordRecentOrder(customerId, order),
    }),
    [snapshot, customerId],
  );
}
