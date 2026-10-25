import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { questionController } from '../controllers/question.controller.js';
import {
  bulkImportSchema,
  questionCreateSchema,
  questionListSchema,
  questionUpdateSchema
} from '../schemas/question.schema.js';

export const questionRouter = Router();
questionRouter.use(authenticate, requireAdmin);
questionRouter.get('/', validateRequest(questionListSchema), (req, res, next) =>
  questionController.list(req, res, next)
);
questionRouter.post('/', validateRequest(questionCreateSchema), (req, res, next) =>
  questionController.create(req, res, next)
);
questionRouter.patch('/:id', validateRequest(questionUpdateSchema), (req, res, next) =>
  questionController.update(req, res, next)
);
questionRouter.delete('/:id', (req, res, next) => questionController.remove(req, res, next));
questionRouter.post('/bulk-import', validateRequest(bulkImportSchema), (req, res, next) =>
  questionController.bulkImport(req, res, next)
);
