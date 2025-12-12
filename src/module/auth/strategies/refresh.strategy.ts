import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy as JwtStrategy } from 'passport-jwt';
import { Request } from 'express';
import { AuthService } from '../auth.service';
import { JWTPayload } from 'src/models/interfaces/auth.interface';

@Injectable()
export class RefreshStrategy extends PassportStrategy(
  JwtStrategy,
  'jwt-refresh',
) {
  constructor(private authService: AuthService) {
    super({
      jwtFromRequest: (req: Request) => {
        const token = req.cookies['refresh_token'];
        if (!token) throw new UnauthorizedException('Refresh token missing');
        return token;
      },
      secretOrKey: process.env.JWT_REFRESH_SECRET,
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: JWTPayload) {
    const refreshToken = req.cookies['refresh_token'];

    return {
      ...payload,
      refreshToken,
    };
  }
}
