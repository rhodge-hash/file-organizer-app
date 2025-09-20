import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Box, CssBaseline, AppBar, Toolbar, Typography, Drawer, List, ListItem, ListItemText, ThemeProvider, createTheme, CircularProgress, Tooltip, IconButton, Dialog, DialogTitle, DialogContent, TextField, DialogActions, Button } from '@mui/material';
import CreateNewFolderIcon from '@mui/icons-material/CreateNewFolder';
import Inbox from './Inbox';

const drawerWidth = 240;

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
  },
});

export interface FileEntry {
  name: string;
  type: 'file' | 'directory';
  path: string;
  emoji?: string; // Make emoji optional
}

function App() {
  const [unsorted, setUnsorted] = useState<FileEntry[]>([]);
  const [organized, setOrganized] = useState<FileEntry[]>([]);
  const [rootDir, setRootDir] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createFolderDialogOpen, setCreateFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const fetchFiles = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:3001/api/files');
      setUnsorted(response.data.unsorted);
      setOrganized(response.data.organized);
      setRootDir(response.data.rootDir);
      setError(null);
    } catch (err) {
      setError('Failed to fetch files. Is the server running?');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const handleCreateFolderConfirm = async () => {
    if (!newFolderName) return;
    try {
      await axios.post('http://localhost:3001/api/operations/create-folder', { path: rootDir, folderName: newFolderName });
      fetchFiles();
    } catch (error) {
      console.error('Failed to create folder', error);
    }
    setNewFolderName('');
    setCreateFolderDialogOpen(false);
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <Box sx={{ display: 'flex' }}>
        <CssBaseline />
        <AppBar position="fixed" sx={{ width: `calc(100% - ${drawerWidth}px)`, ml: `${drawerWidth}px` }}>
          <Toolbar><Typography variant="h6" noWrap component="div">🧠 Intelligent File Organizer</Typography></Toolbar>
        </AppBar>
        <Drawer
          sx={{ width: drawerWidth, flexShrink: 0, '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' } }}
          variant="permanent"
          anchor="left"
        >
          <Toolbar />
          <Typography variant="h6" sx={{ p: 2 }}>Organized Folders</Typography>
          <List>
            {organized.map((folder) => (
              <ListItem button key={folder.path}>
                <ListItemText primary={`${folder.emoji || '📁'} ${folder.name}`} />
              </ListItem>
            ))}
          </List>
        </Drawer>
        <Box component="main" sx={{ flexGrow: 1, bgcolor: 'background.default', p: 3 }}>
          <Toolbar />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Typography variant="h5" component="h2" sx={{ fontFamily: 'monospace' }}>
              {rootDir || 'Loading...'}
            </Typography>
            <Tooltip title="Create New Folder">
              <IconButton onClick={() => setCreateFolderDialogOpen(true)}>
                <CreateNewFolderIcon />
              </IconButton>
            </Tooltip>
          </Box>
          {loading && <CircularProgress />}
          {error && <Typography color="error">{error}</Typography>}
          {!loading && !error && <Inbox files={unsorted} organizedFolders={organized} onFileSystemUpdate={fetchFiles} />}
        </Box>
      </Box>

      {/* Create Folder Dialog */}
      <Dialog open={createFolderDialogOpen} onClose={() => setCreateFolderDialogOpen(false)}>
        <DialogTitle>Create New Folder</DialogTitle>
        <DialogContent>
          <TextField autoFocus margin="dense" id="name" label="Folder Name" type="text" fullWidth variant="standard" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateFolderDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateFolderConfirm}>Create</Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
}

export default App;