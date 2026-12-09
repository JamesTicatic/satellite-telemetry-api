import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../src/app';

describe('Satellite Telemetry REST API', () => {
  let app: Express;

  const validPayload = {
    satelliteId: 'SAT-001',
    timestamp: '2026-01-15T10:30:00Z',
    altitude: 540.5,
    velocity: 7.66,
    status: 'healthy',
  };

  beforeEach(() => {
    app = createApp();
  });

  describe('GET /health', () => {
    it('returns 200 OK with service status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('POST /telemetry', () => {
    it('creates a telemetry entry and persists it in memory', async () => {
      const createRes = await request(app).post('/telemetry').send(validPayload);

      expect(createRes.status).toBe(201);
      expect(createRes.body).toMatchObject(validPayload);
      expect(typeof createRes.body.id).toBe('string');
      expect(createRes.body.id.length).toBeGreaterThan(0);

      const getRes = await request(app).get(`/telemetry/${createRes.body.id}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body).toEqual(createRes.body);
    });

    it('rejects an invalid ISO 8601 timestamp with 400', async () => {
      const response = await request(app)
        .post('/telemetry')
        .send({ ...validPayload, timestamp: '2026-02-30T10:30:00Z' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'timestamp' })])
      );
    });

    it('rejects non-positive altitude and velocity with 400', async () => {
      const response = await request(app)
        .post('/telemetry')
        .send({ ...validPayload, altitude: -10, velocity: 0 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'altitude' }),
          expect.objectContaining({ field: 'velocity' }),
        ])
      );
    });

    it('rejects malformed JSON with 400', async () => {
      const response = await request(app)
        .post('/telemetry')
        .set('Content-Type', 'application/json')
        .send('{"satelliteId": "SAT-001",');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Bad Request',
        message: 'Malformed JSON in request body',
      });
    });
  });

  describe('GET /telemetry', () => {
    beforeEach(async () => {
      const entries = [
        {
          satelliteId: 'SAT-001',
          timestamp: '2026-01-15T10:00:00Z',
          altitude: 540,
          velocity: 7.6,
          status: 'healthy',
        },
        {
          satelliteId: 'SAT-001',
          timestamp: '2026-01-15T10:05:00Z',
          altitude: 538,
          velocity: 7.62,
          status: 'critical',
        },
        {
          satelliteId: 'SAT-002',
          timestamp: '2026-01-15T10:10:00Z',
          altitude: 620,
          velocity: 7.55,
          status: 'healthy',
        },
        {
          satelliteId: 'SAT-003',
          timestamp: '2026-01-15T10:15:00Z',
          altitude: 710,
          velocity: 7.48,
          status: 'critical',
        },
      ];

      for (const entry of entries) {
        await request(app).post('/telemetry').send(entry);
      }
    });

    it('returns all entries with default pagination metadata', async () => {
      const response = await request(app).get('/telemetry');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(4);
      expect(response.body.pagination).toEqual({
        page: 1,
        limit: 20,
        total: 4,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('filters by satelliteId', async () => {
      const response = await request(app).get('/telemetry?satelliteId=SAT-001');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data.every((item: { satelliteId: string }) => item.satelliteId === 'SAT-001')).toBe(
        true
      );
    });

    it('filters by status case-insensitively', async () => {
      const response = await request(app).get('/telemetry?status=CRITICAL');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(2);
      expect(response.body.data.every((item: { status: string }) => item.status === 'critical')).toBe(
        true
      );
    });

    it('combines satelliteId and status filters', async () => {
      const response = await request(app).get('/telemetry?satelliteId=SAT-001&status=critical');

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].satelliteId).toBe('SAT-001');
      expect(response.body.data[0].status).toBe('critical');
    });

    it('supports page and limit pagination', async () => {
      const page1 = await request(app).get('/telemetry?page=1&limit=2');
      const page2 = await request(app).get('/telemetry?page=2&limit=2');

      expect(page1.status).toBe(200);
      expect(page1.body.data).toHaveLength(2);
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 4,
        totalPages: 2,
        hasNextPage: true,
        hasPreviousPage: false,
      });

      expect(page2.status).toBe(200);
      expect(page2.body.data).toHaveLength(2);
      expect(page2.body.pagination).toEqual({
        page: 2,
        limit: 2,
        total: 4,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });

      const page1Ids = page1.body.data.map((e: { id: string }) => e.id);
      const page2Ids = page2.body.data.map((e: { id: string }) => e.id);
      expect(page1Ids).not.toEqual(page2Ids);
    });

    it('returns 400 for invalid pagination query parameters', async () => {
      const response = await request(app).get('/telemetry?page=0&limit=500');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation Error');
    });
  });

  describe('GET /telemetry/:id', () => {
    it('returns 404 when the entry does not exist', async () => {
      const response = await request(app).get('/telemetry/non-existent-id');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Not Found');
    });
  });

  describe('DELETE /telemetry/:id', () => {
    it('deletes an existing entry and returns 204', async () => {
      const created = await request(app).post('/telemetry').send(validPayload);
      const { id } = created.body;

      const deleteRes = await request(app).delete(`/telemetry/${id}`);
      expect(deleteRes.status).toBe(204);

      const getRes = await request(app).get(`/telemetry/${id}`);
      expect(getRes.status).toBe(404);
    });

    it('returns 404 when attempting to delete a non-existent entry', async () => {
      const response = await request(app).delete('/telemetry/non-existent-id');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Not Found');
    });
  });

  describe('OpenAPI & Swagger UI documentation', () => {
    it('serves a valid OpenAPI 3.0.3 JSON specification at GET /openapi.json', async () => {
      const response = await request(app).get('/openapi.json');

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(response.body.openapi).toBe('3.0.3');
      expect(response.body.info.title).toBe('Satellite Telemetry API');
      expect(response.body.paths).toHaveProperty('/health');
      expect(response.body.paths).toHaveProperty('/telemetry');
      expect(response.body.paths).toHaveProperty('/telemetry/{id}');
    });

    it('serves interactive Swagger UI HTML at both GET / and GET /api-docs', async () => {
      for (const path of ['/', '/api-docs']) {
        const response = await request(app).get(path);

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toMatch(/text\/html/);
        expect(response.text).toContain('SwaggerUIBundle');
        expect(response.text).toContain('/openapi.json');
      }
    });
  });

  describe('Unknown routes', () => {
    it('returns 404 JSON for unmatched endpoints', async () => {
      const response = await request(app).get('/unknown-route');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Not Found');
    });
  });
});
