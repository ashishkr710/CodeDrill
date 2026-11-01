export type TrackSlug = "java-collections" | "dsa";

export interface TopicSummary {
  _id: string;
  trackSlug: TrackSlug;
  slug: string;
  title: string;
  description: string;
  displayOrder: number;
  estimatedReadTimeMinutes: number;
}

export interface CheatSheetEntry {
  operation: string;
  averageTime: string;
  worstTime: string;
  spaceComplexity: string;
  notes: string;
}

export interface Topic extends TopicSummary {
  markdownContent: string;
  cheatSheet: CheatSheetEntry[];
  prerequisites: string[];
}

export interface Track {
  slug: TrackSlug;
  title: string;
  description: string;
  iconName: string;
  displayOrder: number;
  totalTopics: number;
  totalQuestions: number;
  topics: TopicSummary[];
}

interface ApiEnvelope<T> {
  data: T;
  error?: { message: string };
}

const baseUrl =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`);
  const body = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok) throw new Error(body.error?.message || "Request failed");
  return body.data;
}

export const curriculumService = {
  listTracks: () => get<Track[]>("/tracks"),
  listTopics: (trackSlug: TrackSlug) =>
    get<TopicSummary[]>(`/topics?trackSlug=${trackSlug}`),
  getTopic: (trackSlug: TrackSlug, slug: string) =>
    get<Topic>(`/topics/${encodeURIComponent(slug)}?trackSlug=${trackSlug}`),
};
