/**
 * OpenAPI 3.0.3 specification for the Satellite Telemetry REST API.
 * Keeping the specification in TypeScript ensures it compiles directly into
 * `dist/` without fragile static YAML copying during Docker or `tsc` builds.
 */
export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Satellite Telemetry API',
    version: '1.0.0',
    description:
      'REST API for ingesting, querying, filtering, paginating, and deleting orbital satellite telemetry packets.',
  },
  servers: [
    {
      url: '/',
      description: 'Current API Host (Local or Production)',
    },
    {
      url: 'https://satellite-telemetry-api.vercel.app',
      description: 'Production Server (Vercel)',
    },
    {
      url: 'http://localhost:3000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    {
      name: 'Health',
      description: 'Service liveness and readiness probes',
    },
    {
      name: 'Telemetry',
      description: 'Satellite telemetry CRUD, filtering, and pagination endpoints',
    },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Service health check',
        operationId: 'getHealth',
        responses: {
          '200': {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: {
                      type: 'string',
                      example: 'ok',
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/telemetry': {
      get: {
        tags: ['Telemetry'],
        summary: 'Retrieve paginated satellite telemetry entries',
        operationId: 'listTelemetry',
        parameters: [
          {
            name: 'satelliteId',
            in: 'query',
            required: false,
            description: 'Filter by exact satellite identifier',
            schema: {
              type: 'string',
              example: 'ISS-ZARYA',
            },
          },
          {
            name: 'status',
            in: 'query',
            required: false,
            description: 'Filter by health status (case-insensitive, e.g., healthy, warning, critical)',
            schema: {
              type: 'string',
              example: 'healthy',
            },
          },
          {
            name: 'page',
            in: 'query',
            required: false,
            description: '1-based page number',
            schema: {
              type: 'integer',
              minimum: 1,
              default: 1,
            },
          },
          {
            name: 'limit',
            in: 'query',
            required: false,
            description: 'Maximum records returned per page (1–100)',
            schema: {
              type: 'integer',
              minimum: 1,
              maximum: 100,
              default: 20,
            },
          },
        ],
        responses: {
          '200': {
            description: 'Paginated list of telemetry entries',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/PaginatedTelemetryResponse',
                },
              },
            },
          },
          '400': {
            description: 'Invalid query parameters',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['Telemetry'],
        summary: 'Add a new satellite telemetry entry',
        operationId: 'createTelemetry',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/CreateTelemetryInput',
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Telemetry entry created',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/TelemetryEntry',
                },
              },
            },
          },
          '400': {
            description: 'Validation error or malformed JSON',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
              },
            },
          },
        },
      },
    },
    '/telemetry/{id}': {
      get: {
        tags: ['Telemetry'],
        summary: 'Retrieve a specific telemetry entry by ID',
        operationId: 'getTelemetryById',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Unique telemetry entry UUID',
            schema: {
              type: 'string',
              format: 'uuid',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Matching telemetry entry',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/TelemetryEntry',
                },
              },
            },
          },
          '404': {
            description: 'Telemetry entry not found',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
              },
            },
          },
        },
      },
      delete: {
        tags: ['Telemetry'],
        summary: 'Delete a specific telemetry entry by ID',
        operationId: 'deleteTelemetryById',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Unique telemetry entry UUID',
            schema: {
              type: 'string',
              format: 'uuid',
            },
          },
        ],
        responses: {
          '204': {
            description: 'Telemetry entry deleted',
          },
          '404': {
            description: 'Telemetry entry not found',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      CreateTelemetryInput: {
        type: 'object',
        required: ['satelliteId', 'timestamp', 'altitude', 'velocity', 'status'],
        properties: {
          satelliteId: {
            type: 'string',
            minLength: 1,
            example: 'ISS-ZARYA',
          },
          timestamp: {
            type: 'string',
            format: 'date-time',
            description: 'Valid ISO 8601 datetime with timezone (Z or ±HH:MM)',
            example: '2026-01-15T10:30:00Z',
          },
          altitude: {
            type: 'number',
            exclusiveMinimum: true,
            minimum: 0,
            description: 'Orbital altitude in kilometers (> 0)',
            example: 418.4,
          },
          velocity: {
            type: 'number',
            exclusiveMinimum: true,
            minimum: 0,
            description: 'Orbital velocity in kilometers per second (> 0)',
            example: 7.66,
          },
          status: {
            type: 'string',
            minLength: 1,
            description: 'Satellite health status (e.g., healthy, warning, critical)',
            example: 'healthy',
          },
        },
      },
      TelemetryEntry: {
        allOf: [
          {
            type: 'object',
            required: ['id'],
            properties: {
              id: {
                type: 'string',
                format: 'uuid',
                example: '550e8400-e29b-41d4-a716-446655440000',
              },
            },
          },
          {
            $ref: '#/components/schemas/CreateTelemetryInput',
          },
        ],
      },
      PaginationMeta: {
        type: 'object',
        required: [
          'page',
          'limit',
          'total',
          'totalPages',
          'hasNextPage',
          'hasPreviousPage',
        ],
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
          total: { type: 'integer', example: 1 },
          totalPages: { type: 'integer', example: 1 },
          hasNextPage: { type: 'boolean', example: false },
          hasPreviousPage: { type: 'boolean', example: false },
        },
      },
      PaginatedTelemetryResponse: {
        type: 'object',
        required: ['data', 'pagination'],
        properties: {
          data: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/TelemetryEntry',
            },
          },
          pagination: {
            $ref: '#/components/schemas/PaginationMeta',
          },
        },
      },
      ValidationIssue: {
        type: 'object',
        required: ['field', 'message'],
        properties: {
          field: { type: 'string', example: 'altitude' },
          message: { type: 'string', example: 'altitude must be a positive number' },
        },
      },
      ErrorResponse: {
        type: 'object',
        required: ['error', 'message'],
        properties: {
          error: { type: 'string', example: 'Validation Error' },
          message: { type: 'string', example: 'Invalid telemetry payload' },
          details: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/ValidationIssue',
            },
          },
        },
      },
    },
  },
} as const;

/**
 * Generates an interactive Swagger UI HTML page pointing to `/openapi.json`.
 */
export function renderSwaggerUiHtml(specUrl = '/openapi.json'): string {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Satellite Telemetry API — OpenAPI Docs</title>
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css"
    />
    <style>
      body { margin: 0; background: #fafafa; }
      .topbar { display: none; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = function () {
        window.ui = SwaggerUIBundle({
          url: ${JSON.stringify(specUrl)},
          dom_id: '#swagger-ui',
          deepLinking: true,
          displayRequestDuration: true,
          tryItOutEnabled: true
        });
      };
    </script>
  </body>
</html>`;
}
