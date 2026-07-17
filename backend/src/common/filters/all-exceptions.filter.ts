import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response, Request } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    // Log the full error stack details locally for server-side debugging
    this.logger.error(
      `[AllExceptionsFilter] URL: ${request.url} METHOD: ${request.method} IP: ${request.ip}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    const isObject = typeof message === 'object' && message !== null;
    const responseMessage = isObject
      ? (message as { message?: string | string[] }).message || 'Internal server error'
      : message;

    // In production or custom runs, never return database schema errors, raw query traces, or path names
    const cleanMessage =
      status === HttpStatus.INTERNAL_SERVER_ERROR
        ? 'Internal server error'
        : Array.isArray(responseMessage)
          ? responseMessage.join(', ')
          : String(responseMessage);

    response.status(status).json({
      statusCode: status,
      message: cleanMessage,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
