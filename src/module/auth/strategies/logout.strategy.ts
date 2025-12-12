// src/module/auth/strategies/logout.strategy.ts

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JWTPayload } from 'src/models/interfaces/auth.interface';

@Injectable()
export class LogoutStrategy extends PassportStrategy(Strategy, 'jwt-logout') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // HANYA dari header
      secretOrKey: process.env.JWT_ACCESS_SECRET,
    });
  }

  validate(payload: JWTPayload): JWTPayload {
    if (!payload) {
      throw new UnauthorizedException('Invalid or missing access token');
    }
    return payload; // dikirim ke request.user
  }
}
