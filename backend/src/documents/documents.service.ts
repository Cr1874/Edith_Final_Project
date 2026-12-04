import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rm, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DocumentKind, DocumentRecord } from './document-record.entity.js';

// Files are saved in backend/uploads, which .gitignore already excludes from Git.
const UPLOAD_DIR = join(process.cwd(), 'uploads');

// The parts of the uploaded file (from FileInterceptor) that this service uses.
export interface UploadedPdf {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class DocumentsService {
  constructor(
    // Nest provides the repository used to read and save document records.
    @InjectRepository(DocumentRecord)
    private readonly documentsRepository: Repository<DocumentRecord>,
  ) {}

  // Return every uploaded document, newest first.
  findAll(): Promise<DocumentRecord[]> {
    return this.documentsRepository.find({ order: { uploadedAt: 'DESC' } });
  }

  // The controller has already checked the file and the document type, so this method only has to store them.
  async upload(
    file: UploadedPdf,
    documentType: DocumentKind,
  ): Promise<DocumentRecord> {
    // 1. Refuse a file that has already been uploaded. The fingerprint depends only on
    //    the file's contents, so a renamed copy of the same PDF is still caught.
    const contentHash = createHash('sha256').update(file.buffer).digest('hex');
    if (await this.documentsRepository.existsBy({ contentHash })) {
      throw new ConflictException('This file has already been uploaded');
    }

    // 2. Save the file under a random name, so the user's filename never decides where on the disk it is written.
    const storedName = `${randomUUID()}.pdf`;
    const storedPath = join(UPLOAD_DIR, storedName);
    await mkdir(UPLOAD_DIR, { recursive: true }); // creates the folder the first time
    await writeFile(storedPath, file.buffer);

    // 3. Save the database row. If that fails, delete the file so the disk and database stay in sync.
    try {
      return await this.documentsRepository.save({
        originalName: file.originalname,
        storedName,
        sizeBytes: file.size,
        mimeType: file.mimetype,
        contentHash,
        documentType,
      });
    } catch (error) {
      await unlink(storedPath); // delete the file that has no database row
      throw error; // pass the database error on, so the user still gets an error response
    }
  }

  // Delete one document: its database row and its file on disk.
  async remove(id: number): Promise<void> {
    const document = await this.documentsRepository.findOneBy({ id });
    if (!document) {
      throw new NotFoundException(`Document ${id} not found`);
    }

    // Delete the row first. If deleting the file then failed, we'd be left with
    // an unused file, which is harmless; the other way round would leave a row
    // pointing at a file that no longer exists.
    await this.documentsRepository.remove(document);
    // force: true means "no error if the file is already gone".
    await rm(join(UPLOAD_DIR, document.storedName), { force: true });
  }
}
