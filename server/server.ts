import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

export const rootDir = '/home/roy/Roy'; // Export for tests
const configPath = path.join(__dirname, 'config.json');

interface OrganizedFolderConfig {
  name: string;
  emoji: string;
}

interface AppConfig {
  organizedFolders: OrganizedFolderConfig[];
}

let appConfig: AppConfig = { organizedFolders: [] };

// Function to save configuration
const saveConfig = () => {
  fs.writeFileSync(configPath, JSON.stringify(appConfig, null, 2), 'utf-8');
};

// Function to load configuration
const loadConfig = () => { // Exported for tests
  if (fs.existsSync(configPath)) {
    const configContent = fs.readFileSync(configPath, 'utf-8');
    appConfig = JSON.parse(configContent);
  } else {
    // Create default config if it doesn't exist
    appConfig = {
      organizedFolders: [
        { name: 'Documents', emoji: '📄' },
        { name: 'Media', emoji: '🖼️' },
        { name: 'Scripts', emoji: '📜' },
        { name: 'Archives', emoji: '🗄️' },
        { name: 'Code', emoji: '💻' },
        { name: 'Work', emoji: '💼' },
        { name: 'misc', emoji: '📦' },
      ],
    };
    saveConfig();
  }
};

// Load config on startup
loadConfig();

app.get('/api/files', (req, res) => {
  try {
    const allEntries = fs.readdirSync(rootDir);

    const unsorted: any[] = []; // Explicitly declare with let/const
    let organized: any[] = [];

    // Filter out directories that are part of our organized structure
    const organizedFolderNames = appConfig.organizedFolders.map(f => f.name);

    for (const entry of allEntries) {
      const entryPath = path.join(rootDir, entry);
      const stat = fs.statSync(entryPath);

      if (stat.isDirectory()) {
        const configEntry = appConfig.organizedFolders.find(f => f.name === entry);
        if (configEntry) {
          organized.push({ name: entry, type: 'directory', path: entryPath, emoji: configEntry.emoji });
        } else {
          // If it's a directory but not in our organized list, treat as unsorted
          unsorted.push({ name: entry, type: 'directory', path: entryPath });
        }
      } else {
        unsorted.push({ name: entry, type: 'file', path: entryPath });
      }
    }

    res.json({ rootDir, organized, unsorted });
  } catch (error) {
    res.status(500).json({ error: 'Failed to read directory' });
  }
});

// New endpoint to get organized folders config
app.get('/api/config/organized-folders', (req, res) => {
  res.json(appConfig.organizedFolders);
});

// Add a new organized folder
app.post('/api/config/organized-folders/add', (req, res) => {
  const { name, emoji } = req.body;
  if (!name || !emoji) {
    return res.status(400).json({ error: 'Name and emoji are required' });
  }
  if (appConfig.organizedFolders.some(f => f.name === name)) {
    return res.status(409).json({ error: 'Folder with this name already exists' });
  }

  // Create the actual folder on the filesystem
  const folderPath = path.join(rootDir, name);
  fs.mkdir(folderPath, { recursive: true }, (err) => {
    if (err) {
      console.error('Create folder error:', err);
      return res.status(500).json({ error: 'Failed to create physical folder.', details: err });
    }
    appConfig.organizedFolders.push({ name, emoji });
    saveConfig();
    res.json({ success: true, message: `Added organized folder ${name}` });
  });
});

// Remove an organized folder
app.post('/api/config/organized-folders/remove', (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  const initialLength = appConfig.organizedFolders.length;
  appConfig.organizedFolders = appConfig.organizedFolders.filter(f => f.name !== name);

  if (appConfig.organizedFolders.length === initialLength) {
    return res.status(404).json({ error: 'Organized folder not found' });
  }

  // Optionally delete the physical folder as well
  const folderPath = path.join(rootDir, name);
  if (fs.existsSync(folderPath)) {
    fs.rm(folderPath, { recursive: true, force: true }, (err) => {
      if (err) {
        console.error('Delete physical folder error:', err);
        // Decide if this should block the config update or just log
      }
      saveConfig();
      res.json({ success: true, message: `Removed organized folder ${name}` });
    });
  } else {
    saveConfig();
    res.json({ success: true, message: `Removed organized folder ${name}` });
  }
});

