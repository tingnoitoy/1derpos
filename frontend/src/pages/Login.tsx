import { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
} from "@mui/material";
import {
  Lock,
  Person,
  Visibility,
  VisibilityOff,
  Login as LoginIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiLogin, type LoginApiResponse } from "../services";
import logo from "../assets/logo.jpg";

// Helper to map backend employee data to frontend user data
const mapBackendUserToFrontend = (employee: LoginApiResponse["employee"]) => {
  const roleDetails: { [key: string]: { emoji: string; color: string } } = {
    admin: { emoji: "👨‍💼", color: "#ff6b9d" },
    cashier: { emoji: "💰", color: "#4ecdc4" },
    kitchen: { emoji: "👨‍🍳", color: "#ffd93d" },
    staff: { emoji: "👤", color: "#9d84b7" },
  };

  return {
    id: employee.id,
    name: employee.name,
    role: employee.role,
    username: employee.name.toLowerCase().split(" ")[0], // Create a username
    ...(roleDetails[employee.role] || roleDetails.staff), // Spread emoji and color
  };
};

const Login = () => {
  const navigate = useNavigate();
  const auth = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginAttempted, setLoginAttempted] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("expired") === "true") {
      setSessionExpired(true);
      setError("เซสชันของคุณหมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่อีกครั้งเพื่อความปลอดภัย");
    }
  }, []);

  useEffect(() => {
    // Check if user is authenticated after login
    if (auth.isAuthenticated && !auth.loading) {
      console.log("User authenticated, navigating to home");
      navigate("/", { replace: true });
    }
  }, [auth.isAuthenticated, auth.loading, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Prevent multiple login attempts
    if (loginAttempted || loading) {
      console.log("Login already in progress, ignoring duplicate attempt");
      return;
    }

    setLoginAttempted(true);
    setError("");
    setLoading(true);

    try {
      const response = await apiLogin(username, password);

      // Transform backend data to frontend user format
      const user = mapBackendUserToFrontend(response.employee);

      // Update auth context with user data and token
      await auth.login(user, response.token);

      // Navigation is now handled by useEffect above
      console.log("Login successful, auth state updated");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unknown error occurred.",
      );
    } finally {
      setLoading(false);
      setLoginAttempted(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "linear-gradient(135deg, #ffb5e8 0%, #b4e7ff 50%, #b5ead7 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Container maxWidth="xs">
        <Card
          sx={{
            borderRadius: "2rem",
            boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          }}
        >
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ textAlign: "center", mb: 3 }}>
              <Box
                component="img"
                src={logo}
                alt="1derland Cafe Logo"
                sx={{
                  width: 120,
                  height: 120,
                  borderRadius: "50%",
                  objectFit: "cover",
                  mb: 2,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                }}
              />
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  background:
                    "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  mb: 1,
                }}
              >
                🎈 1derland Cafe
              </Typography>
              <Typography variant="subtitle1" sx={{ color: "#636e72" }}>
                กรุณาใส่ชื่อผู้ใช้และรหัสผ่านเพื่อเข้าสู่ระบบ
              </Typography>
            </Box>

            <form onSubmit={handleLogin}>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {sessionExpired && !error && (
                  <Alert severity="info" sx={{ borderRadius: "1rem", mb: 2 }}>
                    เซสชันของคุณหมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่
                  </Alert>
                )}

                {error && (
                  <Alert severity="error" sx={{ borderRadius: "1rem", mb: 2 }}>
                    {error}
                  </Alert>
                )}

                <TextField
                  fullWidth
                  label="ชื่อผู้ใช้"
                  placeholder="ชื่อผู้ใช้"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Person sx={{ color: "#9e9e9e" }} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    mb: 2,
                    "& .MuiOutlinedInput-root": {
                      borderRadius: "1rem",
                    },
                  }}
                />

                <TextField
                  fullWidth
                  label="รหัสผ่าน"
                  placeholder="••••••"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Lock sx={{ color: "#9e9e9e" }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: "1rem",
                    },
                  }}
                />

                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  size="large"
                  disabled={loading}
                  startIcon={!loading && <LoginIcon />}
                  sx={{
                    py: 1.5,
                    fontSize: "1.1rem",
                    borderRadius: "1rem",
                    background:
                      "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                    },
                  }}
                >
                  {loading ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <CircularProgress size={24} color="inherit" />
                      กำลังตรวจสอบ...
                    </Box>
                  ) : (
                    "เข้าสู่ระบบ"
                  )}
                </Button>
              </Box>
            </form>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default Login;
