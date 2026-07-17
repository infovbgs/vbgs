import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  // rawBody: true exposes req.rawBody alongside the normal parsed req.body,
  // needed to verify the Razorpay webhook's HMAC signature - signing the
  // already-parsed/re-serialized JSON would not byte-for-byte match what
  // Razorpay actually signed.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });

  // Trust proxy for rate limiting behind reverse proxies (like Cloudflare/Nginx/Load Balancers)
  app.set('trust proxy', 1);

  // Secure HTTP headers with helmet middleware
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.useStaticAssets(join(process.cwd(), 'public'), {
    prefix: '/public/',
  });

  // Enable global exception filter to sanitize production errors
  app.useGlobalFilters(new AllExceptionsFilter());

  // Enable validation pipe globally
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Set API prefix
  app.setGlobalPrefix('api/v1');

  // Enable CORS, restricted to the actual frontend origin(s) rather than
  // reflecting any origin that asks.
  const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim());
  app.enableCors({ origin: allowedOrigins, credentials: true });

  const port = process.env.PORT ?? 5000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}/api`);
}
bootstrap().catch((err) => {
  console.error('Bootstrap failed to start application:', err);
  process.exit(1);
});
