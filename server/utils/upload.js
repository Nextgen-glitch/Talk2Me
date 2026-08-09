const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { UPLOADS_DIR } = require('../db/schema');
const fs = require('fs');

// Ensure subdirectories
const SUBDIRS = ['avatars', 'photos', 'videos', 'audio', 'documents', 'gifs', 'stickers', 'statuses', 'thumbnails'];
SUBDIRS.forEach(dir => {
  fs.mkdirSync(path.join(UPLOADS_DIR, dir), { recursive: true });
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let subDir = 'documents';
    if (file.fieldname === 'avatar') subDir = 'avatars';
    else if (file.mimetype?.startsWith('image/')) subDir = 'photos';
    else if (file.mimetype?.startsWith('video/')) subDir = 'videos';
    else if (file.mimetype?.startsWith('audio/')) subDir = 'audio';

    cb(null, path.join(UPLOADS_DIR, subDir));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.bin';
    cb(null, `${uuidv4()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    'video/mp4', 'video/webm', 'video/ogg',
    'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm', 'audio/mp4',
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
  ];
  if (allowedMimes.includes(file.mimetype) || file.fieldname === 'avatar') {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max
    files: 10,
  }
});

const getMediaUrl = (filePath) => {
  if (!filePath) return '';
  const relativePath = path.relative(UPLOADS_DIR, filePath);
  return `/uploads/${relativePath}`;
};

module.exports = { upload, UPLOADS_DIR, getMediaUrl };
