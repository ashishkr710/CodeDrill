import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../utils/apiResponse.util.js';
import { curriculumService } from '../services/curriculum.service.js';
import type { TrackSlug } from '../models/content.model.js';
import { BadRequestError } from '../constants/errors.constant.js';

export class CurriculumController {
  async listTracks(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess({ res, data: await curriculumService.listTracks() });
    } catch (error) {
      next(error);
    }
  }

  async listTopics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const trackSlug = req.query.trackSlug as TrackSlug | undefined;
      sendSuccess({
        res,
        data: await curriculumService.listTopics(trackSlug)
      });
    } catch (error) {
      next(error);
    }
  }

  async getTopic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.params.slug) throw new BadRequestError('Topic slug is required');
      const trackSlug = req.query.trackSlug as TrackSlug | undefined;
      sendSuccess({
        res,
        data: await curriculumService.getTopic(req.params.slug, trackSlug)
      });
    } catch (error) {
      next(error);
    }
  }
}

export const curriculumController = new CurriculumController();
