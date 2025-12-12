import { Module } from '@nestjs/common';
import { CommonModule } from './common/common.module';
import { AllExceptionFilter } from './common/error.filter';
import { AuthModule } from './module/auth/auth.module';
import { ContohModule } from './module/contoh/contoh.module';

@Module({
  imports: [CommonModule, AuthModule, ContohModule],
  controllers: [],
  providers: [
    {
      provide: 'APP_FILTER',
      useClass: AllExceptionFilter,
    },
  ],
})
export class AppModule {}
