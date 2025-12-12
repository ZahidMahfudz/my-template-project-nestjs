// src/module/auth/guards/logout.guard.ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class LogoutGuard extends AuthGuard('jwt-logout') {}
