import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../utils/apiResponse.util.js';
import { questionService } from '../services/question.service.js';
import { BadRequestError } from '../constants/errors.constant.js';

export class QuestionController {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit, ...filters } = req.query as unknown as {
        page: number;
        limit: number;
        trackSlug?: string;
        topicId?: string;
        type?: string;
        difficulty?: string;
        search?: string;
      };
      const result = await questionService.list({
        page: page ?? 1,
        limit: limit ?? 20,
        ...filters
      });
      const totalPages = Math.ceil(result.total / (limit ?? 20));
      sendSuccess({
        res,
        data: result.items,
        pagination: {
          page: page ?? 1,
          limit: limit ?? 20,
          total: result.total,
          totalPages,
          hasNextPage: (page ?? 1) < totalPages,
          hasPrevPage: (page ?? 1) > 1
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess({
        res,
        statusCode: 201,
        data: await questionService.create(req.body),
        message: 'Question created'
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id;
      if (!id) throw new BadRequestError('Question id is required');
      sendSuccess({
        res,
        data: await questionService.update(id, req.body),
        message: 'Question updated'
      });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id;
      if (!id) throw new BadRequestError('Question id is required');
      await questionService.remove(id);
      sendSuccess({ res, message: 'Question deleted' });
    } catch (error) {
      next(error);
    }
  }

  async bulkImport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess({
        res,
        data: await questionService.bulkImport(req.body),
        message: 'Import validated'
      });
    } catch (error) {
      next(error);
    }
  }
}

export const questionController = new QuestionController();
