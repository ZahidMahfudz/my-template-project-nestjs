import { Global, Module } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import { createLoggerOptions } from 'src/config/logger.config';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  imports: [WinstonModule.forRoot(createLoggerOptions())],
  controllers: [],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class CommonModule {}
