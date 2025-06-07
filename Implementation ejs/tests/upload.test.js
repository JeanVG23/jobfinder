const request = require('supertest');
const express = require('express');
const path = require('path');
const fs = require('fs');

const { upload, supprimerDossierCandidature } = require('../upload');

describe('upload middleware', () => {
  let app;
  beforeAll(() => {
    app = express();
    app.post('/upload', upload.single('file'), (req, res) => {
      res.status(200).json({ filename: req.file.filename });
    });
    app.use((err, req, res, next) => {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File too large' });
      }
      next(err);
    });
  });

  afterEach(() => {
    const tmpDir = path.join(__dirname, '../uploads/tmp');
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  test('should upload a file and save it with normalized name', async () => {
    const fileContents = Buffer.from('Hello, world!');
    const response = await request(app)
      .post('/upload')
      .attach('file', fileContents, 'My File.TXT');

    expect(response.status).toBe(200);
    const { filename } = response.body;
    expect(filename).toMatch(/^\d+_My_File\.txt$/i);

    const filePath = path.join(__dirname, '../uploads/tmp', filename);
    expect(fs.existsSync(filePath)).toBe(true);
  });

  test('should reject file larger than limit', async () => {
    const largeBuffer = Buffer.alloc(6 * 1024 * 1024, 'a');
    const response = await request(app)
      .post('/upload')
      .attach('file', largeBuffer, 'large.bin');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'File too large' });
  });
});

describe('supprimerDossierCandidature', () => {
  const baseDir = path.join(__dirname, '../uploads/candidatures');

  beforeEach(() => {
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
  });

  afterEach(() => {
    if (fs.existsSync(baseDir)) {
      fs.rmSync(baseDir, { recursive: true, force: true });
    }
  });

  test('should remove existing candidature folder and its files', () => {
    const id = '123';
    const dir = path.join(baseDir, id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b');

    supprimerDossierCandidature(id);

    expect(fs.existsSync(dir)).toBe(false);
  });

  test('should not throw if directory does not exist', () => {
    expect(() => supprimerDossierCandidature('nonexistent')).not.toThrow();
  });

  test('should ignore errors when unlinking individual files', () => {
    const id = '456';
    const dir = path.join(baseDir, id);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'x.txt');
    fs.writeFileSync(file, 'x');

    const originalUnlink = fs.unlinkSync;
    fs.unlinkSync = () => { throw new Error('unlink error'); };

    expect(() => supprimerDossierCandidature(id)).not.toThrow();

    fs.unlinkSync = originalUnlink;
  });

  test('should ignore errors when removing directory', () => {
    const id = '789';
    const dir = path.join(baseDir, id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'y.txt'), 'y');

    const originalRmdir = fs.rmdirSync;
    fs.rmdirSync = () => { throw new Error('rmdir error'); };

    expect(() => supprimerDossierCandidature(id)).not.toThrow();

    fs.rmdirSync = originalRmdir;
  });
});
