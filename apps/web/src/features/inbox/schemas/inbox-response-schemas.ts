import { z } from "zod";
import { packageChangeApprovalSchema } from "@/features/projects/schemas/project-response-schemas";

function paginated<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number(),
    limit: z.number(),
    total: z.number(),
  });
}

export const alertSchema = z.object({
  id: z.string().min(1),
  findingId: z.string().nullable(),
  channel: z.literal("IN_APP"),
  title: z.string(),
  createdAt: z.string(),
  readAt: z.string().nullable(),
});

export const notificationInboxSchema = z.object({
  alerts: paginated(alertSchema),
  approvals: paginated(packageChangeApprovalSchema),
});

export const approvedPackageChangeSchema = z.object({
  approval: packageChangeApprovalSchema,
  applied: z.object({
    imported: z.number(),
    resolved: z.number(),
    unresolved: z.number(),
    scanId: z.string().nullable(),
  }),
});

export type Alert = z.infer<typeof alertSchema>;
export type NotificationInbox = z.infer<typeof notificationInboxSchema>;
