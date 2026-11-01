import { Router } from 'express';
import { curriculumController } from '../controllers/curriculum.controller.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { curriculumTopicQuerySchema } from '../schemas/curriculum.schema.js';

export const curriculumRouter = Router();

curriculumRouter.get('/tracks', (req, res, next) =>
  curriculumController.listTracks(req, res, next)
);
curriculumRouter.get('/topics', validateRequest(curriculumTopicQuerySchema), (req, res, next) =>
  curriculumController.listTopics(req, res, next)
);
curriculumRouter.get(
  '/topics/:slug',
  validateRequest(curriculumTopicQuerySchema),
  (req, res, next) => curriculumController.getTopic(req, res, next)
);
