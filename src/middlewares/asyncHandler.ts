import { Request, Response, NextFunction, RequestHandler } from 'express';

// O Express 4 não captura erros de funções async: sem isto, o processo cai.
export const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<void>): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
