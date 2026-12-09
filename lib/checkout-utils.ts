export type DeliveryType = "same-day" | "scheduled";

export const localDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getTomorrowDate = (date: Date): string => {
  const tomorrow = new Date(date);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return localDate(tomorrow);
};

const sameDaySlots = ["09.00–11.00", "11.00–13.00", "14.00–16.00", "16.00–18.00", "18.00–20.00"];
const scheduledSlots = ["08.00–10.00", "10.00–12.00", "13.00–15.00", "15.00–17.00", "18.00–20.00"];

export function getAvailableSlots(delivery: DeliveryType, selectedDate: string, now: Date): string[] {
  if (delivery === "scheduled") return selectedDate >= getTomorrowDate(now) ? scheduledSlots : [];
  if (selectedDate !== localDate(now)) return [];

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return sameDaySlots.filter((slot) => {
    const [hour, minute] = slot.split("–")[0].split(".").map(Number);
    return hour * 60 + minute > currentMinutes;
  });
}

export function isValidWhatsApp(value: string): boolean {
  const compact = value.trim().replace(/[\s()-]/g, "");
  return /^(?:08\d{8,11}|\+?628\d{8,11})$/.test(compact);
}

export function isValidOptionalEmail(value: string): boolean {
  if (!value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export const SHIPPING_FEE = 12000;
