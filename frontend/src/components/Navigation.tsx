import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Box,
  useMediaQuery,
  useTheme,
  Avatar,
  Divider,
  Chip,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Home,
  Restaurant,
  ChildCare,
  CreditCard,
  Event,
  Inventory,
  TrendingUp,
  Person,
  Logout,
  Close,
  ReceiptLong,
  Kitchen as KitchenIcon,
  People,
  AdminPanelSettings,
  Settings,
  Group,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.jpg";
import { Security } from "@mui/icons-material";

const Navigation = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { user, logout, hasPermission, loading } = useAuth();

  const allMenuItems = [
    { icon: <Home />, text: "หน้าแรก", path: "/", emoji: "🏠", page: "home" },
    {
      icon: <Restaurant />,
      text: "เมนูอาหาร",
      path: "/menu",
      emoji: "🍕",
      page: "menu",
    },
    {
      icon: <ChildCare />,
      text: "พื้นที่เล่น",
      path: "/play-area",
      emoji: "🎪",
      page: "play-area",
    },
    {
      icon: <CreditCard />,
      text: "ขายสินค้า (POS)",
      path: "/pos",
      emoji: "🛍️",
      page: "pos",
    },
    {
      icon: <ReceiptLong />,
      text: "ออเดอร์",
      path: "/orders",
      emoji: "🧾",
      page: "orders",
    },
    {
      icon: <KitchenIcon />,
      text: "ครัว (KDS)",
      path: "/kitchen",
      emoji: "🍳",
      page: "kitchen",
    },
    {
      icon: <People />,
      text: "สมาชิก",
      path: "/members",
      emoji: "👥",
      page: "members",
    },
    {
      icon: <Event />,
      text: "จองโต๊ะ",
      path: "/bookings",
      emoji: "📅",
      page: "bookings",
    },
    {
      icon: <Inventory />,
      text: "คลังสินค้า",
      path: "/inventory",
      emoji: "📦",
      page: "inventory",
    },
    {
      icon: <TrendingUp />,
      text: "รายงาน",
      path: "/reports",
      emoji: "📊",
      page: "reports",
    },
    {
      icon: <Security />,
      text: "จัดการสิทธิ์",
      path: "/dynamic-permissions",
      emoji: "🛡️",
      page: "permissions",
    },
    {
      icon: <Group />,
      text: "จัดการผู้ใช้",
      path: "/user-management",
      emoji: "👥",
      page: "user-management",
    },
  ];

  // Filter menu items based on user permissions
  const menuItems = allMenuItems.filter((item) => hasPermission(item.page));

  const handleDrawerToggle = () => {
    setDrawerOpen(!drawerOpen);
  };

  const handleNavigation = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    // Add a delay to ensure auth state and loading state are updated
    setTimeout(() => {
      if (!loading) {
        navigate("/login", { replace: true });
        setDrawerOpen(false);
      }
    }, 100);
  };

  const drawer = (
    <Box
      sx={{
        width: 280,
        height: "100%",
        background: "linear-gradient(180deg, #ffb5e8 0%, #b4e7ff 100%)",
      }}
    >
      {/* Drawer Header */}
      <Box
        sx={{
          p: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box
            component="img"
            src={logo}
            alt="1derland Cafe"
            sx={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              objectFit: "cover",
              border: "2px solid white",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
            }}
          />
          <Box>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                color: "white",
                textShadow: "2px 2px 4px rgba(0,0,0,0.2)",
              }}
            >
              {user?.name || "1derland"}
            </Typography>
            <Chip
              label={user?.role || "guest"}
              size="small"
              sx={{
                height: 20,
                fontSize: "0.7rem",
                background: "rgba(255, 255, 255, 0.3)",
                color: "white",
                fontWeight: 600,
              }}
            />
          </Box>
        </Box>
        {isMobile && (
          <IconButton onClick={handleDrawerToggle} sx={{ color: "white" }}>
            <Close />
          </IconButton>
        )}
      </Box>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.3)" }} />

      {/* Menu Items */}
      <List sx={{ px: 2, py: 2 }}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 1 }}>
              <ListItemButton
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderRadius: "1rem",
                  background: isActive
                    ? "rgba(255, 255, 255, 0.9)"
                    : "transparent",
                  backdropFilter: isActive ? "blur(10px)" : "none",
                  boxShadow: isActive ? "0 4px 12px rgba(0,0,0,0.1)" : "none",
                  transition: "all 0.3s ease",
                  "&:hover": {
                    background: "rgba(255, 255, 255, 0.8)",
                    transform: "translateX(4px)",
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    color: isActive ? "#ff6b9d" : "white",
                    minWidth: 40,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Typography
                        sx={{
                          fontWeight: isActive ? 600 : 500,
                          color: isActive ? "#2d3436" : "white",
                        }}
                      >
                        {item.text}
                      </Typography>
                      <Typography sx={{ fontSize: "1.2rem" }}>
                        {item.emoji}
                      </Typography>
                    </Box>
                  }
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.3)", my: 2 }} />

      {/* User Section */}
      <List sx={{ px: 2 }}>
        <ListItem disablePadding sx={{ mb: 1 }}>
          <ListItemButton
            onClick={() => handleNavigation("/profile")}
            sx={{
              borderRadius: "1rem",
              "&:hover": {
                background: "rgba(255, 255, 255, 0.8)",
              },
            }}
          >
            <ListItemIcon sx={{ color: "white", minWidth: 40 }}>
              <Person />
            </ListItemIcon>
            <ListItemText
              primary={
                <Typography sx={{ fontWeight: 500, color: "white" }}>
                  โปรไฟล์ 👤
                </Typography>
              }
            />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton
            onClick={handleLogout}
            sx={{
              borderRadius: "1rem",
              "&:hover": {
                background: "rgba(255, 107, 107, 0.2)",
              },
            }}
          >
            <ListItemIcon sx={{ color: "white", minWidth: 40 }}>
              <Logout />
            </ListItemIcon>
            <ListItemText
              primary={
                <Typography sx={{ fontWeight: 500, color: "white" }}>
                  ออกจากระบบ 🚪
                </Typography>
              }
            />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <>
      <AppBar
        position="sticky"
        sx={{
          background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{
              mr: 2,
              transition: "all 0.3s ease",
              "&:hover": {
                transform: "rotate(90deg)",
              },
            }}
          >
            <MenuIcon />
          </IconButton>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              flexGrow: 1,
              cursor: "pointer",
            }}
            onClick={() => handleNavigation("/")}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                fontSize: { xs: "1.2rem", sm: "1.5rem" },
                textShadow: "2px 2px 4px rgba(0,0,0,0.2)",
              }}
            >
              🎈 1derland Cafe
            </Typography>
          </Box>

          {!isMobile && user && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Typography
                variant="body2"
                sx={{
                  color: "white",
                  fontWeight: 500,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <span style={{ fontSize: "1.2rem" }}>{user.emoji}</span>
                {user.name}
              </Typography>
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  background: "rgba(255, 255, 255, 0.2)",
                  backdropFilter: "blur(10px)",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                  "&:hover": {
                    transform: "scale(1.1)",
                    background: "rgba(255, 255, 255, 0.3)",
                  },
                }}
                onClick={() => handleNavigation("/profile")}
              >
                <Person />
              </Avatar>
            </Box>
          )}
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={handleDrawerToggle}
        sx={{
          "& .MuiDrawer-paper": {
            border: "none",
            boxShadow: "4px 0 20px rgba(0,0,0,0.1)",
            background: "linear-gradient(180deg, #ffb5e8 0%, #b4e7ff 100%)",
          },
        }}
      >
        {drawer}
      </Drawer>
    </>
  );
};

export default Navigation;
