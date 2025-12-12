import { Controller, Get, Req, UseGuards, Logger } from '@nestjs/common';
import { ContohService } from './contoh.service';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from 'src/common/decorator/roles.decorator';
import { UserRole } from 'src/models/enum/user-role.enum';
import { JWTPayload } from 'src/models/interfaces/auth.interface';
import type { Request } from 'express';

@Controller('/contoh')
export class ContohController {
  private readonly logger = new Logger(ContohController.name);
  constructor(private readonly contohService: ContohService) {}

  @Get('/admin-only')
  @UseGuards(AuthGuard('jwt-access'), RolesGuard)
  @Roles(UserRole.ADMIN)
  adminOnlyEndpoint(@Req() req: Request) {
    this.logger.log(`attempt endpoint: /contoh/admin-only`);
    const user = req.user as JWTPayload;
    return this.contohService.adminOnly(user);
  }

  @Get('/multi-role')
  @UseGuards(AuthGuard('jwt-access'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.USER)
  multiRoleEndpoint(@Req() req: Request) {
    const user = req.user as JWTPayload;
    return this.contohService.multiRole(user);
  }
}
