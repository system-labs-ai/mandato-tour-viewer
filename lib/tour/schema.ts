import { z } from 'zod';

const vec3Schema = z
  .array(z.number())
  .length(3)
  .transform((value) => [value[0], value[1], value[2]] as [number, number, number]);

const hotspotSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  anchor: vec3Schema,
  toNodeId: z.string().min(1),
});

const nodeSchema = z.object({
  id: z.string().min(1),
  room: z.string().min(1),
  pos: vec3Schema,
  lookAt: vec3Schema,
  fov: z.number().min(20).max(120),
  thumb: z.string().optional(),
  hotspots: z.array(hotspotSchema),
});

export const tourNodesSchema = z
  .object({
    version: z.literal(1),
    startNodeId: z.string().min(1),
    nodes: z.array(nodeSchema).min(1),
  })
  .superRefine((doc, ctx) => {
    const ids = new Set<string>();

    for (const [index, node] of doc.nodes.entries()) {
      if (ids.has(node.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['nodes', index, 'id'],
          message: `duplicate node id \"${node.id}\".`,
        });
      }

      ids.add(node.id);
    }

    if (!ids.has(doc.startNodeId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startNodeId'],
        message: `startNodeId "${doc.startNodeId}" does not exist in nodes.`,
      });
    }

    for (const [nodeIndex, node] of doc.nodes.entries()) {
      for (const [hotspotIndex, hotspot] of node.hotspots.entries()) {
        if (!ids.has(hotspot.toNodeId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['nodes', nodeIndex, 'hotspots', hotspotIndex, 'toNodeId'],
            message: `hotspot points to unknown node "${hotspot.toNodeId}".`,
          });
        }
      }
    }
  });

export type TourNodesDocument = z.infer<typeof tourNodesSchema>;
