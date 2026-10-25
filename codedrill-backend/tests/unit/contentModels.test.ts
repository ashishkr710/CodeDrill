import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import {
  Question,
  Topic,
  Track,
  type IMcqData,
  type IMcqSolution
} from '../../src/models/content.model.js';

const topicId = new mongoose.Types.ObjectId();

describe('Content models', () => {
  it('enforces unique topic slugs within a track', async () => {
    const first = new Topic({
      trackSlug: 'dsa',
      slug: 'arrays',
      title: 'Arrays',
      description: 'Array fundamentals',
      displayOrder: 0,
      estimatedReadTimeMinutes: 10
    });
    const second = new Topic({
      trackSlug: 'dsa',
      slug: 'arrays',
      title: 'Arrays Again',
      description: 'Duplicate slug',
      displayOrder: 1,
      estimatedReadTimeMinutes: 10
    });

    await expect(first.validate()).resolves.toBeUndefined();
    await expect(second.validate()).resolves.toBeUndefined();
    expect(Topic.schema.indexes()).toContainEqual([
      { trackSlug: 1, slug: 1 },
      { unique: true, background: true }
    ]);
  });

  it('accepts a valid MCQ payload', async () => {
    const question = new Question({
      trackSlug: 'java-collections',
      topicId,
      type: 'mcq',
      title: 'List mutability',
      difficulty: 'easy',
      prompt: 'Which operation fails?',
      typeSpecificData: {
        isMultiSelect: false,
        options: [
          { id: 'a', text: 'add' },
          { id: 'b', text: 'set' }
        ]
      } satisfies IMcqData,
      solutionData: {
        correctOptionIds: ['b'],
        explanation: 'The list is immutable.',
        optionExplanations: { a: 'Incorrect', b: 'Correct' }
      } satisfies IMcqSolution
    });

    await expect(question.validate()).resolves.toBeUndefined();
  });

  it('rejects a payload that does not match its question type', async () => {
    const question = new Question({
      trackSlug: 'dsa',
      topicId,
      type: 'coding',
      title: 'Two sum',
      difficulty: 'medium',
      prompt: 'Implement two sum.',
      typeSpecificData: { codeSnippet: 'not coding data' },
      solutionData: { expectedOutput: 'not coding data' }
    });

    await expect(question.validate()).rejects.toMatchObject({
      errors: {
        typeSpecificData: expect.anything(),
        solutionData: expect.anything()
      }
    });
  });

  it('rejects stats where passed attempts exceed total attempts', async () => {
    const question = new Question({
      trackSlug: 'dsa',
      topicId,
      type: 'interview_short_answer',
      title: 'Explain BFS',
      difficulty: 'easy',
      prompt: 'Explain breadth-first search.',
      typeSpecificData: {
        suggestedTimeMinutes: 5,
        keyConceptsToCover: ['queue']
      },
      solutionData: {
        modelAnswerMarkdown: '- Uses a queue',
        evaluationRubric: [{ criterion: 'Mentions queue', points: 1 }]
      },
      stats: { totalAttempts: 1, totalPassed: 2, acceptanceRate: 200 }
    });

    await expect(question.validate()).rejects.toMatchObject({
      errors: { 'stats.totalPassed': expect.anything() }
    });
  });
});
