import type { StudioTalent } from "./queries";

export const PREVIEW_COOKIE = "heylo_studio_preview";

export const previewTalent: StudioTalent = {
  id: "preview-talent",
  userId: "preview-user",
  slug: "aryan-khan",
  displayName: "Aryan Khan",
  headline: "Actor · Birthdays, anniversaries & pep talks",
  bio: "Hey, I'm Aryan. I love making people's day with a personal message. Tell me who it's for and what makes them special, and I'll make it unforgettable.",
  avatarPath: null,
  coverPath: null,
  avatarUrl: "https://i.pravatar.cc/600?img=12",
  coverUrl: null,
  socialUrl: "https://instagram.com/heylo",
  instagram: "@aryankhan",
  youtube: null,
  tiktok: null,
  categoryId: null,
  extraCategoryIds: [],
  acceptingRequests: true,
  ratingAvg: 4.9,
  ratingCount: 312,
  feePctOverride: null,
};

export function isPreviewTalentId(id: string) {
  return id === previewTalent.id;
}
