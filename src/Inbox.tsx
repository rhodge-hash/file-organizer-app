import { useState, useEffect } from 'react';
import axios from 'axios';
import { List, ListItem, ListItemIcon, ListItemText, Paper, IconButton, Menu, MenuItem, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Button, Divider, TextField } from '@mui/material';
import { InsertDriveFile, Folder, MoreVert, Delete, DriveFileRenameOutline } from '@mui/icons-material';

interface FileEntry {
  name: string;
  type: 'file' | 'directory';
  path: string;
  emoji?: string;
}

interface InboxProps {
  files: FileEntry[];
  organizedFolders: FileEntry[];
  onFileSystemUpdate: () => void;
}

export default function Inbox({ files, organizedFolders, onFileSystemUpdate }: InboxProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedFile, setSelectedFile] = useState<null | FileEntry>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [newName, setNewName] = useState('');

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>, file: FileEntry) => {
    setAnchorEl(event.currentTarget);
    setSelectedFile(file);
    setNewName(file.name);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleMove = async (destinationFolder: FileEntry) => {
    if (!selectedFile) return;
    const destinationPath = `${destinationFolder.path}/${selectedFile.name}`;
    try {
      await axios.post('http://localhost:3001/api/operations/move', { sourcePath: selectedFile.path, destinationPath });
      onFileSystemUpdate();
    } catch (error) {
      console.error('Failed to move file', error);
    }
    handleMenuClose();
  };

  const openDeleteDialog = () => {
    setDeleteDialogOpen(true);
    handleMenuClose();
  };

  const closeDeleteDialog = () => setDeleteDialogOpen(false);

  const handleDeleteConfirm = async () => {
    if (!selectedFile) return;
    try {
      await axios.post('http://localhost:3001/api/operations/delete', { pathToDelete: selectedFile.path });
      onFileSystemUpdate();
    } catch (error) {
      console.error('Failed to delete file', error);
    }
    closeDeleteDialog();
  };

  const openRenameDialog = () => {
    setRenameDialogOpen(true);
    handleMenuClose();
  };

  const closeRenameDialog = () => setRenameDialogOpen(false);

  const handleRenameConfirm = async () => {
    if (!selectedFile || !newName) return;
    try {
      await axios.post('http://localhost:3001/api/operations/rename', { oldPath: selectedFile.path, newName });
      onFileSystemUpdate();
    } catch (error) {
      console.error('Failed to rename file', error);
    }
    closeRenameDialog();
  };

  return (
    <>
      <Paper elevation={3}>
        <List>
          {files.length === 0 ? (
            <ListItem><ListItemText primary="Your inbox is clean!" /></ListItem>
          ) : (
            files.map((file) => (
              <ListItem key={file.path} secondaryAction={<IconButton edge="end" aria-label="actions" onClick={(e) => handleMenuClick(e, file)}><MoreVert /></IconButton>}>
                <ListItemIcon>{file.type === 'directory' ? <Folder /> : <InsertDriveFile />}</ListItemIcon>
                <ListItemText primary={file.name} />
              </ListItem>
            ))
          )}
        </List>
        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
          {organizedFolders.map((folder) => (
            <MenuItem key={folder.path} onClick={() => handleMove(folder)}>Move to {folder.name}</MenuItem>
          ))}
          <Divider />
          <MenuItem onClick={openRenameDialog}>
            <ListItemIcon><DriveFileRenameOutline fontSize="small" /></ListItemIcon>
            Rename
          </MenuItem>
          <MenuItem onClick={openDeleteDialog} sx={{ color: 'error.main' }}>
            <ListItemIcon><Delete fontSize="small" color="error" /></ListItemIcon>
            Delete
          </MenuItem>
        </Menu>
      </Paper>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={closeDeleteDialog}>
        <DialogTitle>Confirm Deletion</DialogTitle>
        <DialogContent><DialogContentText>Are you sure you want to permanently delete <strong>{selectedFile?.name}</strong>? This action cannot be undone.</DialogContentText></DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteDialog}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" autoFocus>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={renameDialogOpen} onClose={closeRenameDialog}>
        <DialogTitle>Rename Item</DialogTitle>
        <DialogContent>
          <TextField autoFocus margin="dense" id="name" label="New Name" type="text" fullWidth variant="standard" value={newName} onChange={(e) => setNewName(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeRenameDialog}>Cancel</Button>
          <Button onClick={handleRenameConfirm}>Rename</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
