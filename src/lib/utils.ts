import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPKR(amount: number) {
  return `PKR ${amount.toLocaleString("en-PK")}`;
}

export function formatServicePrice(price: number, hasServices = true) {
  if (!hasServices) return "Available soon";
  return price <= 0 ? "Free" : formatPKR(price);
}
