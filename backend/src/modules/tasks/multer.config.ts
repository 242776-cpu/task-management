import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import * as fs from 'fs';
import * as multer from 'multer';
import * as path from 'path';

function createDiskStorage(subDir: string) {
  const dir = path.resolve(process.cwd(), 'uploads', subDir);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
      cb(null, `${Date.now()}-${cleanBase}${ext}`);
    },
  });
}

const allowedVideoExts = new Set(['.mp4', '.mov']);
const allowedImageExts = new Set([
  '.jpg', '.jpeg', '.png', '.webp', '.svg', '.bmp', '.tif', '.tiff',
  '.raw', '.dng', '.cr2', '.cr3', '.nef', '.arw', '.rw2', '.orf', '.pef',
  '.psd', '.ai',
]);
const allowedDocExts = new Set([
  '.doc', '.docx', '.dot', '.dotx',
  '.ppt', '.pptx', '.pps', '.ppsx', '.pot', '.potx',
]);

export const excelMulterOptions: MulterOptions = {
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
};

export const videoMulterOptions: MulterOptions = {
  storage: createDiskStorage('videos'),
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedVideoExts.has(ext)) {
      cb(null, true);
    } else {
      cb(new BadRequestException('Only .mp4 and .mov video files are allowed'), false);
    }
  },
};

export const imageMulterOptions: MulterOptions = {
  storage: createDiskStorage('images'),
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedImageExts.has(ext)) {
      cb(null, true);
    } else {
      cb(
        new BadRequestException(
          'Only JPEG, PNG, RAW, and graphic design files (.jpg, .png, .raw, .dng, .cr2, .nef, .arw, .psd, etc.) are allowed',
        ),
        false,
      );
    }
  },
};

export const documentMulterOptions: MulterOptions = {
  storage: createDiskStorage('documents'),
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedDocExts.has(ext)) {
      cb(null, true);
    } else {
      cb(
        new BadRequestException('Only Microsoft Word (.doc, .docx) and PowerPoint (.ppt, .pptx) documents are allowed.'),
        false,
      );
    }
  },
};
