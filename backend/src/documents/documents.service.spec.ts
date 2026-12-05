import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ParseEnumPipe,
} from '@nestjs/common';
import { vi } from 'vitest';
import { DocumentKind } from './document-record.entity.js';
import { DocumentsService } from './documents.service.js';

// Document service is tested the same way as the review service: create a fake repository and pass it to the service constructor.
describe('DocumentsService', () => {
  it('returns all documents, newest first', async () => {
    // Two fake documents standing in for rows in PostgreSQL.
    const documents = [
      { id: 2, originalName: 'invoice-2.pdf', documentType: 'INVOICE' },
      { id: 1, originalName: 'po-1.pdf', documentType: 'PURCHASE_ORDER' },
    ];

    // Fake repository whose find() returns those documents.
    const fakeRepository = {
      find: vi.fn().mockResolvedValue(documents),
    };

    const service = new DocumentsService(fakeRepository as any);

    const result = await service.findAll();

    // The service should pass the list straight through...
    expect(result).toEqual(documents);
    // ...and ask the repository to sort by upload time, newest first.
    expect(fakeRepository.find).toHaveBeenCalledWith({
      order: { uploadedAt: 'DESC' },
    });
  });

  it('refuses a file that has already been uploaded', async () => {
    // Fake repository that says a file with the same fingerprint already exists.
    const fakeRepository = {
      existsBy: vi.fn().mockResolvedValue(true),
      save: vi.fn(),
    };

    const service = new DocumentsService(fakeRepository as any);

    // A fake PDF, shaped like the file the controller passes in.
    const file = {
      originalname: 'invoice-1.pdf',
      mimetype: 'application/pdf',
      size: 4,
      buffer: Buffer.from('%PDF'),
    };

    // The upload should fail with 409 Conflict...
    await expect(
      service.upload(file, DocumentKind.INVOICE),
    ).rejects.toBeInstanceOf(ConflictException);
    // ...and nothing new should be saved.
    expect(fakeRepository.save).not.toHaveBeenCalled();
  });

  it('throws 404 Not Found when deleting a document that does not exist', async () => {
    // Fake repository that finds nothing.
    const fakeRepository = {
      findOneBy: vi.fn().mockResolvedValue(null),
    };

    const service = new DocumentsService(fakeRepository as any);

    await expect(service.remove(99)).rejects.toBeInstanceOf(NotFoundException);
  });
});

// The controller checks documentType with this same pipe before the service runs.
describe('documentType check', () => {
  const pipe = new ParseEnumPipe(DocumentKind);

  it('accepts INVOICE and PURCHASE_ORDER', async () => {
    await expect(pipe.transform('INVOICE', { type: 'body' })).resolves.toBe(
      'INVOICE',
    );
    await expect(
      pipe.transform('PURCHASE_ORDER', { type: 'body' }),
    ).resolves.toBe('PURCHASE_ORDER');
  });

  it('rejects an unknown document type with 400 Bad Request', async () => {
    await expect(
      pipe.transform('RECEIPT', { type: 'body' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
