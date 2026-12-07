import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentRecord } from './document-record.entity.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';

// Groups everything for document uploads. AppModule imports this module to
// switch on the /documents endpoints. The controller handles HTTP requests and
// responses, and the service does the real work.
@Module({
  // The TypeOrmModule.forFeature() call makes the DocumentRecord entity available to the service.
  imports: [TypeOrmModule.forFeature([DocumentRecord])],
  controllers: [DocumentsController],
  providers: [DocumentsService],
})
export class DocumentsModule {}
