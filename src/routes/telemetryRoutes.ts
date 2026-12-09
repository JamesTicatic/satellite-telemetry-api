import { Router } from 'express';
import { TelemetryController } from '../controllers/telemetryController';

/**
 * Registers RESTful routes for the /telemetry resource.
 */
export function createTelemetryRouter(controller: TelemetryController): Router {
  const router = Router();

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/:id', controller.getById);
  router.delete('/:id', controller.remove);

  return router;
}
