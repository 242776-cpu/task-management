import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let errors: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const body = res as Record<string, any>;
        message = body.message ?? exception.message;
        if (Array.isArray(body.message)) {
          errors = body.message;
          message = body.message[0] ?? 'Validation failed';
        } else if (body.errors) {
          errors = body.errors;
        }
      }
    } else if (exception instanceof EntityNotFoundError) {
      status = HttpStatus.NOT_FOUND;
      message = 'Requested record not found';
    } else if (exception instanceof QueryFailedError) {
      const pgCode = (exception as any).driverError?.code;
      if (pgCode === '23505') {
        status = HttpStatus.CONFLICT;
        message = 'A record with this unique value already exists';
      } else if (pgCode === '23503') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid foreign key reference';
      } else if (pgCode === '23514' || pgCode === '22P02') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Database constraint or format validation failed';
      } else {
        this.logger.error(`${request.method} ${request.url} -> ${exception.message}`, exception.stack);
      }
    } else if (
      typeof exception === 'object' &&
      exception !== null &&
      'name' in exception &&
      (exception as any).name === 'MulterError'
    ) {
      status = HttpStatus.BAD_REQUEST;
      message = (exception as any).message || 'File upload error';
    } else if (exception instanceof Error) {
      this.logger.error(`${request.method} ${request.url} -> ${exception.message}`, exception.stack);
    }

    response.status(status).json({
      statusCode: status,
      message,
      ...(errors ? { errors } : {}),
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
