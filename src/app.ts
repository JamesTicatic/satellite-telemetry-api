import cors from 'cors';
import express, { Express, Request, Response } from 'express';
import { TelemetryController } from './controllers/telemetryController';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import {
  InMemoryTelemetryRepository,
  TelemetryRepository,
} from './repositories/telemetryRepository';
import { createDocsRouter } from './routes/docsRoutes';
import { createTelemetryRouter } from './routes/telemetryRoutes';
import { TelemetryService } from './services/telemetryService';

/**
 * Factory function that assembles the Express application with its dependencies.
 * Exporting a factory (rather than a singleton app) ensures every test suite can
 * spin up a clean, isolated instance without shared state or bound ports.
 */
export function createApp(
  repository: TelemetryRepository = new InMemoryTelemetryRepository()
): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use(createDocsRouter());

  const telemetryService = new TelemetryService(repository);
  const telemetryController = new TelemetryController(telemetryService);
  app.use('/telemetry', createTelemetryRouter(telemetryController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
