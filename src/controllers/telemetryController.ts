import { NextFunction, Request, Response } from 'express';
import { TelemetryService } from '../services/telemetryService';
import {
  validateCreateTelemetry,
  validateTelemetryQuery,
} from '../validators/telemetryValidator';

/**
 * HTTP request handlers for the /telemetry resource.
 * Keeps Express-specific concerns separated from business logic in TelemetryService.
 */
export class TelemetryController {
  constructor(private readonly service: TelemetryService) {}

  list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const options = validateTelemetryQuery(req.query);
      const result = this.service.listTelemetry(options);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const input = validateCreateTelemetry(req.body);
      const created = this.service.addTelemetry(input);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  getById = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const entry = this.service.getTelemetryById(req.params.id);
      res.status(200).json(entry);
    } catch (error) {
      next(error);
    }
  };

  remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      this.service.deleteTelemetryById(req.params.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
