import request from 'supertest';
import { app, rootDir, loadConfig } from '../server';
import fs from 'fs';
import path from 'path';

const testDir = path.join(rootDir, '__test_temp__');

describe('File Operations API', () => {
  // Setup: Create a temporary directory and some files for testing
  beforeAll(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
    fs.mkdirSync(testDir, { recursive: true });
    fs.mkdirSync(path.join(testDir, 'destination'), { recursive: true });
  });

  // Teardown: Clean up the temporary directory after all tests are done
  afterAll(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  // Create a fresh file before each test
  beforeEach(() => {
    fs.writeFileSync(path.join(testDir, 'testfile.txt'), 'hello world');
  });

  // Clean up the file after each test
  afterEach(() => {
    const file = path.join(testDir, 'testfile.txt');
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
    const movedFile = path.join(testDir, 'destination', 'testfile.txt');
    if (fs.existsSync(movedFile)) {
      fs.unlinkSync(movedFile);
    }
  });

  // Test for the MOVE operation
  it('should move a file to a new destination', async () => {
    const sourcePath = path.join(testDir, 'testfile.txt');
    const destinationPath = path.join(testDir, 'destination', 'testfile.txt');

    const response = await request(app)
      .post('/api/operations/move')
      .send({ sourcePath, destinationPath });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(fs.existsSync(sourcePath)).toBe(false);
    expect(fs.existsSync(destinationPath)).toBe(true);
  });

  // Test for the DELETE operation
  it('should delete a file', async () => {
    const pathToDelete = path.join(testDir, 'testfile.txt');

    const response = await request(app)
      .post('/api/operations/delete')
      .send({ pathToDelete });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(fs.existsSync(pathToDelete)).toBe(false);
  });

  // Test for the RENAME operation (will fail initially)
  it('should rename a file', async () => {
    const oldPath = path.join(testDir, 'testfile.txt');
    const newName = 'renamedfile.txt';
    const newPath = path.join(testDir, newName);

    const response = await request(app)
      .post('/api/operations/rename')
      .send({ oldPath, newName });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(fs.existsSync(oldPath)).toBe(false);
    expect(fs.existsSync(newPath)).toBe(true);
    fs.unlinkSync(newPath); // cleanup
  });

  // Test for the CREATE FOLDER operation (will fail initially)
  it('should create a new folder', async () => {
    const folderName = 'new-test-folder';
    const folderPath = path.join(testDir, folderName);

    const response = await request(app)
      .post('/api/operations/create-folder')
      .send({ path: testDir, folderName });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(fs.existsSync(folderPath)).toBe(true);
    fs.rmdirSync(folderPath); // cleanup
  });
});

const configTestPath = path.join(__dirname, '../config.json');

describe('Organized Folder Management API', () => {
  const initialConfig = [
    { name: 'TestDocs', emoji: '📝' },
    { name: 'TestMedia', emoji: '📸' },
  ];

  beforeEach(() => {
    fs.writeFileSync(configTestPath, JSON.stringify({ organizedFolders: initialConfig }, null, 2), 'utf-8');
    loadConfig(); // Reload config for each test
  });

  afterEach(() => {
    // Restore original config or delete test config
    fs.unlinkSync(configTestPath);
  });

  it('should get the list of organized folders', async () => {
    const response = await request(app).get('/api/config/organized-folders');
    expect(response.status).toBe(200);
    expect(response.body).toEqual(initialConfig);
  });

  it('should add a new organized folder', async () => {
    const newFolder = { name: 'NewFolder', emoji: '✨' };
    const response = await request(app)
      .post('/api/config/organized-folders/add')
      .send(newFolder);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    const updatedConfig = JSON.parse(fs.readFileSync(configTestPath, 'utf-8')).organizedFolders;
    expect(updatedConfig).toContainEqual(newFolder);
    // Check if physical folder was created
    expect(fs.existsSync(path.join(rootDir, newFolder.name))).toBe(true);
    fs.rmdirSync(path.join(rootDir, newFolder.name)); // cleanup
  });

  it('should remove an organized folder', async () => {
    const folderToRemove = 'TestDocs';
    const response = await request(app)
      .post('/api/config/organized-folders/remove')
      .send({ name: folderToRemove });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    const updatedConfig = JSON.parse(fs.readFileSync(configTestPath, 'utf-8')).organizedFolders;
    expect(updatedConfig).not.toContainEqual(expect.objectContaining({ name: folderToRemove }));
    // Check if physical folder was removed (if it existed)
    expect(fs.existsSync(path.join(rootDir, folderToRemove))).toBe(false);
  });

  it('should rename an organized folder', async () => {
    const oldName = 'TestMedia';
    const newName = 'RenamedMedia';
    const newEmoji = '🌟';

    // Create the physical folder for the test
    fs.mkdirSync(path.join(rootDir, oldName), { recursive: true });

    const response = await request(app)
      .post('/api/config/organized-folders/rename')
      .send({ oldName, newName, newEmoji });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    const updatedConfig = JSON.parse(fs.readFileSync(configTestPath, 'utf-8')).organizedFolders;
    expect(updatedConfig).not.toContainEqual(expect.objectContaining({ name: oldName }));
    expect(updatedConfig).toContainEqual({ name: newName, emoji: newEmoji });
    // Check if physical folder was renamed
    expect(fs.existsSync(path.join(rootDir, oldName))).toBe(false);
    expect(fs.existsSync(path.join(rootDir, newName))).toBe(true);
    fs.rmdirSync(path.join(rootDir, newName)); // cleanup
  });
});