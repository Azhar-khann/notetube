
import { Request, Response,  RequestHandler } from 'express';
import { z } from 'zod';
import logger from './logger';


type AsyncRequestHandler = (req: Request,res: Response) => Promise<void | Response>;

export const tryCatchWrapper = (handler: AsyncRequestHandler): RequestHandler => {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.info('Zod error', error.issues)
        res.status(400).json({ error: error.issues });
        return;
      }
      logger.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
};

   
