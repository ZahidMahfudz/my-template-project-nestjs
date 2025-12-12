// src/common/error.filter.ts
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ValidationError } from 'class-validator';
import { Prisma } from '@prisma/client';
import { AppError } from './app-error';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Logger as WinstonLogger } from 'winston';

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly logger: WinstonLogger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    // Default unknown error
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorType = 'UnknownError';
    let errorCode: string | undefined = undefined;
    let stack: string | undefined = undefined;

    //
    // ─────────────────────────────────────────────
    //   PRISMA ERROR
    // ─────────────────────────────────────────────
    //
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      errorType = 'PrismaError';
      status = HttpStatus.BAD_REQUEST;
      stack = exception.stack;
      errorCode = exception.code;

      switch (exception.code) {
        case 'P2002':
          status = HttpStatus.CONFLICT;
          message = 'Unique constraint failed';
          break;

        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          message = 'Record not found';
          break;

        default:
          message = exception.message;
      }
    }

    //
    // ─────────────────────────────────────────────
    //   CUSTOM APP ERROR (AppError)
    // ─────────────────────────────────────────────
    //
    else if (exception instanceof AppError) {
      errorType = 'AppError';
      status = exception.statusCode;
      message = exception.message;
      stack = exception.stack;
      errorCode = exception.errorCode;
    }

    //
    // ─────────────────────────────────────────────
    //   NEST HTTP EXCEPTION
    // ─────────────────────────────────────────────
    //
    else if (exception instanceof HttpException) {
      errorType = 'HttpException';
      status = exception.getStatus();
      stack = exception.stack;

      const response = exception.getResponse();

      if (typeof response === 'string') {
        message = response;
      } else if (typeof response === 'object' && response !== null) {
        const r = response as Record<string, unknown>;
        const msg = r['message'];

        if (Array.isArray(msg)) {
          message = msg.join(', ');
        } else if (typeof msg === 'string') {
          message = msg;
        } else {
          message = exception.message;
        }
      }
    }

    //
    // ─────────────────────────────────────────────
    //   CLASS VALIDATOR ERROR (DTO Validation)
    // ─────────────────────────────────────────────
    //
    else if (
      Array.isArray(exception) &&
      exception.length > 0 &&
      exception[0] instanceof ValidationError
    ) {
      errorType = 'ValidationError';
      status = HttpStatus.BAD_REQUEST;

      const errors = exception as ValidationError[];
      message = errors
        .flatMap((e) => (e.constraints ? Object.values(e.constraints) : []))
        .join(', ');
    }

    //
    // ─────────────────────────────────────────────
    //   GENERIC NATIVE JS ERROR
    // ─────────────────────────────────────────────
    //
    else if (exception instanceof Error) {
      errorType = exception.name || 'Error';
      message = exception.message || 'Unexpected error';
      stack = exception.stack;
    }

    //
    // ─────────────────────────────────────────────
    //   LOG ERROR KE WINSTON
    // ─────────────────────────────────────────────
    //
    this.logger.error(message, {
      errorType,
      errorCode,
      status,
      url: req.url,
      method: req.method,
      body: req.body as unknown,
      stack,
    });

    //
    // ─────────────────────────────────────────────
    //   SEND RESPONSE KE CLIENT
    // ─────────────────────────────────────────────
    //
    res.status(status).json({
      success: false,
      statusCode: status,
      errorType,
      errorCode,
      message,
      path: req.url,
      timestamp: new Date().toISOString(),
    });
  }
}
