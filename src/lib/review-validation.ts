import { z } from "zod";

export const reviewInput = z.object({
  name: z.string().trim().min(1).max(80),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(""),
});

export const reviewDeleteInput = z.object({
  action: z.literal("delete"),
  token: z.string().min(1).max(200),
  id: z.string().uuid(),
});