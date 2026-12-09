import app from './app';

const DEFAULT_PORT = 3000;
const parsedPort = Number(process.env.PORT);
const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_PORT;

if (!process.env.VERCEL) {
  const server = app.listen(port, () => {
    console.log(`Satellite Telemetry API listening on port ${port}`);
  });

  const shutdown = (signal: string): void => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

export default app;