// Rename an organized folder
app.post('/api/config/organized-folders/rename', (req, res) => {
  const { oldName, newName, newEmoji } = req.body;
  if (!oldName || !newName || !newEmoji) {
    return res.status(400).json({ error: 'oldName, newName, and newEmoji are required' });
  }

  const folderIndex = appConfig.organizedFolders.findIndex(f => f.name === oldName);
  if (folderIndex === -1) {
    return res.status(404).json({ error: 'Organized folder not found' });
  }
  if (appConfig.organizedFolders.some(f => f.name === newName && f.name !== oldName)) {
    return res.status(409).json({ error: 'Folder with new name already exists' });
  }

  // Rename the physical folder first
  const oldPath = path.join(rootDir, oldName);
  const newPath = path.join(rootDir, newName);

  fs.rename(oldPath, newPath, (err) => {
    if (err) {
      console.error('Rename physical folder error:', err);
      return res.status(500).json({ error: 'Failed to rename physical folder.', details: err });
    }
    appConfig.organizedFolders[folderIndex].name = newName;
    appConfig.organizedFolders[folderIndex].emoji = newEmoji;
    saveConfig();
    res.json({ success: true, message: `Renamed organized folder ${oldName} to ${newName}` });
  });
});

app.post('/api/operations/move', (req, res) => {
  const { sourcePath, destinationPath } = req.body;

  if (!sourcePath || !destinationPath) {
    return res.status(400).json({ error: 'sourcePath and destinationPath are required' });
  }

  // Basic security check to ensure we are not moving files outside the home directory
  if (!path.resolve(sourcePath).startsWith(rootDir) || !path.resolve(destinationPath).startsWith(rootDir)) {
      return res.status(403).json({ error: 'Operation outside of allowed directory' });
  }

  fs.rename(sourcePath, destinationPath, (err) => {
    if (err) {
      console.error('Move error:', err);
      return res.status(500).json({ error: 'Failed to move file.', details: err });
    }
    res.json({ success: true, message: `Moved ${sourcePath} to ${destinationPath}` });
  });
});

app.post('/api/operations/delete', (req, res) => {
  const { pathToDelete } = req.body;

  if (!pathToDelete) {
    return res.status(400).json({ error: 'pathToDelete is required' });
  }

  // Basic security check to ensure we are not deleting files outside the home directory
  if (!path.resolve(pathToDelete).startsWith(rootDir)) {
      return res.status(403).json({ error: 'Operation outside of allowed directory' });
  }

  fs.rm(pathToDelete, { recursive: true, force: true }, (err) => {
    if (err) {
      console.error('Delete error:', err);
      return res.status(500).json({ error: 'Failed to delete item.', details: err });
    }
    res.json({ success: true, message: `Deleted ${pathToDelete}` });
  });
});

app.post('/api/operations/rename', (req, res) => {
  const { oldPath, newName } = req.body;

  if (!oldPath || !newName) {
    return res.status(400).json({ error: 'oldPath and newName are required' });
  }

  const newPath = path.join(path.dirname(oldPath), newName);

  if (!path.resolve(oldPath).startsWith(rootDir) || !path.resolve(newPath).startsWith(rootDir)) {
    return res.status(403).json({ error: 'Operation outside of allowed directory' });
  }

  fs.rename(oldPath, newPath, (err) => {
    if (err) {
      console.error('Rename error:', err);
      return res.status(500).json({ error: 'Failed to rename item.', details: err });
    }
    res.json({ success: true, message: `Renamed ${oldPath} to ${newPath}` });
  });
});

app.post('/api/operations/create-folder', (req, res) => {
  const { path: basePath, folderName } = req.body;

  if (!basePath || !folderName) {
    return res.status(400).json({ error: 'path and folderName are required' });
  }

  const folderPath = path.join(basePath, folderName);

  if (!path.resolve(folderPath).startsWith(rootDir)) {
    return res.status(403).json({ error: 'Operation outside of allowed directory' });
  }

  fs.mkdir(folderPath, { recursive: true }, (err) => {
    if (err) {
      console.error('Create folder error:', err);
      return res.status(500).json({ error: 'Failed to create folder.', details: err });
    }
    res.json({ success: true, message: `Created folder ${folderPath}` });
  });
});

// This allows the server to be imported for testing without starting the listener
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });
}

export { app, loadConfig }; // Export for tests
