import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Container,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Box,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Pagination,
  Chip,
  Button,
  CircularProgress,
  useMediaQuery,
  Paper,
  alpha,
  Skeleton,
  Tooltip,
  Tab,
  Tabs,
  IconButton,
  Divider,
  Rating,
  Modal,
  Backdrop,
  Fade,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";
import SearchIcon from "@mui/icons-material/Search";
import { useNavigate } from "react-router-dom";
import {
  fetchMovies,
  fetchShowingMovies,
  fetchUpcomingMovies,
  MovieFilters,
} from "../../services/movieService";
import { Movie } from "../../types";
import StarIcon from "@mui/icons-material/Star";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import LocalActivityIcon from "@mui/icons-material/LocalActivity";
import FilterListIcon from "@mui/icons-material/FilterList";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import LocalMoviesIcon from "@mui/icons-material/LocalMovies";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import CloseIcon from "@mui/icons-material/Close";

const MovieList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "md"));

  const [page, setPage] = useState(0);
  const [tabValue, setTabValue] = useState(0);
  const [filters, setFilters] = useState<MovieFilters>({
    searchTerm: "",
    status: "SHOWING",
    genre: "",
  });

  // State for trailer modal
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [currentTrailer, setCurrentTrailer] = useState("");

  // Featured cities (similar to MoMo Cinema)
  const cities = [
    { id: "hcm", name: "TP. Hồ Chí Minh" },
    { id: "hn", name: "Hà Nội" },
    { id: "dn", name: "Đà Nẵng" },
    { id: "ct", name: "Cần Thơ" },
    { id: "hp", name: "Hải Phòng" },
  ];

  const [selectedCity, setSelectedCity] = useState("hcm");

  // Fetch all movies with pagination and filters
  const {
    data: moviesData,
    isLoading: isAllMoviesLoading,
    isError: isAllMoviesError,
    error: allMoviesError,
  } = useQuery({
    queryKey: ["movies", page, filters],
    queryFn: () => fetchMovies(page, 12, filters),
    enabled: tabValue === 0,
  });

  // Fetch showing movies
  const {
    data: showingMovies,
    isLoading: isShowingLoading,
    isError: isShowingError,
    error: showingError,
  } = useQuery({
    queryKey: ["showingMovies"],
    queryFn: fetchShowingMovies,
    enabled: tabValue === 1,
  });

  // Fetch upcoming movies
  const {
    data: upcomingMovies,
    isLoading: isUpcomingLoading,
    isError: isUpcomingError,
    error: upcomingError,
  } = useQuery({
    queryKey: ["upcomingMovies"],
    queryFn: fetchUpcomingMovies,
    enabled: tabValue === 2,
  });

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handlePageChange = (
    event: React.ChangeEvent<unknown>,
    value: number
  ) => {
    setPage(value - 1);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFilters({ ...filters, searchTerm: event.target.value });
    setPage(0);
  };

  const handleGenreChange = (event: React.ChangeEvent<{ value: unknown }>) => {
    setFilters({ ...filters, genre: event.target.value as string });
    setPage(0);
  };

  const handleCityChange = (cityId: string) => {
    setSelectedCity(cityId);
  };

  const handleMovieClick = (movieId: number) => {
    navigate(`/movies/${movieId}`);
  };

  // Handle trailer popup open and close
  const handleTrailerOpen = (trailerUrl: string | undefined) => {
    if (trailerUrl) {
      setCurrentTrailer(formatTrailerUrl(trailerUrl));
      setTrailerOpen(true);
    }
  };

  const handleTrailerClose = () => {
    setTrailerOpen(false);
    setTimeout(() => setCurrentTrailer(""), 300); // Clear URL after fade out animation
  };

  // Format trailer URL for embed
  const formatTrailerUrl = (url: string): string => {
    // Convert YouTube watch URLs to embed format
    if (url.includes("youtube.com/watch?v=")) {
      const videoId = url.split("v=")[1].split("&")[0];
      return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    }

    // Convert YouTube shortened URLs
    if (url.includes("youtu.be/")) {
      const videoId = url.split("youtu.be/")[1].split("?")[0];
      return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    }

    // If it's already an embed URL, just return it
    if (url.includes("youtube.com/embed/")) {
      if (!url.includes("autoplay=1")) {
        return url + (url.includes("?") ? "&" : "?") + "autoplay=1";
      }
      return url;
    }

    // For other video platforms or if format is unknown, return as is
    return url;
  };

  // Helper to get the appropriate rating value
  const getRatingValue = (movie: Movie): string => {
    if (movie.rating) return parseFloat(movie.rating).toFixed(1);
    return (Math.random() * 2 + 3).toFixed(1); // Random giữa 3.0 và 5.0, với 1 chữ số thập phân
  };

  // Helper to format release date
  const formatReleaseDate = (dateString?: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("vi-VN", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
  };

  // Generate mock genres for the filter (similar to MoMo)
  const genres = [
    { id: "all", name: "Tất cả" },
    { id: "action", name: "Hành động" },
    { id: "comedy", name: "Hài" },
    { id: "drama", name: "Tâm lý" },
    { id: "horror", name: "Kinh dị" },
    { id: "scifi", name: "Khoa học viễn tưởng" },
    { id: "adventure", name: "Phiêu lưu" },
    { id: "animation", name: "Hoạt hình" },
    { id: "family", name: "Gia đình" },
  ];

  // Image Slider Component
  const Slider: React.FC = () => {
    const [currentSlide, setCurrentSlide] = useState(0);
    const slideImages = [
      "https://cdn.galaxycine.vn/media/2025/5/23/doraemon-movie-44-1_1748017461000.jpg", // Replace with your actual movie banner images
      "https://cdn.galaxycine.vn/media/2025/5/30/bring-her-back-3_1748596409035.jpg",
      "https://cdn.galaxycine.vn/media/2025/5/9/mi8-2048_1746763282349.jpg",
      "https://cdn.galaxycine.vn/media/2025/6/3/duoi-day-ho-p-2048_1748921724215.jpg",
    ];

    useEffect(() => {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slideImages.length);
      }, 2000); // Change slide every 2 seconds

      return () => clearInterval(interval);
    }, [slideImages.length]);

    const handleDotClick = (index: number) => {
      setCurrentSlide(index);
    };

    return (
      <Box sx={{ position: "relative", height: "100%", width: "100%" }}>
        {/* Slide images */}
        {slideImages.map((image, index) => (
          <Box
            key={index}
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              opacity: currentSlide === index ? 1 : 0,
              transition: "opacity 0.8s ease-in-out",
              backgroundImage: `url(${image})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              "&::after": {
                content: '""',
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                background:
                  "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0.6) 100%)",
              },
            }}
          />
        ))}

        {/* Navigation dots */}
        <Box
          sx={{
            position: "absolute",
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: 1,
            zIndex: 2,
          }}
        >
          {slideImages.map((_, index) => (
            <Box
              key={index}
              onClick={() => handleDotClick(index)}
              sx={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                backgroundColor:
                  currentSlide === index ? "#e94e99" : "rgba(255,255,255,0.6)",
                cursor: "pointer",
                transition: "background-color 0.3s ease",
                border: "2px solid white",
                boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
              }}
            />
          ))}
        </Box>
      </Box>
    );
  };

  const renderMovieCard = (movie: Movie) => {
    // Prepare data
    const title = movie.title || movie.name || "";
    const description = movie.description || movie.summary || "";
    const releaseDate = movie.releaseDate || movie.releasedDate || "";
    const posterUrl =
      movie.posterUrl || movie.imageSmallUrl || movie.imageLargeUrl || "";
    const movieStatus =
      movie.status === "SHOWING"
        ? "ACTIVE"
        : movie.status === "UPCOMING"
        ? "INACTIVE"
        : movie.status;
    const ratingValue = getRatingValue(movie);
    const ageRestriction =
      movie.ageRestriction || (movie.ageLimit ? `C${movie.ageLimit}` : "P");
    const reviewCount = Math.floor(Math.random() * 1000) + 100;

    // MoMo-style card
    return (
      <Grid item xs={6} sm={4} md={3} key={movie.id}>
        <Card
          sx={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            borderRadius: "16px",
            overflow: "hidden",
            boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
            transition: "all 0.3s ease",
            position: "relative",
            "&:hover": {
              transform: "translateY(-8px)",
              boxShadow: "0 12px 24px rgba(0,0,0,0.15)",
              "& .movie-card-overlay": {
                opacity: 1,
              },
              "& .movie-card-actions": {
                opacity: 1,
                transform: "translateY(0)",
              },
            },
          }}
          onClick={() => handleMovieClick(movie.id)}
        >
          {/* Badge for status */}
          {movieStatus && (
            <Chip
              label={movieStatus === "ACTIVE" ? "Đang chiếu" : "Sắp chiếu"}
              color={movieStatus === "ACTIVE" ? "success" : "info"}
              size="small"
              sx={{
                position: "absolute",
                top: 12,
                left: 12,
                zIndex: 10,
                height: "24px",
                fontSize: "0.75rem",
                fontWeight: 600,
                boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                color: "white",
                backgroundColor:
                  movieStatus === "ACTIVE" ? "#1db76b" : "#2196f3",
              }}
            />
          )}

          {/* Age restriction */}
          {ageRestriction && (
            <Chip
              label={ageRestriction}
              size="small"
              sx={{
                position: "absolute",
                top: 12,
                right: 12,
                zIndex: 10,
                height: "24px",
                width: "24px",
                fontSize: "0.75rem",
                fontWeight: 600,
                boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                color: "white",
                backgroundColor:
                  ageRestriction === "P"
                    ? "#1db76b"
                    : ageRestriction === "C13"
                    ? "#ff9800"
                    : ageRestriction === "C16"
                    ? "#f44336"
                    : ageRestriction === "C18"
                    ? "#d32f2f"
                    : "#9c27b0",
              }}
            />
          )}

          {/* Poster Image */}
          <Box
            sx={{
              position: "relative",
              paddingTop: "150%",
              overflow: "hidden",
            }}
          >
            <CardMedia
              component="img"
              image={
                posterUrl ||
                "https://via.placeholder.com/300x450?text=No+Poster"
              }
              alt={title}
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transition: "transform 0.5s ease",
              }}
            />

            {/* Overlay with actions */}
            <Box
              className="movie-card-overlay"
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                background:
                  "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 40%, rgba(0,0,0,0.2) 70%, rgba(0,0,0,0) 100%)",
                opacity: 0,
                transition: "opacity 0.3s ease",
              }}
            />

            {/* Trailer button - similar to MoMo */}
            <Box
              className="movie-card-actions"
              sx={{
                position: "absolute",
                bottom: 0,
                left: 0,
                width: "100%",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                opacity: 0,
                transform: "translateY(10px)",
                transition: "opacity 0.3s ease, transform 0.3s ease",
                zIndex: 2,
              }}
            >
              <Button
                variant="contained"
                size="small"
                startIcon={<PlayArrowIcon />}
                sx={{
                  width: "100%",
                  borderRadius: "8px",
                  backgroundColor: "rgba(255,255,255,0.2)",
                  backdropFilter: "blur(4px)",
                  color: "white",
                  marginBottom: "8px",
                  textTransform: "none",
                  fontWeight: 600,
                  "&:hover": {
                    backgroundColor: "rgba(255,255,255,0.3)",
                  },
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (movie.trailerUrl) {
                    handleTrailerOpen(movie.trailerUrl);
                  }
                }}
              >
                Xem trailer
              </Button>

              <Button
                variant="contained"
                size="small"
                startIcon={<LocalActivityIcon />}
                sx={{
                  width: "100%",
                  borderRadius: "8px",
                  backgroundColor:
                    movieStatus === "ACTIVE"
                      ? "#e94e99"
                      : "rgba(255,255,255,0.2)",
                  color: "white",
                  textTransform: "none",
                  fontWeight: 600,
                  "&:hover": {
                    backgroundColor:
                      movieStatus === "ACTIVE"
                        ? "#d83884"
                        : "rgba(255,255,255,0.3)",
                  },
                }}
                disabled={movieStatus !== "ACTIVE"}
              >
                {movieStatus === "ACTIVE" ? "Mua vé" : "Sắp chiếu"}
              </Button>
            </Box>
          </Box>

          <CardContent sx={{ p: 2, flexGrow: 1 }}>
            {/* Title */}
            <Typography
              variant="subtitle1"
              component="h3"
              sx={{
                fontWeight: 700,
                fontSize: "1rem",
                mb: 1,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                textOverflow: "ellipsis",
                height: "48px",
              }}
            >
              {title}
            </Typography>

            {/* Metadata */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                mb: 1,
                opacity: 0.8,
              }}
            >
              <AccessTimeIcon
                sx={{ fontSize: "0.875rem", mr: 0.5, color: "text.secondary" }}
              />
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ mr: 1.5 }}
              >
                {movie.duration} phút
              </Typography>

              {releaseDate && (
                <>
                  <CalendarMonthIcon
                    sx={{
                      fontSize: "0.875rem",
                      mr: 0.5,
                      color: "text.secondary",
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {formatReleaseDate(releaseDate)}
                  </Typography>
                </>
              )}
            </Box>

            {/* Rating */}
            <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
              <Rating
                value={parseFloat(ratingValue)}
                precision={0.5}
                readOnly
                size="small"
                emptyIcon={
                  <StarIcon style={{ opacity: 0.3 }} fontSize="inherit" />
                }
              />
              <Typography
                variant="caption"
                sx={{ ml: 0.5, fontWeight: 500, color: "#f5b400" }}
              >
                {ratingValue}
              </Typography>
              <Typography
                variant="caption"
                sx={{ ml: 0.5, color: "text.secondary" }}
              >
                ({reviewCount})
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Grid>
    );
  };

  const renderSkeleton = () => {
    return Array.from(new Array(8)).map((_, index) => (
      <Grid item xs={6} sm={4} md={3} key={index}>
        <Card sx={{ height: "100%", borderRadius: "16px", overflow: "hidden" }}>
          <Skeleton
            variant="rectangular"
            height={0}
            sx={{ paddingTop: "150%", position: "relative" }}
          />
          <CardContent>
            <Skeleton variant="text" height={28} width="90%" />
            <Skeleton variant="text" height={16} width="60%" />
            <Skeleton variant="text" height={16} width="40%" />
          </CardContent>
        </Card>
      </Grid>
    ));
  };

  const isLoading = isAllMoviesLoading || isShowingLoading || isUpcomingLoading;
  const isError = isAllMoviesError || isShowingError || isUpcomingError;
  const error = allMoviesError || showingError || upcomingError;

  let moviesToRender: Movie[] = [];
  let totalPages = 0;

  if (tabValue === 0 && moviesData) {
    moviesToRender =
      moviesData.content && Array.isArray(moviesData.content)
        ? moviesData.content
        : Array.isArray(moviesData)
        ? moviesData
        : [];

    totalPages = moviesData.totalPages || 1;
  } else if (tabValue === 1) {
    moviesToRender =
      showingMovies && Array.isArray(showingMovies) ? showingMovies : [];
    totalPages = 1;
  } else if (tabValue === 2) {
    moviesToRender =
      upcomingMovies && Array.isArray(upcomingMovies) ? upcomingMovies : [];
    totalPages = 1;
  }

  if (!Array.isArray(moviesToRender)) {
    moviesToRender = [];
  }

  return (
    <Box sx={{ bgcolor: "#f9f9f9", minHeight: "100vh" }}>
      {/* Trailer Modal */}
      <Modal
        open={trailerOpen}
        onClose={handleTrailerClose}
        closeAfterTransition
        slots={{ backdrop: Backdrop }}
        slotProps={{
          backdrop: {
            timeout: 500,
            style: {
              backgroundColor: "rgba(0, 0, 0, 0.9)",
              backdropFilter: "blur(5px)",
            },
          },
        }}
      >
        <Fade in={trailerOpen}>
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: { xs: "90%", sm: "80%", md: "70%" },
              maxWidth: "1000px",
              bgcolor: "transparent",
              boxShadow: 24,
              p: 0,
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <Box sx={{ position: "relative" }}>
              <IconButton
                aria-label="close"
                onClick={handleTrailerClose}
                sx={{
                  position: "absolute",
                  right: "-40px",
                  top: 0,
                  color: "white",
                  zIndex: 2,
                  bgcolor: "rgba(255,255,255,0.1)",
                  "&:hover": {
                    bgcolor: "rgba(255,255,255,0.2)",
                  },
                }}
              >
                <CloseIcon />
              </IconButton>
              <Box sx={{ position: "relative", paddingTop: "56.25%" }}>
                {" "}
                {/* 16:9 aspect ratio */}
                <iframe
                  src={currentTrailer}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    border: "none",
                  }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title="Movie Trailer"
                />
              </Box>
            </Box>
          </Box>
        </Fade>
      </Modal>

      {/* Full-width image slider - replaces the previous Box */}
      <Box
        sx={{
          position: "relative",
          height: { xs: "280px", sm: "380px", md: "450px" },
          overflow: "hidden",
          width: "100%",
        }}
      >
        {/* Slider component */}
        <Slider />
      </Box>

      {/* Push the search container down a bit */}
      <Container
        maxWidth="lg"
        sx={{
          mt: { xs: -3, sm: -4, md: -5 },
          position: "relative",
          zIndex: 11,
          mb: 8,
        }}
      ></Container>

      {/* Main content */}
      <Container
        maxWidth="lg"
        sx={{ mt: -5, position: "relative", zIndex: 3, mb: 8 }}
      >
        {/* Movie filters & search - MoMo style */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: "16px",
            mb: 3,
            boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                placeholder="Tìm kiếm phim..."
                variant="outlined"
                value={filters.searchTerm}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: "#e94e99" }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#e94e99",
                    },
                  },
                  "& .MuiInputLabel-root.Mui-focused": {
                    color: "#e94e99",
                  },
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <FilterListIcon sx={{ color: "#666" }} />
                <FormControl fullWidth>
                  <Select
                    displayEmpty
                    value={filters.genre}
                    onChange={handleGenreChange as any}
                    sx={{
                      borderRadius: "10px",
                      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                        borderColor: "#e94e99",
                      },
                    }}
                  >
                    <MenuItem value="">Tất cả thể loại</MenuItem>
                    {genres.map((genre) => (
                      <MenuItem key={genre.id} value={genre.id}>
                        {genre.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Grid>
          </Grid>
        </Paper>

        {/* Tab navigation - MoMo style */}
        <Box sx={{ mb: 4 }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            sx={{
              "& .MuiTabs-indicator": {
                backgroundColor: "#e94e99",
                height: 3,
                borderRadius: "3px",
              },
              "& .MuiTab-root": {
                fontWeight: 700,
                fontSize: "1rem",
                textTransform: "none",
                color: "#666",
                "&.Mui-selected": {
                  color: "#e94e99",
                },
              },
            }}
          >
            <Tab
              label="Tất cả"
              icon={<LocalMoviesIcon />}
              iconPosition="start"
              sx={{ mr: 2 }}
            />
            <Tab
              label="Đang chiếu"
              icon={<LocalActivityIcon />}
              iconPosition="start"
              sx={{ mr: 2 }}
            />
            <Tab
              label="Sắp chiếu"
              icon={<CalendarMonthIcon />}
              iconPosition="start"
            />
          </Tabs>
        </Box>

        {/* Loading state */}
        {isLoading && (
          <Grid container spacing={3}>
            {renderSkeleton()}
          </Grid>
        )}

        {/* Error state */}
        {isError && (
          <Paper
            elevation={0}
            sx={{
              p: 4,
              borderRadius: "16px",
              textAlign: "center",
              boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
            }}
          >
            <Typography color="error" variant="h6" gutterBottom>
              Không thể tải danh sách phim
            </Typography>
            <Typography color="textSecondary" sx={{ mb: 3 }}>
              {(error as Error)?.message ||
                "Đã xảy ra lỗi. Vui lòng thử lại sau."}
            </Typography>
            <Button
              variant="contained"
              sx={{
                borderRadius: "10px",
                bgcolor: "#e94e99",
                "&:hover": {
                  bgcolor: "#d83884",
                },
              }}
              onClick={() => window.location.reload()}
            >
              Thử lại
            </Button>
          </Paper>
        )}

        {/* Movie Grid - MoMo style */}
        {!isLoading &&
          !isError &&
          Array.isArray(moviesToRender) &&
          moviesToRender.length > 0 && (
            <Box>
              {/* Section title - MoMo style */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 3,
                }}
              >
                <Typography
                  variant="h5"
                  component="h2"
                  sx={{
                    fontWeight: 700,
                    fontSize: { xs: "1.3rem", sm: "1.5rem" },
                    color: "#222",
                  }}
                >
                  {tabValue === 0
                    ? "Tất cả phim"
                    : tabValue === 1
                    ? "Phim đang chiếu"
                    : "Phim sắp chiếu"}
                  <Box
                    component="span"
                    sx={{
                      display: "inline-block",
                      ml: 1,
                      bgcolor: alpha("#e94e99", 0.1),
                      color: "#e94e99",
                      borderRadius: "20px",
                      px: 1.5,
                      py: 0.5,
                      fontSize: "0.9rem",
                      fontWeight: 600,
                    }}
                  >
                    {moviesToRender.length}
                  </Box>
                </Typography>

                <Button
                  variant="text"
                  endIcon={<ArrowForwardIosIcon fontSize="small" />}
                  sx={{
                    color: "#e94e99",
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                  }}
                >
                  Xem tất cả
                </Button>
              </Box>

              <Grid container spacing={3}>
                {moviesToRender.map(renderMovieCard)}
              </Grid>
            </Box>
          )}

        {/* Empty state */}
        {!isLoading &&
          !isError &&
          (!Array.isArray(moviesToRender) || moviesToRender.length === 0) && (
            <Paper
              elevation={0}
              sx={{
                p: 4,
                borderRadius: "16px",
                textAlign: "center",
                boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
              }}
            >
              <Box sx={{ mb: 2 }}>
                <LocalMoviesIcon
                  sx={{ fontSize: 64, color: alpha("#e94e99", 0.3) }}
                />
              </Box>
              <Typography variant="h6" gutterBottom>
                Không tìm thấy phim nào
              </Typography>
              <Typography color="textSecondary" sx={{ mb: 3 }}>
                Không có phim nào phù hợp với tìm kiếm của bạn. Vui lòng thử tìm
                kiếm khác.
              </Typography>
              {filters.searchTerm && (
                <Button
                  variant="outlined"
                  onClick={() => setFilters({ ...filters, searchTerm: "" })}
                  sx={{
                    borderRadius: "10px",
                    borderColor: "#e94e99",
                    color: "#e94e99",
                    "&:hover": {
                      borderColor: "#d83884",
                      backgroundColor: alpha("#e94e99", 0.05),
                    },
                  }}
                >
                  Xóa tìm kiếm
                </Button>
              )}
            </Paper>
          )}

        {/* Pagination - MoMo style */}
        {tabValue === 0 && totalPages > 1 && (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 5 }}>
            <Pagination
              count={totalPages}
              page={page + 1}
              onChange={handlePageChange}
              siblingCount={1}
              boundaryCount={1}
              sx={{
                "& .MuiPaginationItem-root": {
                  borderRadius: "8px",
                  "&.Mui-selected": {
                    backgroundColor: "#e94e99",
                    color: "white",
                    fontWeight: 700,
                    "&:hover": {
                      backgroundColor: "#d83884",
                    },
                  },
                },
              }}
            />
          </Box>
        )}

        {/* Promotions section - MoMo style */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: "16px",
            mt: 6,
            boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
            background:
              "linear-gradient(135deg, rgba(233, 78, 153, 0.05) 0%, rgba(181, 45, 168, 0.05) 100%)",
            border: "1px solid rgba(233, 78, 153, 0.1)",
          }}
        >
          <Typography
            variant="h5"
            component="h2"
            sx={{
              fontWeight: 700,
              mb: 3,
              color: "#e94e99",
            }}
          >
            Ưu đãi đặc biệt
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={4}>
              <Paper
                elevation={0}
                sx={{
                  borderRadius: "12px",
                  overflow: "hidden",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                  height: "100%",
                  transition: "transform 0.3s ease",
                  "&:hover": {
                    transform: "translateY(-5px)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                  },
                }}
              >
                <Box sx={{ position: "relative", paddingTop: "56.25%" }}>
                  <img
                    src="https://homepage.momocdn.net/blogscontents/momo-amazone-s3-api-250416161316-638804167960142864.jpg"
                    alt="Ưu đãi"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </Box>
                <Box sx={{ p: 2 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 600, mb: 1 }}
                  >
                    Giảm 50K cho lần đặt vé đầu tiên
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Áp dụng cho tất cả khách hàng mới
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={4}>
              <Paper
                elevation={0}
                sx={{
                  borderRadius: "12px",
                  overflow: "hidden",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                  height: "100%",
                  transition: "transform 0.3s ease",
                  "&:hover": {
                    transform: "translateY(-5px)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                  },
                }}
              >
                <Box sx={{ position: "relative", paddingTop: "56.25%" }}>
                  <img
                    src="https://homepage.momocdn.net/blogscontents/momo-amazone-s3-api-250425134440-638811854802837309.jpg"
                    alt="Ưu đãi"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </Box>
                <Box sx={{ p: 2 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 600, mb: 1 }}
                  >
                    Giảm đến 30K cho vé đôi
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Áp dụng cho suất chiếu cuối tuần
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} sm={6} md={4}>
              <Paper
                elevation={0}
                sx={{
                  borderRadius: "12px",
                  overflow: "hidden",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                  height: "100%",
                  transition: "transform 0.3s ease",
                  "&:hover": {
                    transform: "translateY(-5px)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                  },
                }}
              >
                <Box sx={{ position: "relative", paddingTop: "56.25%" }}>
                  <img
                    src="https://homepage.momocdn.net/blogscontents/momo-amazone-s3-api-250425134116-638811852763586572.jpg"
                    alt="Ưu đãi"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                </Box>
                <Box sx={{ p: 2 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 600, mb: 1 }}
                  >
                    Combo bắp nước chỉ 79K
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Tiết kiệm đến 20% giá gốc
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Paper>
      </Container>
    </Box>
  );
};

export default MovieList;
