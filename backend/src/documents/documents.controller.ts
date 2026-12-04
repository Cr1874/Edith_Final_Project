import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  HttpCode,
  MaxFileSizeValidator,
  Param,
  ParseEnumPipe,
  ParseFilePipe,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentKind } from './document-record.entity.js';
import { DocumentsService, type UploadedPdf } from './documents.service.js';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

// Handles HTTP requests to /documents. The controller checks the request
// and passes it on; DocumentsService does the real work.
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  // GET /documents: list every uploaded document.
  @Get()
  findAll() {
    return this.documentsService.findAll();
  }

  // POST /documents: upload one PDF as multipart/form-data with two fields:
  // file: the PDF itself
  // documentType: INVOICE or PURCHASE_ORDER
  // If either field fails its check, Nest replies 400 Bad Request and upload() never runs.
  @Post()
  // FileInterceptor reads the "file" field out of the form so @UploadedFile can use it.
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_PDF_BYTES }),
          // Checks the file's content (it must start with %PDF), not just its name.
          new FileTypeValidator({ fileType: 'application/pdf' }),
        ],
      }),
    )
    file: UploadedPdf,
    // ParseEnumPipe only lets through values that are in the DocumentKind enum.
    @Body('documentType', new ParseEnumPipe(DocumentKind))
    documentType: DocumentKind,
  ) {
    return this.documentsService.upload(file, documentType);
  }

  // DELETE /documents/:id: delete one document and its file.
  @Delete(':id')
  @HttpCode(204) // 204 No Content: it worked, and there is nothing to send back
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.documentsService.remove(id);
  }
}
