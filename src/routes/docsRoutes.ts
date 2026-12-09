import { Request, Response, Router } from 'express';
import { openApiSpec, renderSwaggerUiHtml } from '../docs/openapi';

/**
 * Serves the raw OpenAPI 3.0 JSON document (`/openapi.json`) and
 * interactive Swagger UI explorer at both `/` and `/api-docs`.
 */
export function createDocsRouter(): Router {
  const router = Router();

  const serveSwaggerUi = (_req: Request, res: Response): void => {
    res.status(200).type('html').send(renderSwaggerUiHtml('/openapi.json'));
  };

  router.get('/', serveSwaggerUi);
  router.get('/api-docs', serveSwaggerUi);

  router.get('/openapi.json', (_req: Request, res: Response) => {
    res.status(200).json(openApiSpec);
  });

  return router;
}
