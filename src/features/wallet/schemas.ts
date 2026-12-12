import { z } from "zod";

/** Bounds here are a sanity check only; the RPC enforces the admin-configured min/max. */
export const topupSchema = z.object({
  creditPkr: z.coerce
    .number({ message: "Enter an amount" })
    .int("Enter a whole number of rupees")
    .min(1, "Enter an amount")
    .max(10_000_000, "That amount is too large"),
});
