// src/common/errors/app-error.ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode?: string;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode = 500,
    errorCode?: string,
    isOperational = true,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = isOperational;

    // memperbaiki rantai prototype agar instanceof bekerja
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
