import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app.js';
import { curriculumService } from '../../src/services/curriculum.service.js';

describe('Curriculum API', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists tracks with their ordered topic summaries', async () => {
    vi.spyOn(curriculumService, 'listTracks').mockResolvedValue([
      {
        slug: 'java-collections',
        title: 'Java Collections',
        topics: [
          {
            slug: 'lists-fundamentals',
            title: 'List Implementations',
            displayOrder: 0
          }
        ]
      }
    ]);

    const response = await request(app).get('/api/v1/tracks');

    expect(response.status).toBe(200);
    expect(response.body.data[0].slug).toBe('java-collections');
    expect(response.body.data[0].topics[0].slug).toBe('lists-fundamentals');
  });

  it('lists topics for a valid track', async () => {
    const listTopics = vi.spyOn(curriculumService, 'listTopics').mockResolvedValue([]);

    const response = await request(app).get('/api/v1/topics?trackSlug=dsa');

    expect(response.status).toBe(200);
    expect(listTopics).toHaveBeenCalledWith('dsa');
    expect(response.body.data).toEqual([]);
  });

  it('rejects an invalid track filter', async () => {
    const response = await request(app).get('/api/v1/topics?trackSlug=unknown');

    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);
  });

  it('returns a complete topic guide by slug', async () => {
    vi.spyOn(curriculumService, 'getTopic').mockResolvedValue({
      slug: 'sliding-window',
      markdownContent: '# Sliding Window',
      cheatSheet: [{ operation: 'scan', averageTime: 'O(n)' }]
    });

    const response = await request(app).get('/api/v1/topics/sliding-window');

    expect(response.status).toBe(200);
    expect(response.body.data.markdownContent).toContain('Sliding Window');
    expect(response.body.data.cheatSheet).toHaveLength(1);
  });
});
