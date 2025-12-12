// src/module/auth/guards/roles.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from 'src/common/decorator/roles.decorator';
import { UserRole } from 'src/models/enum/user-role.enum';
import { JWTPayload } from 'src/models/interfaces/auth.interface';

interface RequestWithUser extends Request {
  user?: JWTPayload;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Jika endpoint tidak punya decorator @Roles(), izinkan
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<RequestWithUser>();

    if (!req.user) {
      throw new UnauthorizedException('User not found in request');
    }

    // Validasi role
    const userRole = req.user.role;

    if (!requiredRoles.includes(userRole)) {
      throw new ForbiddenException('Insufficient role permission');
    }

    return true;
  }
}
