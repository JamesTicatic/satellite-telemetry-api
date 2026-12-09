import { Request, Response, Router } from 'express';
import { openApiSpec, renderSwaggerUiHtml } from '../docs/openapi';

/**
 * Serves the raw OpenAPI 3.0 JSON document (`/openapi.json`) and
 * interactive Swagger UI explorer (`/api-docs`).
 */
export function createDocsRouter(): Router {
  const router = Router();

  router.get('/openapi.json', (_req: Request, res: Response) => {
    res.status(200).json(openApiSpec);
  });

  router.get('/api-docs', (_req: Request, res: Response) => {
    res.status(200).type('html').send(renderSwaggerUiHtml('/openapi.json'));
  });

  return router;
}
