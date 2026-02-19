import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Box, Typography, Button, Paper } from "@mui/material";
import { Block, Home } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPage: string;
}

// Define all available pages in order of priority
const allPages = [
  { path: "/pos", permission: "pos" },
  { path: "/kitchen", permission: "kitchen" },
  { path: "/play-area", permission: "play-area" },
  { path: "/menu", permission: "menu" },
  { path: "/orders", permission: "orders" },
  { path: "/bookings", permission: "bookings" },
  { path: "/inventory", permission: "inventory" },
  { path: "/reports", permission: "reports" },
  { path: "/", permission: "home" },
];

const ProtectedRoute = ({ children, requiredPage }: ProtectedRouteProps) => {
  const { isAuthenticated, hasPermission, user, loading } = useAuth();
  const navigate = useNavigate();

  // Wait for auth to finish loading before making decisions
  if (loading) {
    return null; // or return a loading spinner
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If authenticated but no permission
  if (!hasPermission(requiredPage)) {
    // Find the first page the user has access to
    const firstAccessiblePage = allPages.find((page) =>
      hasPermission(page.permission),
    );

    // If trying to access home or if we found an accessible page, redirect there
    if (
      firstAccessiblePage &&
      (requiredPage === "home" || requiredPage === "profile")
    ) {
      return <Navigate to={firstAccessiblePage.path} replace />;
    }

    // For other pages without permission, show access denied message
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #ffb5e8 0%, #b4e7ff 50%, #b5ead7 100%)",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            maxWidth: 500,
            p: 6,
            borderRadius: "2rem",
            textAlign: "center",
            boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          }}
        >
          <Block
            sx={{
              fontSize: 80,
              color: "#ff6b6b",
              mb: 2,
            }}
          />
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              mb: 2,
              background: "linear-gradient(135deg, #ff6b6b 0%, #ff8787 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            🚫 ไม่มีสิทธิ์เข้าถึง
          </Typography>
          <Typography variant="body1" sx={{ color: "#636e72", mb: 1 }}>
            คุณไม่มีสิทธิ์เข้าถึงหน้านี้
          </Typography>
          <Typography variant="body2" sx={{ color: "#868e96", mb: 4 }}>
            บทบาทของคุณ:{" "}
            <strong>
              {user?.emoji} {user?.name}
            </strong>
          </Typography>
          <Button
            variant="contained"
            size="large"
            startIcon={<Home />}
            onClick={() => {
              // Find first accessible page and navigate there
              const accessiblePage = allPages.find((page) =>
                hasPermission(page.permission),
              );
              if (accessiblePage) {
                navigate(accessiblePage.path);
              } else {
                // If no accessible page found, logout
                navigate("/login", { replace: true });
              }
            }}
            sx={{
              borderRadius: "1rem",
              px: 4,
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            กลับหน้าหลัก
          </Button>
        </Paper>
      </Box>
    );
  }

  // If authenticated and has permission, render children
  return <>{children}</>;
};

export default ProtectedRoute;
