export class AppError extends Error {
  constructor(
    message: string,
    public statusCode = 500,
    public code?: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class OptimisticLockError extends Error {
  constructor(message = 'Resource was modified by another transaction') {
    super(message);
    this.name = 'OptimisticLockError';
  }
}
