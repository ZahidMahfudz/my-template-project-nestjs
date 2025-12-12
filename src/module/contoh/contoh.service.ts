import { Injectable } from '@nestjs/common';
import { JWTPayload } from 'src/models/interfaces/auth.interface';

@Injectable()
export class ContohService {
  adminOnly(user: JWTPayload) {
    return {
      message: 'ADMIN endpoint accessed successfully',
      user,
    };
  }

  multiRole(user: JWTPayload) {
    return {
      message: 'ADMIN or USER endpoint accessed successfully',
      user,
    };
  }
}
