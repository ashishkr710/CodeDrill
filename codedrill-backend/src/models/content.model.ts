import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type TrackSlug = 'java-collections' | 'dsa';
export type QuestionType =
  'mcq' | 'output_prediction' | 'fill_in_the_blank' | 'coding' | 'interview_short_answer';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface ITrack {
  slug: TrackSlug;
  title: string;
  description: string;
  iconName: string;
  displayOrder: number;
  totalTopics: number;
  totalQuestions: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITrackDocument extends ITrack, Document {}
export type ITrackModel = Model<ITrackDocument>;

export interface ICheatSheetEntry {
  operation: string;
  averageTime: string;
  worstTime: string;
  spaceComplexity: string;
  notes: string;
}

export interface ITopic {
  trackSlug: TrackSlug;
  slug: string;
  title: string;
  description: string;
  displayOrder: number;
  markdownContent: string;
  cheatSheet: ICheatSheetEntry[];
  prerequisites: Types.ObjectId[];
  estimatedReadTimeMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITopicDocument extends ITopic, Document {}
export type ITopicModel = Model<ITopicDocument>;

export interface IMcqData {
  isMultiSelect: boolean;
  options: Array<{ id: string; text: string; codeSnippet?: string }>;
}

export interface IMcqSolution {
  correctOptionIds: string[];
  explanation: string;
  optionExplanations: Record<string, string>;
}

export interface IOutputPredictionData {
  codeSnippet: string;
  isMultipleChoice: boolean;
  options?: Array<{ id: string; text: string }>;
}

export interface IOutputPredictionSolution {
  expectedOutput: string;
  correctOptionId?: string;
  explanation: string;
}

export interface IFillInTheBlankData {
  codeWithBlanks: string;
  blanks: Array<{ id: string; placeholderHint: string }>;
}

export interface IFillInTheBlankSolution {
  acceptedAnswers: Record<string, string[]>;
  explanation: string;
}

export interface ICodingData {
  starterCode: { java: string; javascript?: string; python?: string };
  driverCode: { java: string };
  sampleTestCases: Array<{ input: string; expectedOutput: string; explanation?: string }>;
  constraints: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
}

export interface ICodingSolution {
  referenceSolution: { java: string };
  hiddenTestCases: Array<{ input: string; expectedOutput: string; weight?: number }>;
  complexityAnalysis: { time: string; space: string; notes: string };
}

export interface IInterviewShortAnswerData {
  suggestedTimeMinutes: number;
  keyConceptsToCover: string[];
}

export interface IInterviewShortAnswerSolution {
  modelAnswerMarkdown: string;
  evaluationRubric: Array<{ criterion: string; points: number }>;
}

export type QuestionData =
  IMcqData | IOutputPredictionData | IFillInTheBlankData | ICodingData | IInterviewShortAnswerData;
export type QuestionSolution =
  | IMcqSolution
  | IOutputPredictionSolution
  | IFillInTheBlankSolution
  | ICodingSolution
  | IInterviewShortAnswerSolution;

export interface IQuestion {
  trackSlug: TrackSlug;
  topicId: Types.ObjectId;
  type: QuestionType;
  title: string;
  difficulty: Difficulty;
  prompt: string;
  companyTags: string[];
  hints: string[];
  typeSpecificData: QuestionData;
  solutionData: QuestionSolution;
  stats: {
    totalAttempts: number;
    totalPassed: number;
    acceptanceRate: number;
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuestionDocument extends IQuestion, Document {}
export type IQuestionModel = Model<IQuestionDocument>;

const trackSlugs: TrackSlug[] = ['java-collections', 'dsa'];
const questionTypes: QuestionType[] = [
  'mcq',
  'output_prediction',
  'fill_in_the_blank',
  'coding',
  'interview_short_answer'
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasNonEmptyString(value: Record<string, unknown>, key: string): boolean {
  return typeof value[key] === 'string' && value[key].trim().length > 0;
}

function hasString(value: Record<string, unknown>, key: string): boolean {
  return typeof value[key] === 'string';
}

function hasStringArray(value: Record<string, unknown>, key: string): boolean {
  return Array.isArray(value[key]) && value[key].every((item) => typeof item === 'string');
}

function validateQuestionPayload(
  type: QuestionType,
  payload: unknown,
  isSolution: boolean
): boolean {
  if (!isRecord(payload)) return false;

  switch (type) {
    case 'mcq':
      if (isSolution) {
        return (
          hasStringArray(payload, 'correctOptionIds') &&
          hasNonEmptyString(payload, 'explanation') &&
          isRecord(payload.optionExplanations)
        );
      }
      return (
        typeof payload.isMultiSelect === 'boolean' &&
        Array.isArray(payload.options) &&
        payload.options.length >= 2 &&
        payload.options.every(
          (option) =>
            isRecord(option) && hasNonEmptyString(option, 'id') && hasNonEmptyString(option, 'text')
        )
      );
    case 'output_prediction':
      if (isSolution) {
        return hasString(payload, 'expectedOutput') && hasNonEmptyString(payload, 'explanation');
      }
      return (
        hasNonEmptyString(payload, 'codeSnippet') && typeof payload.isMultipleChoice === 'boolean'
      );
    case 'fill_in_the_blank':
      if (isSolution) {
        return isRecord(payload.acceptedAnswers) && hasNonEmptyString(payload, 'explanation');
      }
      return (
        hasNonEmptyString(payload, 'codeWithBlanks') &&
        Array.isArray(payload.blanks) &&
        payload.blanks.length > 0
      );
    case 'coding':
      if (isSolution) {
        return (
          isRecord(payload.referenceSolution) &&
          isRecord(payload.complexityAnalysis) &&
          Array.isArray(payload.hiddenTestCases)
        );
      }
      return (
        isRecord(payload.starterCode) &&
        isRecord(payload.driverCode) &&
        Array.isArray(payload.sampleTestCases) &&
        Array.isArray(payload.constraints) &&
        typeof payload.timeLimitMs === 'number' &&
        typeof payload.memoryLimitMb === 'number'
      );
    case 'interview_short_answer':
      if (isSolution) {
        return (
          hasNonEmptyString(payload, 'modelAnswerMarkdown') &&
          Array.isArray(payload.evaluationRubric)
        );
      }
      return (
        typeof payload.suggestedTimeMinutes === 'number' &&
        Array.isArray(payload.keyConceptsToCover) &&
        payload.keyConceptsToCover.length > 0
      );
  }
}

const trackSchema = new Schema<ITrackDocument, ITrackModel>(
  {
    slug: { type: String, enum: trackSlugs, required: true, unique: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    iconName: { type: String, required: true, trim: true, maxlength: 50 },
    displayOrder: { type: Number, required: true, min: 0 },
    totalTopics: { type: Number, default: 0, min: 0 },
    totalQuestions: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

const cheatSheetEntrySchema = new Schema<ICheatSheetEntry>(
  {
    operation: { type: String, required: true, trim: true },
    averageTime: { type: String, required: true, trim: true },
    worstTime: { type: String, required: true, trim: true },
    spaceComplexity: { type: String, required: true, trim: true },
    notes: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const topicSchema = new Schema<ITopicDocument, ITopicModel>(
  {
    trackSlug: { type: String, enum: trackSlugs, required: true, index: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    displayOrder: { type: Number, required: true, min: 0 },
    markdownContent: { type: String, default: '' },
    cheatSheet: { type: [cheatSheetEntrySchema], default: [] },
    prerequisites: [{ type: Schema.Types.ObjectId, ref: 'Topic' }],
    estimatedReadTimeMinutes: { type: Number, required: true, min: 1, max: 240 }
  },
  { timestamps: true }
);

topicSchema.index({ trackSlug: 1, slug: 1 }, { unique: true });
topicSchema.index({ trackSlug: 1, displayOrder: 1 });

const questionSchema = new Schema<IQuestionDocument, IQuestionModel>(
  {
    trackSlug: { type: String, enum: trackSlugs, required: true },
    topicId: { type: Schema.Types.ObjectId, ref: 'Topic', required: true },
    type: { type: String, enum: questionTypes, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
    prompt: { type: String, required: true, trim: true },
    companyTags: { type: [String], default: [] },
    hints: { type: [String], default: [] },
    typeSpecificData: { type: Schema.Types.Mixed, required: true },
    solutionData: { type: Schema.Types.Mixed, required: true },
    stats: {
      totalAttempts: { type: Number, default: 0, min: 0 },
      totalPassed: { type: Number, default: 0, min: 0 },
      acceptanceRate: { type: Number, default: 0, min: 0, max: 100 }
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

questionSchema.index({ trackSlug: 1, topicId: 1, difficulty: 1, type: 1 });
questionSchema.index({ companyTags: 1 });
questionSchema.index({ isActive: 1, createdAt: -1 });

questionSchema.pre('validate', function (next) {
  if (!validateQuestionPayload(this.type, this.typeSpecificData, false)) {
    this.invalidate('typeSpecificData', `Invalid payload for question type "${this.type}"`);
  }
  if (!validateQuestionPayload(this.type, this.solutionData, true)) {
    this.invalidate('solutionData', `Invalid solution for question type "${this.type}"`);
  }
  if (this.stats.totalPassed > this.stats.totalAttempts) {
    this.invalidate('stats.totalPassed', 'Total passed cannot exceed total attempts');
  }
  next();
});

export const Track = mongoose.model<ITrackDocument, ITrackModel>('Track', trackSchema);
export const Topic = mongoose.model<ITopicDocument, ITopicModel>('Topic', topicSchema);
export const Question = mongoose.model<IQuestionDocument, IQuestionModel>(
  'Question',
  questionSchema
);
