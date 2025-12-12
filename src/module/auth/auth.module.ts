import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { AccessTokenStrategy } from './strategies/access.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LogoutStrategy } from './strategies/logout.strategy';

@Module({
  providers: [AuthService, AccessTokenStrategy, JwtStrategy, LogoutStrategy],
  controllers: [AuthController],
  exports: [],
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET_KEY || 'defaultSecretKey',
      signOptions: { expiresIn: '1h' },
    }),
  ],
})
export class AuthModule {}
