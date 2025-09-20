import { useState, useEffect } from 'react';
import axios from 'axios';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, List, ListItem, ListItemText, IconButton, TextField, Grid, Paper, Tooltip, Typography } from '@mui/material';
import { Add, Delete, Edit, Check, Close } from '@mui/icons-material';

interface FileEntry {
  name: string;
  type: 'file' | 'directory';
  path: string;
  emoji?: string;
}

interface ManageFoldersDialogProps {
  open: boolean;
  onClose: () => void;
  onFoldersUpdated: () => void; // Callback to refresh App.tsx
}

interface OrganizedFolderConfig {
  name: string;
  emoji: string;
}

export default function ManageFoldersDialog({ open, onClose, onFoldersUpdated }: ManageFoldersDialogProps) {
  const [folders, setFolders] = useState<OrganizedFolderConfig[]>([]);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderEmoji, setNewFolderEmoji] = useState('');
  const [editingFolder, setEditingFolder] = useState<OrganizedFolderConfig | null>(null);
  const [editedName, setEditedName] = useState('');
  const [editedEmoji, setEditedEmoji] = useState('');

  const fetchFolders = async () => {
    try {
      const response = await axios.get('http://localhost:3001/api/config/organized-folders');
      setFolders(response.data);
    } catch (error) {
      console.error('Failed to fetch organized folders:', error);
    }
  };

  useEffect(() => {
    if (open) {
      fetchFolders();
    }
  }, [open]);

  const handleAddFolder = async () => {
    if (!newFolderName || !newFolderEmoji) return;
    try {
      await axios.post('http://localhost:3001/api/config/organized-folders/add', {
        name: newFolderName,
        emoji: newFolderEmoji,
      });
      setNewFolderName('');
      setNewFolderEmoji('');
      fetchFolders();
      onFoldersUpdated();
    } catch (error) {
      console.error('Failed to add folder:', error);
    }
  };

  const handleRemoveFolder = async (name: string) => {
    if (!confirm(`Are you sure you want to remove the folder '${name}'? This will also delete the physical folder.`)) {
      return;
    }
    try {
      await axios.post('http://localhost:3001/api/config/organized-folders/remove', { name });
      fetchFolders();
      onFoldersUpdated();
    } catch (error) {
      console.error('Failed to remove folder:', error);
    }
  };

  const handleStartEdit = (folder: OrganizedFolderConfig) => {
    setEditingFolder(folder);
    setEditedName(folder.name);
    setEditedEmoji(folder.emoji);
  };

  const handleCancelEdit = () => {
    setEditingFolder(null);
    setEditedName('');
    setEditedEmoji('');
  };

  const handleSaveEdit = async () => {
    if (!editingFolder || !editedName || !editedEmoji) return;
    try {
      await axios.post('http://localhost:3001/api/config/organized-folders/rename', {
        oldName: editingFolder.name,
        newName: editedName,
        newEmoji: editedEmoji,
      });
      fetchFolders();
      onFoldersUpdated();
      handleCancelEdit();
    } catch (error) {
      console.error('Failed to rename folder:', error);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Manage Organized Folders</DialogTitle>
      <DialogContent>
        <Paper elevation={1} sx={{ p: 2, mb: 2 }}>
          <Typography variant="h6" gutterBottom>Add New Folder Category</Typography>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={6}>
              <TextField label="Folder Name" fullWidth value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} />
            </Grid>
            <Grid item xs={3}>
              <TextField label="Emoji" fullWidth value={newFolderEmoji} onChange={(e) => setNewFolderEmoji(e.target.value)} />
            </Grid>
            <Grid item xs={3}>
              <Button variant="contained" startIcon={<Add />} onClick={handleAddFolder} disabled={!newFolderName || !newFolderEmoji}>Add</Button>
            </Grid>
          </Grid>
        </Paper>

        <Typography variant="h6" gutterBottom>Existing Categories</Typography>
        <List component={Paper} elevation={1}>
          {folders.map((folder) => (
            <ListItem
              key={folder.name}
              secondaryAction={
                editingFolder?.name === folder.name ? (
                  <>
                    <IconButton edge="end" aria-label="save" onClick={handleSaveEdit}><Check color="success" /></IconButton>
                    <IconButton edge="end" aria-label="cancel" onClick={handleCancelEdit}><Close color="error" /></IconButton>
                  </>
                ) : (
                  <>
                    <IconButton edge="end" aria-label="edit" onClick={() => handleStartEdit(folder)}><Edit /></IconButton>
                    <IconButton edge="end" aria-label="delete" onClick={() => handleRemoveFolder(folder.name)}><Delete color="error" /></IconButton>
                  </>
                )
              }
            >
              {editingFolder?.name === folder.name ? (
                <Grid container spacing={1} alignItems="center">
                  <Grid item xs={6}><TextField value={editedName} onChange={(e) => setEditedName(e.target.value)} variant="standard" /></Grid>
                  <Grid item xs={3}><TextField value={editedEmoji} onChange={(e) => setEditedEmoji(e.target.value)} variant="standard" /></Grid>
                </Grid>
              ) : (
                <ListItemText primary={`${folder.emoji} ${folder.name}`} />
              )}
            </ListItem>
          ))}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
