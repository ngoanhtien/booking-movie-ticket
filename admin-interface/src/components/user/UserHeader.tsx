import React, { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Box,
  Container,
  useMediaQuery,
  useTheme,
  Menu,
  MenuItem,
  Avatar,
  Divider,
  ListItemIcon,
  Tooltip,
  Badge,
  Drawer,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Menu as MenuIcon,
  AccountCircle,
  Logout,
  Movie,
  ConfirmationNumber,
  Person,
  History,
  Notifications,
  Language,
} from "@mui/icons-material";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../store";
import { logout } from "../../store/slices/authSlice";
import { useTranslation } from "react-i18next";

const UserHeader: React.FC = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector(
    (state: RootState) => state.auth
  );

  // State for user profile menu
  const [profileAnchorEl, setProfileAnchorEl] = useState<null | HTMLElement>(
    null
  );
  // State for mobile drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  // State for language menu
  const [languageAnchorEl, setLanguageAnchorEl] = useState<null | HTMLElement>(
    null
  );

  // Handle profile menu open
  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setProfileAnchorEl(event.currentTarget);
  };

  // Handle profile menu close
  const handleProfileMenuClose = () => {
    setProfileAnchorEl(null);
  };

  // Handle language menu open
  const handleLanguageMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setLanguageAnchorEl(event.currentTarget);
  };

  // Handle language menu close
  const handleLanguageMenuClose = () => {
    setLanguageAnchorEl(null);
  };

  // Handle change language
  const handleLanguageChange = (language: string) => {
    i18n.changeLanguage(language);
    handleLanguageMenuClose();
  };

  // Handle drawer toggle
  const toggleDrawer =
    (open: boolean) => (event: React.KeyboardEvent | React.MouseEvent) => {
      if (
        event.type === "keydown" &&
        ((event as React.KeyboardEvent).key === "Tab" ||
          (event as React.KeyboardEvent).key === "Shift")
      ) {
        return;
      }

      setDrawerOpen(open);
    };

  // Handle navigation
  const handleNavigation = (path: string) => {
    // Kiểm tra nếu user có role admin và đang ở trang admin thì không chuyển hướng đến user pages
    const isCurrentlyInAdmin = window.location.pathname.includes("/admin");
    const isAdminRole = user?.role === "ADMIN";

    if (isCurrentlyInAdmin && isAdminRole) {
      console.log("Prevented navigation from admin panel to:", path);
      // Đóng drawer nếu đang mở
      setDrawerOpen(false);
      return;
    }

    navigate(path);
    // Đóng drawer nếu đang mở
    setDrawerOpen(false);
    handleProfileMenuClose();
  };

  // Handle logout
  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
    handleProfileMenuClose();
  };

  // Mobile drawer content
  const drawerContent = (
    <Box
      sx={{ width: 250 }}
      role="presentation"
      onClick={toggleDrawer(false)}
      onKeyDown={toggleDrawer(false)}
    >
      <Box
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Typography variant="h6" color="primary" fontWeight="regular">
          {t("common.appName")}
        </Typography>
      </Box>
      <Divider />
      <List>
        <ListItem button onClick={() => handleNavigation("/movies")}>
          <ListItemIcon>
            <Movie />
          </ListItemIcon>
          <ListItemText primary={t("navigation.movies")} />
        </ListItem>

        {isAuthenticated && (
          <>
            <ListItem button onClick={() => handleNavigation("/booking")}>
              <ListItemIcon>
                <ConfirmationNumber />
              </ListItemIcon>
              <ListItemText primary={t("navigation.bookTicket")} />
            </ListItem>

            <ListItem button onClick={() => handleNavigation("/profile")}>
              <ListItemIcon>
                <Person />
              </ListItemIcon>
              <ListItemText primary={t("navigation.profile")} />
            </ListItem>

            <ListItem
              button
              onClick={() => handleNavigation("/booking-history")}
            >
              <ListItemIcon>
                <History />
              </ListItemIcon>
              <ListItemText primary={t("navigation.bookingHistory")} />
            </ListItem>
          </>
        )}
      </List>
      <Divider />
      <List>
        {!isAuthenticated ? (
          <>
            <ListItem button onClick={() => handleNavigation("/login")}>
              <ListItemText primary={t("auth.login")} />
            </ListItem>
            <ListItem button onClick={() => handleNavigation("/register")}>
              <ListItemText primary={t("auth.register")} />
            </ListItem>
          </>
        ) : (
          <ListItem button onClick={handleLogout}>
            <ListItemIcon>
              <Logout />
            </ListItemIcon>
            <ListItemText primary={t("auth.logout")} />
          </ListItem>
        )}
      </List>
    </Box>
  );

  return (
    <>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          top: 0,
          zIndex: 1200,
          background: "linear-gradient(90deg, #1565c0 0%, #42a5f5 100%)",
          boxShadow: "0 8px 32px 0 rgba(25, 118, 210, 0.18)",
          transition: "box-shadow 0.3s",
          px: 0,
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 1, md: 4 } }}>
          <Toolbar
            sx={{
              minHeight: { xs: 56, md: 72 },
              px: 0,
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              alignItems: { xs: "center", md: "center" },
              justifyContent: "space-between",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                width: { xs: "100%", md: "auto" },
                justifyContent: { xs: "center", md: "flex-start" },
              }}
            >
              <Typography
                variant="h3"
                noWrap
                component={RouterLink}
                to="/"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  fontWeight: 900,
                  color: "white",
                  textShadow: "0 4px 16px rgba(25,118,210,0.18)",
                  textDecoration: "none",
                  letterSpacing: 3,
                  fontSize: { xs: "2rem", md: "2.5rem" },
                  py: 1,
                  px: 2,
                  borderRadius: 3,
                  transition: "background 0.2s",
                  "&:hover": {
                    background: "rgba(255,255,255,0.08)",
                  },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    fontSize: { xs: 36, md: 44 },
                    mr: 1,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  🎬
                </Box>
                {t("common.appName")}
              </Typography>
            </Box>
            {/* Mobile menu button */}
            {isMobile ? (
              <IconButton
                size="large"
                edge="end"
                color="inherit"
                aria-label="menu"
                onClick={toggleDrawer(true)}
                sx={{
                  ml: "auto",
                  mt: { xs: 1, md: 0 },
                  bgcolor: "rgba(255,255,255,0.12)",
                  color: "white",
                  borderRadius: 2,
                  transition: "background 0.2s",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.22)" },
                }}
              >
                <MenuIcon />
              </IconButton>
            ) : (
              <Box
                sx={{
                  flexGrow: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                }}
              >
                <Button
                  component={RouterLink}
                  to="/movies"
                  sx={{
                    color: "white",
                    mx: 1.5,
                    fontWeight: 600,
                    borderRadius: 2,
                    px: 2,
                    py: 1,
                    fontSize: "1rem",
                    transition: "background 0.2s, transform 0.2s",
                    "&:hover": {
                      background: "rgba(255,255,255,0.10)",
                      transform: "translateY(-2px) scale(1.04)",
                    },
                  }}
                >
                  {t("navigation.movies")}
                </Button>
                {isAuthenticated && (
                  <Button
                    component={RouterLink}
                    to="/booking"
                    sx={{
                      color: "white",
                      mx: 1.5,
                      fontWeight: 600,
                      borderRadius: 2,
                      px: 2,
                      py: 1,
                      fontSize: "1rem",
                      transition: "background 0.2s, transform 0.2s",
                      "&:hover": {
                        background: "rgba(255,255,255,0.10)",
                        transform: "translateY(-2px) scale(1.04)",
                      },
                    }}
                  >
                    {t("navigation.bookTicket")}
                  </Button>
                )}
                {/* Right-side items */}
                <Box sx={{ display: "flex", alignItems: "center", ml: 2 }}>
                  {/* Language selector */}
                  <Tooltip title={t("common.language")}>
                    <IconButton
                      onClick={handleLanguageMenuOpen}
                      size="small"
                      sx={{
                        color: "white",
                        mx: 0.5,
                        bgcolor: "rgba(255,255,255,0.10)",
                        borderRadius: 2,
                        transition: "background 0.2s",
                        "&:hover": { bgcolor: "rgba(255,255,255,0.22)" },
                      }}
                    >
                      <Language />
                    </IconButton>
                  </Tooltip>
                  <Menu
                    anchorEl={languageAnchorEl}
                    open={Boolean(languageAnchorEl)}
                    onClose={handleLanguageMenuClose}
                    PaperProps={{ sx: { minWidth: 120 } }}
                  >
                    <MenuItem onClick={() => handleLanguageChange("vi")}>
                      Tiếng Việt
                    </MenuItem>
                    <MenuItem onClick={() => handleLanguageChange("en")}>
                      English
                    </MenuItem>
                  </Menu>
                  {/* User profile or login/register buttons */}
                  {!isAuthenticated ? (
                    <>
                      <Button
                        component={RouterLink}
                        to="/login"
                        sx={{
                          color: "white",
                          mx: 1,
                          fontWeight: 600,
                          borderRadius: 2,
                          px: 2,
                          py: 1,
                          fontSize: "1rem",
                          transition: "background 0.2s, transform 0.2s",
                          "&:hover": {
                            background: "rgba(255,255,255,0.18)",
                            transform: "translateY(-2px) scale(1.04)",
                          },
                        }}
                      >
                        {t("auth.login")}
                      </Button>
                      <Button
                        component={RouterLink}
                        to="/register"
                        variant="contained"
                        sx={{
                          mx: 1,
                          fontWeight: 700,
                          borderRadius: 2,
                          px: 2.5,
                          py: 1,
                          fontSize: "1rem",
                          background: "white",
                          color: "#1976d2",
                          boxShadow: "0 2px 8px 0 rgba(25,118,210,0.10)",
                          transition:
                            "background 0.2s, color 0.2s, transform 0.2s",
                          "&:hover": {
                            background: "#e3f2fd",
                            color: "#1565c0",
                            transform: "translateY(-2px) scale(1.04)",
                          },
                        }}
                      >
                        {t("auth.register")}
                      </Button>
                    </>
                  ) : (
                    <Box>
                      <Tooltip title={t("navigation.profile")}>
                        <IconButton
                          onClick={handleProfileMenuOpen}
                          size="small"
                          sx={{
                            color: "white",
                            mx: 0.5,
                            bgcolor: "rgba(255,255,255,0.10)",
                            borderRadius: 2,
                            transition: "background 0.2s",
                            "&:hover": { bgcolor: "rgba(255,255,255,0.22)" },
                          }}
                        >
                          <AccountCircle />
                        </IconButton>
                      </Tooltip>
                      <Menu
                        anchorEl={profileAnchorEl}
                        open={Boolean(profileAnchorEl)}
                        onClose={handleProfileMenuClose}
                        PaperProps={{ sx: { width: 220 } }}
                        transformOrigin={{
                          horizontal: "right",
                          vertical: "top",
                        }}
                        anchorOrigin={{
                          horizontal: "right",
                          vertical: "bottom",
                        }}
                      >
                        <Box sx={{ py: 1, px: 2 }}>
                          <Typography variant="subtitle1" noWrap>
                            {user?.name}
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            noWrap
                          >
                            {user?.email}
                          </Typography>
                        </Box>
                        <Divider />
                        <MenuItem onClick={() => handleNavigation("/profile")}>
                          <ListItemIcon>
                            <Person fontSize="small" />
                          </ListItemIcon>
                          {t("navigation.profile")}
                        </MenuItem>
                        <MenuItem
                          onClick={() => handleNavigation("/booking-history")}
                        >
                          <ListItemIcon>
                            <History fontSize="small" />
                          </ListItemIcon>
                          {t("navigation.bookingHistory")}
                        </MenuItem>
                        <Divider />
                        <MenuItem onClick={handleLogout}>
                          <ListItemIcon>
                            <Logout fontSize="small" />
                          </ListItemIcon>
                          {t("auth.logout")}
                        </MenuItem>
                      </Menu>
                    </Box>
                  )}
                </Box>
              </Box>
            )}
          </Toolbar>
        </Container>
      </AppBar>

      {/* Mobile navigation drawer */}
      <Drawer anchor="left" open={drawerOpen} onClose={toggleDrawer(false)}>
        {drawerContent}
      </Drawer>
    </>
  );
};

export default UserHeader;
