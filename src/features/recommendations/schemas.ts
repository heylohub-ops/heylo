import { z } from "zod";

export const RECOMMENDATION_STATUSES = ["new", "reviewing", "invited", "joined", "dismissed"] as const;
export type RecommendationStatus = (typeof RECOMMENDATION_STATUSES)[number];

export const recommendationSchema = z.object({
  creatorName: z.string().trim().min(2, "Enter the creator or celebrity name").max(120, "Name is too long"),
  categorySlug: z.string().trim().max(60),
  socialHandle: z.string().trim().max(240, "Keep the social handle or link under 240 characters"),
  reason: z.string().trim().max(1000, "Keep your note under 1000 characters"),
  recommenderName: z.string().trim().max(80, "Name is too long"),
  recommenderEmail: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Enter a valid email address"),
});

export const adminRecommendationUpdateSchema = z.object({
  recommendationId: z.string().uuid(),
  status: z.enum(RECOMMENDATION_STATUSES),
  adminNotes: z.string().trim().max(1000, "Keep notes under 1000 characters"),
});
