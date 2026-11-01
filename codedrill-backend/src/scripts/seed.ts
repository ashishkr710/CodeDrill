import { connectDatabase, disconnectDatabase } from '../config/db.config.js';
import { Question, Topic, Track, type QuestionType } from '../models/content.model.js';

const javaTopics = [
  ['lists-fundamentals', 'List Implementations'],
  ['sets-and-uniqueness', 'Set Hierarchy'],
  ['maps-and-hashmap-internals', 'Map Hierarchy & HashMap'],
  ['linked-hashmap-treemap', 'LinkedHashMap & TreeMap'],
  ['queues-and-deques', 'Queue, Deque & PriorityQueue'],
  ['iterators-and-concurrency', 'Iterators & Concurrency'],
  ['concurrent-collections', 'Thread-Safe Collections'],
  ['utilities-and-contracts', 'Utilities & Contracts']
] as const;
const dsaTopics = [
  ['arrays-and-strings', 'Arrays & Strings'],
  ['hashing-and-two-pointers', 'Hashing & Two Pointers'],
  ['sliding-window', 'Sliding Window'],
  ['stacks-and-queues', 'Stacks & Queues'],
  ['linked-lists', 'Linked Lists'],
  ['trees-and-bst', 'Trees & BST'],
  ['heaps-and-priority-queues', 'Heaps & Priority Queues'],
  ['graphs-traversal-topo', 'Graphs & Topological Sort'],
  ['recursion-backtracking', 'Recursion & Backtracking'],
  ['dynamic-programming', 'Dynamic Programming'],
  ['greedy-algorithms', 'Greedy Algorithms'],
  ['binary-search-and-sorting', 'Binary Search & Sorting'],
  ['tries-and-bits', 'Tries & Bits']
] as const;
const types: QuestionType[] = [
  'mcq',
  'output_prediction',
  'fill_in_the_blank',
  'coding',
  'interview_short_answer'
];

function studyContent(title: string, trackSlug: 'java-collections' | 'dsa') {
  const subject =
    trackSlug === 'java-collections'
      ? 'Java Collections'
      : 'data structures and algorithmic patterns';
  return {
    markdownContent: `# ${title}

## What to learn

This guide covers the core ${subject} concepts behind **${title}**. Focus on the invariants, trade-offs, and implementation details that affect correctness and performance.

## Practice checklist

- Identify the data structure or pattern involved.
- State the expected time and space complexity.
- Explain the edge cases before choosing an implementation.

> Use the practice drills after reading this guide to reinforce the ideas with active recall.`,
    cheatSheet: [
      {
        operation: 'Lookup',
        averageTime: 'O(1)',
        worstTime: 'O(n)',
        spaceComplexity: 'O(n)',
        notes: 'Depends on the underlying representation and input distribution.'
      },
      {
        operation: 'Insert',
        averageTime: 'O(1)',
        worstTime: 'O(n)',
        spaceComplexity: 'O(n)',
        notes: 'Resizing, rebalancing, or shifting can affect the worst case.'
      },
      {
        operation: 'Remove',
        averageTime: 'O(1)',
        worstTime: 'O(n)',
        spaceComplexity: 'O(n)',
        notes: 'Account for cleanup work and any maintained ordering guarantees.'
      }
    ]
  };
}

