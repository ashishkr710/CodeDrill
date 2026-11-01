import { NotFoundError } from '../constants/errors.constant.js';
import { Topic, Track, type TrackSlug } from '../models/content.model.js';

const topicSummaryProjection = {
  _id: 1,
  trackSlug: 1,
  slug: 1,
  title: 1,
  description: 1,
  displayOrder: 1,
  estimatedReadTimeMinutes: 1
} as const;

export class CurriculumService {
  async listTracks(): Promise<unknown[]> {
    const tracks = await Track.find({}).sort({ displayOrder: 1 }).lean();
    const topics = await Topic.find({})
      .select(topicSummaryProjection)
      .sort({ trackSlug: 1, displayOrder: 1 })
      .lean();

    return tracks.map((track) => ({
      ...track,
      topics: topics.filter((topic) => topic.trackSlug === track.slug)
    }));
  }

  async listTopics(trackSlug?: TrackSlug): Promise<unknown[]> {
    const query = trackSlug ? { trackSlug } : {};
    return Topic.find(query).select(topicSummaryProjection).sort({ displayOrder: 1 }).lean();
  }

  async getTopic(slug: string, trackSlug?: TrackSlug): Promise<unknown> {
    const topic = await Topic.findOne({
      slug: slug.toLowerCase(),
      ...(trackSlug ? { trackSlug } : {})
    }).lean();

    if (!topic) throw new NotFoundError('Topic', slug);
    return topic;
  }
}

export const curriculumService = new CurriculumService();
