import { parse } from 'csv-parse/sync';
import { Types } from 'mongoose';
import { BadRequestError, NotFoundError } from '../constants/errors.constant.js';
import {
  Question,
  Topic,
  type IQuestion,
  type QuestionData,
  type QuestionSolution
} from '../models/content.model.js';

type QuestionInput = Omit<IQuestion, 'createdAt' | 'updatedAt' | 'stats'> &
  Partial<Pick<IQuestion, 'stats'>>;

async function assertTopicForTrack(
  topicId: string,
  trackSlug: IQuestion['trackSlug']
): Promise<void> {
  if (!Types.ObjectId.isValid(topicId)) throw new BadRequestError('Invalid topic id');
  const exists = await Topic.exists({ _id: topicId, trackSlug });
  if (!exists) throw new BadRequestError('Topic does not belong to the selected track');
}

function normalizeCsvRecord(record: Record<string, string>): Partial<QuestionInput> {
  const parseJson = (value: string | undefined, fallback: unknown) => {
    if (!value) return fallback;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      throw new BadRequestError(`Invalid JSON in CSV field: ${value.slice(0, 30)}`);
    }
  };
  return {
    trackSlug: record.trackSlug as IQuestion['trackSlug'],
    topicId: new Types.ObjectId(record.topicId),
    type: record.type as IQuestion['type'],
    title: record.title,
    difficulty: record.difficulty as IQuestion['difficulty'],
    prompt: record.prompt,
    companyTags: parseJson(record.companyTags, []) as string[],
    hints: parseJson(record.hints, []) as string[],
    typeSpecificData: parseJson(record.typeSpecificData, {}) as QuestionData,
    solutionData: parseJson(record.solutionData, {}) as QuestionSolution,
    stats: parseJson(record.stats, undefined) as IQuestion['stats'] | undefined
  };
}

export class QuestionService {
  async list(filters: {
    page: number;
    limit: number;
    trackSlug?: string;
    topicId?: string;
    type?: string;
    difficulty?: string;
    search?: string;
  }) {
    const query: Record<string, unknown> = {};
    if (filters.trackSlug) query.trackSlug = filters.trackSlug;
    if (filters.topicId) query.topicId = filters.topicId;
    if (filters.type) query.type = filters.type;
    if (filters.difficulty) query.difficulty = filters.difficulty;
    if (filters.search) query.title = { $regex: filters.search, $options: 'i' };
    const skip = (filters.page - 1) * filters.limit;
    const [items, total] = await Promise.all([
      Question.find(query).sort({ createdAt: -1 }).skip(skip).limit(filters.limit).lean(),
      Question.countDocuments(query)
    ]);
    return { items, total };
  }

  async create(input: QuestionInput) {
    await assertTopicForTrack(String(input.topicId), input.trackSlug);
    const question = new Question(input);
    await question.validate();
    return question.save();
  }

  async update(id: string, input: Partial<QuestionInput>) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestError('Invalid question id');
    const question = await Question.findById(id);
    if (!question) throw new NotFoundError('Question', id);
    Object.assign(question, input);
    if (input.topicId || input.trackSlug) {
      await assertTopicForTrack(String(question.topicId), question.trackSlug);
    }
    await question.validate();
    return question.save();
  }

  async remove(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestError('Invalid question id');
    const result = await Question.findByIdAndDelete(id);
    if (!result) throw new NotFoundError('Question', id);
  }

  async bulkImport(input: { format: 'json' | 'csv'; content: string; dryRun: boolean }) {
    let records: unknown[];
    if (input.format === 'json') {
      try {
        const parsed: unknown = JSON.parse(input.content);
        records = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        throw new BadRequestError('Import content is not valid JSON');
      }
    } else {
      records = parse(input.content, { columns: true, skip_empty_lines: true }).map(
        (record: Record<string, string>) => normalizeCsvRecord(record)
      );
    }
    const errors: Array<{ index: number; message: string }> = [];
    const valid: QuestionInput[] = [];
    for (const [index, record] of records.entries()) {
      try {
        if (!record || typeof record !== 'object') throw new Error('Record must be an object');
        const candidate = record as QuestionInput;
        if (!candidate.topicId || !candidate.trackSlug)
          throw new Error('trackSlug and topicId are required');
        await assertTopicForTrack(String(candidate.topicId), candidate.trackSlug);
        const question = new Question(candidate);
        await question.validate();
        valid.push(candidate);
      } catch (error) {
        errors.push({ index, message: error instanceof Error ? error.message : 'Invalid record' });
      }
    }
    if (errors.length > 0 || input.dryRun) {
      return { imported: 0, valid: valid.length, errors };
    }
    await Question.insertMany(valid);
    return { imported: valid.length, valid: valid.length, errors: [] };
  }
}

export const questionService = new QuestionService();