function payload(type: QuestionType, index: number) {
  const answer = `answer-${index}`;
  if (type === 'mcq')
    return {
      data: {
        isMultiSelect: false,
        options: [
          { id: 'a', text: 'Option A' },
          { id: 'b', text: 'Option B' }
        ]
      },
      solution: {
        correctOptionIds: ['a'],
        explanation: 'Option A is correct.',
        optionExplanations: { a: 'Correct', b: 'Incorrect' }
      }
    };
  if (type === 'output_prediction')
    return {
      data: { codeSnippet: `System.out.println(${index});`, isMultipleChoice: false },
      solution: { expectedOutput: String(index), explanation: 'The expression prints its value.' }
    };
  if (type === 'fill_in_the_blank')
    return {
      data: {
        codeWithBlanks: `List<String> values = new {{blank_1}}<>();`,
        blanks: [{ id: 'blank_1', placeholderHint: 'List implementation' }]
      },
      solution: {
        acceptedAnswers: { blank_1: ['ArrayList', answer] },
        explanation: 'ArrayList is a valid implementation.'
      }
    };
  if (type === 'coding')
    return {
      data: {
        starterCode: { java: 'class Solution {}' },
        driverCode: { java: 'class Driver {}' },
        sampleTestCases: [{ input: '1', expectedOutput: '1' }],
        constraints: ['1 <= n <= 100'],
        timeLimitMs: 2000,
        memoryLimitMb: 256
      },
      solution: {
        referenceSolution: { java: 'class Solution {}' },
        hiddenTestCases: [{ input: '1', expectedOutput: '1' }],
        complexityAnalysis: { time: 'O(n)', space: 'O(1)', notes: 'Linear scan.' }
      }
    };
  return {
    data: { suggestedTimeMinutes: 5, keyConceptsToCover: ['invariants', 'complexity'] },
    solution: {
      modelAnswerMarkdown: '- Explain the invariant and complexity.',
      evaluationRubric: [{ criterion: 'Explains invariant', points: 2 }]
    }
  };
}

async function seed(): Promise<void> {
  await connectDatabase();
  await Promise.all([Question.deleteMany({}), Topic.deleteMany({}), Track.deleteMany({})]);
  const tracks = await Track.insertMany([
    {
      slug: 'java-collections',
      title: 'Java Collections',
      description: 'Master Java collection internals.',
      iconName: 'book-open',
      displayOrder: 1
    },
    {
      slug: 'dsa',
      title: 'Data Structures & Algorithms',
      description: 'Build algorithmic problem-solving fluency.',
      iconName: 'brain',
      displayOrder: 2
    }
  ]);
  const topicDocs = await Topic.insertMany([
    ...javaTopics.map(([slug, title], index) => ({
      trackSlug: 'java-collections' as const,
      slug,
      title,
      description: `${title} fundamentals and interview contracts.`,
      displayOrder: index,
      estimatedReadTimeMinutes: 12,
      ...studyContent(title, 'java-collections')
    })),
    ...dsaTopics.map(([slug, title], index) => ({
      trackSlug: 'dsa' as const,
      slug,
      title,
      description: `${title} patterns and implementation techniques.`,
      displayOrder: index,
      estimatedReadTimeMinutes: 15,
      ...studyContent(title, 'dsa')
    }))
  ]);
  const questions = Array.from({ length: 60 }, (_, index) => {
    const topic =
      index < 30
        ? topicDocs[index % javaTopics.length]!
        : topicDocs[javaTopics.length + ((index - 30) % dsaTopics.length)]!;
    const type = types[index % types.length]!;
    const content = payload(type, index + 1);
    return {
      trackSlug: topic.trackSlug,
      topicId: topic._id,
      type,
      title: `${topic.title} Drill ${index + 1}`,
      difficulty: index % 3 === 0 ? 'easy' : index % 3 === 1 ? 'medium' : 'hard',
      prompt: `Practice question ${index + 1}: explain the key behavior in ${topic.title}.`,
      companyTags: index % 2 === 0 ? ['Google'] : ['Amazon'],
      hints: ['Review the core invariant.'],
      typeSpecificData: content.data,
      solutionData: content.solution
    };
  });
  await Question.insertMany(questions);
  await Track.bulkWrite(
    tracks.map((track) => ({
      updateOne: {
        filter: { _id: track._id },
        update: {
          $set: {
            totalTopics: topicDocs.filter((topic) => topic.trackSlug === track.slug).length,
            totalQuestions: questions.filter((question) => question.trackSlug === track.slug).length
          }
        }
      }
    }))
  );
  console.warn(
    `Seeded ${tracks.length} tracks, ${topicDocs.length} topics, and ${questions.length} questions.`
  );
  await disconnectDatabase();
}

seed().catch(async (error: unknown) => {
  console.error(error);
  await disconnectDatabase();
  process.exitCode = 1;
});
