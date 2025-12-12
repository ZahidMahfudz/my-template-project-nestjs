import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Inject } from '@nestjs/common';
import { Logger as WinstonLogger } from 'winston';

@Injectable()
export class PrismaService
  extends PrismaClient<
    Prisma.PrismaClientOptions,
    'query' | 'info' | 'warn' | 'error'
  >
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER)
    private readonly winstonLogger: WinstonLogger,
  ) {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'warn' },
      ],
    });

    // ✅ Listener event Prisma
    this.$on('query', (event: Prisma.QueryEvent) => {
      this.winstonLogger.debug(`[PRISMA QUERY] ${event.query}`, {
        params: event.params,
        duration: event.duration,
      });
    });

    this.$on('error', (event: Prisma.LogEvent) => {
      this.winstonLogger.error(`[PRISMA ERROR] ${event.message}`);
    });

    this.$on('warn', (event: Prisma.LogEvent) => {
      this.winstonLogger.warn(`[PRISMA WARN] ${event.message}`);
    });
  }

  /** Lifecycle Hook — dipanggil ketika module pertama kali diinisialisasi */
  async onModuleInit() {
    await this.$connect();
    this.logger.log('✅ Prisma connected to database');
  }

  /** Lifecycle Hook — dipanggil ketika module dihancurkan */
  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.warn('🛑 Prisma disconnected from database');
  }
}
