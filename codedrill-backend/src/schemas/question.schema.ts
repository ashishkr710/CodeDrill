import { z } from 'zod';

const questionType = z.enum([
  'mcq',
  'output_prediction',
  'fill_in_the_blank',
  'coding',
  'interview_short_answer'
]);
const difficulty = z.enum(['easy', 'medium', 'hard']);
const trackSlug = z.enum(['java-collections', 'dsa']);

export const questionCreateSchema = z.object({
  body: z.object({
    trackSlug,
    topicId: z.string().min(1),
    type: questionType,
    title: z.string().trim().min(1).max(200),
    difficulty,
    prompt: z.string().trim().min(1),
    companyTags: z.array(z.string()).optional(),
    hints: z.array(z.string()).optional(),
    typeSpecificData: z.record(z.unknown()),
    solutionData: z.record(z.unknown()),
    stats: z
      .object({
        totalAttempts: z.number().int().min(0).optional(),
        totalPassed: z.number().int().min(0).optional(),
        acceptanceRate: z.number().min(0).max(100).optional()
      })
      .optional(),
    isActive: z.boolean().optional()
  })
});

export const questionUpdateSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: questionCreateSchema.shape.body.partial()
});

export const questionListSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    trackSlug: trackSlug.optional(),
    topicId: z.string().optional(),
    type: questionType.optional(),
    difficulty: difficulty.optional(),
    search: z.string().optional()
  })
});

export const bulkImportSchema = z.object({
  body: z.object({
    format: z.enum(['json', 'csv']),
    content: z.string().min(1),
    dryRun: z.boolean().default(true)
  })
});
