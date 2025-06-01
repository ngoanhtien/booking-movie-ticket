import React, { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Box,
  Button,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Grid,
  IconButton,
  InputAdornment,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { useTranslation } from 'react-i18next';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { Movie, MovieFormData } from '../../types';
import MovieIcon from '@mui/icons-material/Movie';
import CloseIcon from '@mui/icons-material/Close';
import { useQuery } from '@tanstack/react-query';
import moment from 'moment';

interface MovieFormProps {
  movie: Movie | null;
  onSave: (formData: any) => void;
  onCancel: () => void;
}

const MovieForm: React.FC<MovieFormProps> = ({ movie, onSave, onCancel }) => {
  const { t } = useTranslation();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(movie?.posterUrl || null);
  const [smallImgFile, setSmallImgFile] = useState<File | null>(null);
  const [bigImgFile, setBigImgFile] = useState<File | null>(null);
  const [smallImgPreview, setSmallImgPreview] = useState<string | null>(movie?.imageSmallUrl || null);
  const [bigImgPreview, setBigImgPreview] = useState<string | null>(movie?.imageLargeUrl || null);

  // Lấy danh sách thể loại và diễn viên (giả lập, bạn có thể thay bằng API thực tế)
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: async () => [ { id: 1, name: 'Hoạt Hình' }, { id: 2, name: 'Phiêu Lưu' }, { id: 3, name: 'Hài' } ] });
  const { data: actors = [] } = useQuery({ queryKey: ['actors'], queryFn: async () => [ { id: 1, name: 'Kazuaki Imai' }, { id: 2, name: 'Yamada Takayuki' } ] });

  const validationSchema = Yup.object({
    name: Yup.string().required('Tên phim là bắt buộc'),
    summary: Yup.string().required('Mô tả ngắn là bắt buộc'),
    descriptionLong: Yup.string().required('Mô tả dài là bắt buộc'),
    director: Yup.string().required('Đạo diễn là bắt buộc'),
    ageLimit: Yup.number().min(0).required('Giới hạn tuổi là bắt buộc'),
    duration: Yup.number().min(1).required('Thời lượng là bắt buộc'),
    releasedDate: Yup.date().required('Ngày phát hành là bắt buộc'),
    language: Yup.string().required('Ngôn ngữ là bắt buộc'),
    trailerUrl: Yup.string().url('Phải là URL hợp lệ').required('Trailer là bắt buộc'),
    status: Yup.string().required('Trạng thái là bắt buộc'),
    categoryIds: Yup.array().min(1, 'Chọn ít nhất 1 thể loại'),
    actorIds: Yup.array().min(1, 'Chọn ít nhất 1 diễn viên'),
    smallImgUrlFile: Yup.mixed().required('Ảnh nhỏ là bắt buộc'),
    bigImgUrlFile: Yup.mixed().required('Ảnh lớn là bắt buộc'),
  });

  const formik = useFormik({
    initialValues: {
      name: movie?.name || '',
      summary: movie?.summary || '',
      descriptionLong: movie?.descriptionLong || '',
      director: movie?.director || '',
      ageLimit: movie?.ageLimit || 0,
      duration: movie?.duration || 0,
      releasedDate: movie?.releasedDate ? new Date(movie.releasedDate) : new Date(),
      language: movie?.language || '',
      trailerUrl: movie?.trailerUrl || '',
      status: movie?.status || 'SHOWING',
      categoryIds: movie?.categories?.map((c: any) => c.id) || [],
      actorIds: movie?.actors?.map((a: any) => a.id) || [],
      smallImgUrlFile: null,
      bigImgUrlFile: null,
    },
    validationSchema,
    onSubmit: (values) => {
      // Map đúng tên trường backend
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('summary', String(values.summary));
      formData.append('descriptionLong', String(values.descriptionLong));
      formData.append('director', String(values.director));
      formData.append('ageLimit', String(values.ageLimit));
      formData.append('duration', String(values.duration));
      formData.append('releasedDate', moment(values.releasedDate).format("YYYY-MM-DD"));
      formData.append('language', String(values.language));
      formData.append('trailerUrl', values.trailerUrl);
      formData.append('status', values.status);
      values.categoryIds.forEach((id: any) => formData.append('categoryIds', id));
      values.actorIds.forEach((id: any) => formData.append('actorIds', id));
      if (smallImgFile) formData.append('smallImgUrlFile', smallImgFile);
      if (bigImgFile) formData.append('bigImgUrlFile', bigImgFile);
      onSave(formData);
    },
    validate(values) {
      console.log(values);
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setSelectedFile(file);
      
      // Create a preview URL for the selected image
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      
      // Optional: You might want to clear the posterUrl field if a new file is selected
      // formik.setFieldValue('posterUrl', '');
      
      // Clean up the object URL when component unmounts or when file changes
      return () => URL.revokeObjectURL(objectUrl);
    }
  };
  
  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    formik.setFieldValue('posterUrl', '');
  };

  // Xử lý chọn file ảnh nhỏ
  const handleSmallImgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSmallImgFile(file);
      setSmallImgPreview(URL.createObjectURL(file));
      formik.setFieldValue('smallImgUrlFile', file);
    }
  };
  // Xử lý chọn file ảnh lớn
  const handleBigImgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBigImgFile(file);
      setBigImgPreview(URL.createObjectURL(file));
      formik.setFieldValue('bigImgUrlFile', file);
    }
  };

  return (
    <form onSubmit={formik.handleSubmit}>
      <DialogTitle>
        {movie ? t('movies.editMovie') : t('movies.addMovie')}
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12} md={8}>
            <TextField
              fullWidth
              margin="normal"
              label={t('movies.title')}
              name="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />
            
            <TextField
              fullWidth
              margin="normal"
              label={t('movies.description')}
              name="summary"
              multiline
              rows={4}
              value={formik.values.summary}
              onChange={formik.handleChange}
              error={formik.touched.summary && Boolean(formik.errors.summary)}
              helperText={formik.touched.summary && formik.errors.summary}
            />
            
            <TextField
              fullWidth
              margin="normal"
              label={t('movies.descriptionLong')}
              name="descriptionLong"
              multiline
              rows={4}
              value={formik.values.descriptionLong}
              onChange={formik.handleChange}
              error={formik.touched.descriptionLong && Boolean(formik.errors.descriptionLong)}
              helperText={formik.touched.descriptionLong && formik.errors.descriptionLong}
            />
            
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  margin="normal"
                  label={t('movies.duration')}
                  name="duration"
                  type="number"
                  value={formik.values.duration}
                  onChange={formik.handleChange}
                  error={formik.touched.duration && Boolean(formik.errors.duration)}
                  helperText={formik.touched.duration && formik.errors.duration}
                  InputProps={{
                    endAdornment: <InputAdornment position="end">{t('movies.minutes')}</InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth margin="normal">
                  <InputLabel>{t('common.status')}</InputLabel>
                  <Select
                    name="status"
                    value={formik.values.status}
                    onChange={formik.handleChange}
                    error={formik.touched.status && Boolean(formik.errors.status)}
                    label={t('common.status')}
                  >
                    <MenuItem value="SHOWING">{t('common.active')}</MenuItem>
                    <MenuItem value="UPCOMING">{t('common.inactive')}</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
            
            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <DatePicker
                label={t('movies.releasedDate')}
                value={formik.values.releasedDate}
                onChange={(date) => formik.setFieldValue('releasedDate', date || new Date())}
                slotProps={{
                  textField: {
                    fullWidth: true,
                    margin: "normal",
                    error: formik.touched.releasedDate && Boolean(formik.errors.releasedDate),
                    helperText: formik.touched.releasedDate && formik.errors.releasedDate ? String(formik.errors.releasedDate) : undefined
                  }
                }}
              />
            </LocalizationProvider>
            
            <TextField
              fullWidth
              margin="normal"
              label={t('movies.director')}
              name="director"
              value={formik.values.director}
              onChange={formik.handleChange}
              error={formik.touched.director && Boolean(formik.errors.director)}
              helperText={formik.touched.director && formik.errors.director}
            />
            
            <TextField
              fullWidth
              margin="normal"
              label={t('movies.ageLimit')}
              name="ageLimit"
              type="number"
              value={formik.values.ageLimit}
              onChange={formik.handleChange}
              error={formik.touched.ageLimit && Boolean(formik.errors.ageLimit)}
              helperText={formik.touched.ageLimit && formik.errors.ageLimit}
            />
            
            <TextField
              fullWidth
              margin="normal"
              label={t('movies.language')}
              name="language"
              value={formik.values.language}
              onChange={formik.handleChange}
              error={formik.touched.language && Boolean(formik.errors.language)}
              helperText={formik.touched.language && formik.errors.language}
            />
            
            <TextField
              fullWidth
              margin="normal"
              label={t('movies.trailerUrl')}
              name="trailerUrl"
              value={formik.values.trailerUrl}
              onChange={formik.handleChange}
              error={formik.touched.trailerUrl && Boolean(formik.errors.trailerUrl)}
              helperText={formik.touched.trailerUrl && formik.errors.trailerUrl}
            />

            <FormControl fullWidth margin="normal" error={formik.touched.categoryIds && Boolean(formik.errors.categoryIds)}>
              <InputLabel>{t('movies.categories')}</InputLabel>
              <Select
                name="categoryIds"
                label={t('movies.categories')}
                multiple
                value={formik.values.categoryIds}
                onChange={formik.handleChange}
                renderValue={(selected) =>
                  categories
                    .filter((cat: any) => selected.includes(cat.id))
                    .map((cat: any) => cat.name)
                    .join(', ')
                }
              >
                {categories.map((cat: any) => (
                  <MenuItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </MenuItem>
                ))}
              </Select>
              {formik.touched.categoryIds && formik.errors.categoryIds && (
                <Typography color="error" variant="caption">
                  {Array.isArray(formik.errors.categoryIds)
                    ? formik.errors.categoryIds.join(', ')
                    : typeof formik.errors.categoryIds === 'object'
                      ? JSON.stringify(formik.errors.categoryIds)
                      : String(formik.errors.categoryIds)}
                </Typography>
              )}
            </FormControl>

            <FormControl fullWidth margin="normal" error={formik.touched.actorIds && Boolean(formik.errors.actorIds)}>
              <InputLabel>{t('movies.actors')}</InputLabel>
              <Select
                name="actorIds"
                label={t('movies.actors')}
                multiple
                value={formik.values.actorIds}
                onChange={formik.handleChange}
                renderValue={(selected) =>
                  actors
                    .filter((actor: any) => selected.includes(actor.id))
                    .map((actor: any) => actor.name)
                    .join(', ')
                }
              >
                {actors.map((actor: any) => (
                  <MenuItem key={actor.id} value={actor.id}>
                    {actor.name}
                  </MenuItem>
                ))}
              </Select>
              {formik.touched.actorIds && formik.errors.actorIds && (
                <Typography color="error" variant="caption">
                  {Array.isArray(formik.errors.actorIds)
                    ? formik.errors.actorIds.join(', ')
                    : typeof formik.errors.actorIds === 'object'
                      ? JSON.stringify(formik.errors.actorIds)
                      : String(formik.errors.actorIds)}
                </Typography>
              )}
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Box sx={{ border: '1px dashed grey', borderRadius: 1, p: 2, textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Typography variant="subtitle1" gutterBottom>
                {t('movies.poster')}
              </Typography>
              
              {previewUrl ? (
                <Box sx={{ position: 'relative', mb: 2, flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img 
                    src={previewUrl} 
                    alt={t('movies.posterPreview')} 
                    style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain' }} 
                  />
                  <IconButton 
                    sx={{ 
                      position: 'absolute', 
                      top: 0, 
                      right: 0, 
                      bgcolor: 'rgba(0,0,0,0.3)', 
                      color: 'white',
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.5)' }
                    }}
                    onClick={handleRemoveImage}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              ) : (
                <Box 
                  sx={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    bgcolor: 'rgba(0,0,0,0.04)',
                    borderRadius: 1,
                    p: 3,
                    mb: 2,
                    flexGrow: 1
                  }}
                >
                  <MovieIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    {t('movies.noPoster')}
                  </Typography>
                </Box>
              )}
              
              <input
                accept="image/*"
                id="poster-upload"
                type="file"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <label htmlFor="poster-upload">
                <Button 
                  variant="outlined" 
                  component="span" 
                  startIcon={<CloudUploadIcon />}
                  fullWidth
                >
                  {t('movies.uploadPoster')}
                </Button>
              </label>
            </Box>

            <Box sx={{ border: '1px dashed grey', borderRadius: 1, p: 2, textAlign: 'center', mb: 2 }}>
              <Typography variant="subtitle1" gutterBottom>
                Ảnh nhỏ (Small Poster)
              </Typography>
              {smallImgPreview && (
                <Box sx={{ mb: 1 }}>
                  <img src={smallImgPreview} alt="Small Poster" style={{ maxWidth: '100%', maxHeight: 120 }} />
                </Box>
              )}
              <input
                accept="image/*"
                id="small-img-upload"
                type="file"
                style={{ display: 'none' }}
                onChange={handleSmallImgChange}
              />
              <label htmlFor="small-img-upload">
                <Button variant="outlined" component="span" fullWidth>
                  Chọn ảnh nhỏ
                </Button>
              </label>
              {formik.touched.smallImgUrlFile && formik.errors.smallImgUrlFile && (
                <Typography color="error" variant="caption">{formik.errors.smallImgUrlFile}</Typography>
              )}
            </Box>

            <Box sx={{ border: '1px dashed grey', borderRadius: 1, p: 2, textAlign: 'center' }}>
              <Typography variant="subtitle1" gutterBottom>
                Ảnh lớn (Big Poster)
              </Typography>
              {bigImgPreview && (
                <Box sx={{ mb: 1 }}>
                  <img src={bigImgPreview} alt="Big Poster" style={{ maxWidth: '100%', maxHeight: 120 }} />
                </Box>
              )}
              <input
                accept="image/*"
                id="big-img-upload"
                type="file"
                style={{ display: 'none' }}
                onChange={handleBigImgChange}
              />
              <label htmlFor="big-img-upload">
                <Button variant="outlined" component="span" fullWidth>
                  Chọn ảnh lớn
                </Button>
              </label>
              {formik.touched.bigImgUrlFile && formik.errors.bigImgUrlFile && (
                <Typography color="error" variant="caption">{formik.errors.bigImgUrlFile}</Typography>
              )}
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" variant="contained" color="primary">
          {movie ? t('common.update') : t('common.create')}
        </Button>
      </DialogActions>
    </form>
  );
};

export default MovieForm; 