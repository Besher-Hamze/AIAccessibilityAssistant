import { Module } from '@nestjs/common';
import { AiAgentService } from './ai-agent.service';
import { AiToolsService } from './ai-tools.service';
import { OpenAiService } from './openai.service';
import { AiController } from './ai.controller';
import { CustomersModule } from '../customers/customers.module';
import { ProductsModule } from '../products/products.module';
import { InvoicesModule } from '../invoices/invoices.module';

@Module({
  imports: [CustomersModule, ProductsModule, InvoicesModule],
  controllers: [AiController],
  providers: [AiAgentService, AiToolsService, OpenAiService],
  exports: [AiAgentService],
})
export class AiModule {}
