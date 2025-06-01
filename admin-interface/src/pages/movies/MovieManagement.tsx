import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  IconButton,
  Dialog,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import RestoreIcon from '@mui/icons-material/Restore';
import MovieForm from './MovieForm';
import { Movie, MovieFormData } from '../../types';
import { fetchMovies, uploadMovieImage, createMovie, deleteMovie, unactiveMovie } from '../../services/movieService';
import { useQuery } from '@tanstack/react-query';

// Define response interface
interface MoviesResponse {
  content: Movie[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

const MovieManagement: React.FC = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'info'
  });

  // Fetch movies using React Query
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['movies', page, pageSize],
    queryFn: () => fetchMovies(page, pageSize)
  }) as any;

  const movies = data?.content || [];
  const totalRows = data?.totalElements || 0;

  const columns: GridColDef[] = [
    { field: 'id', headerName: t('movies.id'), width: 70 },
    { 
      field: 'title', 
      headerName: t('movies.title'), 
      width: 200,
      valueGetter: (params) => params.row.title || params.row.name || '',
    },
    { 
      field: 'duration', 
      headerName: t('movies.duration'), 
      width: 100,
      valueGetter: (params) => `${params.row.duration} ${t('movies.minutes')}`,
    },
    { 
      field: 'releaseDate', 
      headerName: t('movies.releaseDate'), 
      width: 130,
      valueGetter: (params) => {
        const dateStr = params.row.releaseDate || params.row.releasedDate;
        if (!dateStr) return '';
        return new Date(dateStr).toLocaleDateString();
      }
    },
    {
      field: 'status',
      headerName: t('common.status'),
      width: 130,
      renderCell: (params) => {
        const status = params.row.status;
        const isActive = status === 'ACTIVE' || status === 'SHOWING';
        return (
          <Typography
            color={isActive ? 'success.main' : 'error.main'}
          >
            {isActive ? t('common.active') : t('common.inactive')}
          </Typography>
        );
      },
    },
    {
      field: 'actions',
      headerName: t('common.actions'),
      width: 130,
      renderCell: (params) => (
        <Box>
          <IconButton
            color="primary"
            onClick={() => handleEdit(params.row)}
            size="small"
          >
            <EditIcon />
          </IconButton>
          {(params.row.status === 'ACTIVE' || params.row.status === 'SHOWING') ? (
            <IconButton
              color="error"
              onClick={() => handleDelete(params.row.id, params.row.status)}
              size="small"
            >
              <DeleteIcon />
            </IconButton>
          ) : (
            <IconButton
              color="success"
              onClick={() => handleDelete(params.row.id, params.row.status)}
              size="small"
            >
              <RestoreIcon />
            </IconButton>
          )}
        </Box>
      ),
    },
  ];

  const handleAdd = () => {
    setSelectedMovie(null);
    setOpen(true);
  };

  const handleEdit = (movie: Movie) => {
    setSelectedMovie(movie);
    setOpen(true);
  };

  const handleDelete = async (id: number, status: string) => {
    try {
      if (status === 'ACTIVE' || status === 'SHOWING') {
        await deleteMovie(id);
        setSnackbar({ open: true, message: 'Xóa phim thành công!', severity: 'success' });
      } else {
        await unactiveMovie(id);
        setSnackbar({ open: true, message: 'Khôi phục phim thành công!', severity: 'success' });
      }
      refetch();
    } catch (error) {
      setSnackbar({ open: true, message: 'Có lỗi xảy ra!', severity: 'error' });
    }
  };

  const handleClose = () => {
    setOpen(false);
    setSelectedMovie(null);
  };

  const handleSave = async (formData: FormData) => {
    try {
      if (!selectedMovie) {
        // Tạo mới phim
        await createMovie(formData);
      } else {
        // TODO: Gọi API update phim nếu có
        // await updateMovie(selectedMovie.id, formData);
        console.log('Update movie (chưa triển khai)', Array.from(formData.entries()));
      }
      handleClose();
      setSnackbar({
        open: true,
        message: selectedMovie
          ? t('movies.updateSuccess', { title: formData.get('name') })
          : t('movies.addSuccess', { title: formData.get('name') }),
        severity: 'success'
      });
      refetch();
    } catch (error) {
      console.error('Error saving movie:', error);
      setSnackbar({
        open: true,
        message: t('movies.saveError', 'Error saving movie'),
        severity: 'error'
      });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">{t('movies.title')}</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
        >
          {t('common.add')}
        </Button>
      </Box>
      <Card>
        <CardContent sx={{ height: 600 }}>
          {isLoading ? (
            <Box display="flex" justifyContent="center" alignItems="center" height="100%">
              <CircularProgress />
            </Box>
          ) : isError ? (
            <Alert severity="error">
              {error instanceof Error ? error.message : t('common.errorOccurred', 'An error occurred')}
            </Alert>
          ) : (
            <DataGrid
              rows={movies}
              columns={columns}
              paginationMode="server"
              rowCount={totalRows}
              pageSizeOptions={[5, 10, 20]}
              paginationModel={{ page, pageSize }}
              onPaginationModelChange={(model) => {
                setPage(model.page);
                setPageSize(model.pageSize);
              }}
              disableRowSelectionOnClick
              loading={isLoading}
            />
          )}
        </CardContent>
      </Card>
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
      >
        <MovieForm
          movie={selectedMovie}
          onSave={handleSave}
          onCancel={handleClose}
        />
      </Dialog>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default MovieManagement; 