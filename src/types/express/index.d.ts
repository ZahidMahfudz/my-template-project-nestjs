import { JWTPayload } from 'src/models/interfaces/auth.interface';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

export {};
