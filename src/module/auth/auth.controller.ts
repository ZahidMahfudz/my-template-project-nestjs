import {
  Body,
  Controller,
  Headers,
  Logger,
  Post,
  Res,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  CreateAdminValidation,
  LoginValidation,
  RegisterValidation,
} from 'src/models/validations/auth.validation';
import {
  loginResponse,
  registerResponse,
  setupAdminResponse,
} from 'src/models/interfaces/auth.interface';

import type { Request, Response } from 'express';
import { LogoutGuard } from './guards/logout-auth.guard';
import { AuthGuard } from '@nestjs/passport';

@Controller('/auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  constructor(private authService: AuthService) {}

  @Post('/register')
  async register(
    @Body() payload: RegisterValidation,
  ): Promise<registerResponse> {
    this.logger.log(`attempt endpoint: /auth/register`);
    return await this.authService.registerNewUser(payload);
  }

  @Post('/secret-admin-setup')
  async createAdminAccount(
    @Headers('admin-setup-secret') adminSetupSecret: string,
    @Body() payload: CreateAdminValidation,
  ): Promise<setupAdminResponse> {
    this.logger.log(`attempt endpoint: /auth/secret-admin-setup`);
    return await this.authService.createAdminAccount(adminSetupSecret, payload);
  }

  @Post('/login')
  async login(
    @Body() payload: LoginValidation,
    @Res({ passthrough: true }) res: Response,
  ): Promise<loginResponse> {
    this.logger.log(`attempt endpoint: /auth/login`);

    const dataLogin = await this.authService.login(payload);

    res.cookie('refresh_token', dataLogin.tokens.refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/auth/refresh',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return dataLogin;
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res() res: Response) {
    this.logger.log(`attempt endpoint: /auth/refresh`);
    /* eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
    const refreshToken = (req as any).cookies?.refresh_token;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const tokens = await this.authService.refreshTokens(refreshToken);

    // set ulang refresh token baru
    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });

    return res.json({
      accessToken: tokens.accessToken,
    });
  }

  @UseGuards(AuthGuard('jwt-logout'), LogoutGuard)
  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // logout service
    await this.authService.logout(user.userId);

    // hapus cookie refresh token
    res.clearCookie('refresh_token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
    });

    return res.json({ message: 'Logged out successfully' });
  }
}
