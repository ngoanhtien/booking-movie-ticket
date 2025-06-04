import React, { useState } from 'react';
import {
  Box,
  Button,
  Container,
  TextField,
  Typography,
  Paper,
  Alert,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router-dom';
import axiosInstance from '../../utils/axios';

const ForgotPassword: React.FC = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email) {
      setError(t('auth.emailRequired', 'Vui lòng nhập email.'));
      return;
    }
    setLoading(true);
    try {
      await axiosInstance.post('/user/resetPassword', { email });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.response?.data?.message || t('auth.forgotPasswordError', 'Gửi email thất bại. Vui lòng thử lại.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper
          elevation={3}
          sx={{
            padding: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <Typography component="h1" variant="h5">
            {t('auth.forgotPassword', 'Quên mật khẩu')}
          </Typography>

          {submitted ? (
            <>
              <Alert severity="success" sx={{ mt: 2, width: '100%' }}>
                {t('auth.forgotPasswordSuccess', 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.')}
              </Alert>
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <RouterLink to="/login" style={{ textDecoration: 'none', color: '#1976d2', fontSize: '0.875rem' }}>
                  {t('auth.backToLogin', 'Quay về đăng nhập')}
                </RouterLink>
              </Box>
            </>
          ) : (
            <>
              {error && (
                <Alert severity="error" sx={{ mt: 2, width: '100%' }}>
                  {error}
                </Alert>
              )}
              <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="email"
                  label={t('auth.email', 'Email')}
                  name="email"
                  autoComplete="email"
                  autoFocus
                  value={email}
                  onChange={handleChange}
                  disabled={loading}
                />
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  sx={{ mt: 3, mb: 2 }}
                  disabled={loading}
                >
                  {loading ? t('auth.sending', 'Đang gửi...') : t('auth.sendResetLink', 'Gửi liên kết đặt lại mật khẩu')}
                </Button>
              </Box>
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <RouterLink to="/login" style={{ textDecoration: 'none', color: '#1976d2', fontSize: '0.875rem' }}>
                  {t('auth.backToLogin', 'Quay về đăng nhập')}
                </RouterLink>
              </Box>
            </>
          )}
        </Paper>
      </Box>
    </Container>
  );
};

export default ForgotPassword; 