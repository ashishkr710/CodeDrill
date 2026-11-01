import { z } from 'zod';

const trackSlugSchema = z.enum(['java-collections', 'dsa']);

export const curriculumTopicQuerySchema = z.object({
  query: z.object({
    trackSlug: trackSlugSchema.optional()
  })
});
