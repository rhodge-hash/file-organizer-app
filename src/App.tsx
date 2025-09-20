import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Inbox from './Inbox';
import ManageFoldersDialog from './ManageFoldersDialog';
import { AppBar, Toolbar, Typography, Button, IconButton, Box, CircularProgress, Alert, ThemeProvider, CssBaseline, Drawer, List, ListItem, ListItemText, ListItemIcon, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material';
import { createTheme } from '@mui/material/styles';
import CreateNewFolderIcon from '@mui/icons-material/CreateNewFolder';
import SettingsIcon from '@mui/icons-material/Settings';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
  },
});

const drawerWidth = 240;

interface FileEntry {
  name: string;
  type: 'file' | 'directory';
  path: string;
  emoji?: string;
}
function App() {
  const [unsorted, setUnsorted] = useState<FileEntry[]>([]);
  const [organized, setOrganized] = useState<FileEntry[]>([]);
  const [rootDir, setRootDir] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createFolderDialogOpen, setCreateFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [manageFoldersDialogOpen, setManageFoldersDialogOpen] = useState(false); // New state for manage folders dialog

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

  const handleManageFoldersClose = () => {
    setManageFoldersDialogOpen(false);
    fetchFiles(); // Refresh main app data after managing folders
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
            <ListItem button onClick={() => setManageFoldersDialogOpen(true)}> {/* New Manage Folders button */}
              <ListItemIcon><SettingsIcon /></ListItemIcon>
              <ListItemText primary="Manage Folders" />
            </ListItem>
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

      {/* Manage Folders Dialog */}
      <ManageFoldersDialog
        open={manageFoldersDialogOpen}
        onClose={handleManageFoldersClose}
        onFoldersUpdated={fetchFiles}
      />
    </ThemeProvider>
  );
}

export default App;