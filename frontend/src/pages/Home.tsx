import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Grid,
} from "@mui/material";
import {
  Restaurant,
  ChildCare,
  CreditCard,
  TrendingUp,
  Event,
  Inventory,
  SoupKitchen,
  Receipt,
  People,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.jpg";

const Home = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const features = [
    {
      icon: <Restaurant sx={{ fontSize: 48 }} />,
      title: "เมนูอาหาร",
      description: "จัดการเมนูและรายการอาหารง่ายๆ",
      color: "#ff6b9d",
      gradient: "linear-gradient(135deg, #ff6b9d 0%, #ffb5e8 100%)",
      path: "/menu",
      permission: "menu",
    },
    {
      icon: <ChildCare sx={{ fontSize: 48 }} />,
      title: "พื้นที่เล่น",
      description: "ติดตามเด็กในพื้นที่เล่นแบบเรียลไทม์",
      color: "#9d84b7",
      gradient: "linear-gradient(135deg, #9d84b7 0%, #dda0dd 100%)",
      path: "/play-area",
      permission: "play-area",
    },
    {
      icon: <CreditCard sx={{ fontSize: 48 }} />,
      title: "ระบบชำระเงิน",
      description: "รับชำระเงินสดและเครดิต",
      color: "#4ecdc4",
      gradient: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
      path: "/pos",
      permission: "pos",
    },
    {
      icon: <SoupKitchen sx={{ fontSize: 48 }} />,
      title: "จอแสดงผลในครัว",
      description: "ดูรายการออเดอร์ที่ต้องทำแบบเรียลไทม์",
      color: "#ff9f43",
      gradient: "linear-gradient(135deg, #ff9f43 0%, #ffbe76 100%)",
      path: "/kitchen",
      permission: "kitchen",
    },
    {
      icon: <Receipt sx={{ fontSize: 48 }} />,
      title: "รายการออเดอร์",
      description: "ดูรายการออเดอร์และปริ้นใบเสร็จ",
      color: "#a29bfe",
      gradient: "linear-gradient(135deg, #a29bfe 0%, #dfe6e9 100%)",
      path: "/orders",
      permission: "orders",
    },
    {
      icon: <Event sx={{ fontSize: 48 }} />,
      title: "จองโต๊ะ",
      description: "จัดการการจองโต๊ะล่วงหน้า",
      color: "#ffd93d",
      gradient: "linear-gradient(135deg, #ffd93d 0%, #fff9c4 100%)",
      path: "/bookings",
      permission: "bookings",
    },
    {
      icon: <Inventory sx={{ fontSize: 48 }} />,
      title: "คลังสินค้า",
      description: "บริหารจัดการสต็อกสินค้า",
      color: "#74b9ff",
      gradient: "linear-gradient(135deg, #74b9ff 0%, #b4e7ff 100%)",
      path: "/inventory",
      permission: "inventory",
    },
    {
      icon: <People sx={{ fontSize: 48 }} />,
      title: "สมาชิก",
      description: "จัดการข้อมูลสมาชิกและลูกค้า",
      color: "#6c5ce7",
      gradient: "linear-gradient(135deg, #6c5ce7 0%, #a29bfe 100%)",
      path: "/members",
      permission: "members",
    },
    {
      icon: <TrendingUp sx={{ fontSize: 48 }} />,
      title: "รายงาน",
      description: "ดูรายงานยอดขายและสถิติ",
      color: "#ff6b6b",
      gradient: "linear-gradient(135deg, #ff6b6b 0%, #ffa8a8 100%)",
      path: "/reports",
      permission: "reports",
    },
  ];

  return (
    <Box className="min-h-screen">
      {/* Hero Section */}
      <Box
        className="relative overflow-hidden"
        sx={{
          background:
            "linear-gradient(135deg, #ffb5e8 0%, #b4e7ff 50%, #b5ead7 100%)",
          py: { xs: 8, md: 12 },
          position: "relative",
        }}
      >
        {/* Decorative circles */}
        <Box
          sx={{
            position: "absolute",
            top: -50,
            right: -50,
            width: 300,
            height: 300,
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.3)",
            filter: "blur(40px)",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            bottom: -100,
            left: -100,
            width: 400,
            height: 400,
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.2)",
            filter: "blur(60px)",
          }}
        />

        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
          <Box className="text-center animate-fadeIn">
            <Box
              component="img"
              src={logo}
              alt="1derland Cafe Logo"
              sx={{
                width: { xs: 100, md: 150 },
                height: { xs: 100, md: 150 },
                borderRadius: "50%",
                objectFit: "cover",
                mb: 3,
                mx: "auto",
                display: "block",
                boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
                border: "5px solid white",
              }}
            />
            <Typography
              variant="h1"
              className="text-gradient"
              sx={{
                fontSize: { xs: "2.5rem", md: "4rem" },
                mb: 2,
                fontWeight: 700,
              }}
            >
              🎈 1derland Cafe 🎈
            </Typography>
            <Typography
              variant="h5"
              sx={{
                color: "#2d3436",
                mb: 4,
                fontSize: { xs: "1.2rem", md: "1.5rem" },
                fontWeight: 400,
              }}
            >
              ระบบจัดการคาเฟ่สำหรับเด็กที่น่ารักและใช้งานง่าย
            </Typography>
            <Box
              sx={{
                display: "flex",
                gap: 2,
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              {hasPermission("pos") && (
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => navigate("/pos")}
                  sx={{
                    background:
                      "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                    color: "white",
                    px: 4,
                    py: 1.5,
                    fontSize: "1.1rem",
                    "&:hover": {
                      background:
                        "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                    },
                  }}
                >
                  เริ่มขายสินค้า 🛍️
                </Button>
              )}
              {hasPermission("play-area") && (
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => navigate("/play-area")}
                  sx={{
                    borderColor: "#ff6b9d",
                    color: "#ff6b9d",
                    px: 4,
                    py: 1.5,
                    fontSize: "1.1rem",
                    borderWidth: 2,
                    background: "rgba(255, 255, 255, 0.8)",
                    backdropFilter: "blur(10px)",
                    "&:hover": {
                      borderWidth: 2,
                      borderColor: "#ff5a8d",
                      background: "rgba(255, 255, 255, 0.95)",
                    },
                  }}
                >
                  พื้นที่เล่น 🎪
                </Button>
              )}
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography
          variant="h3"
          align="center"
          sx={{
            mb: 6,
            fontWeight: 600,
            background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          ✨ ฟีเจอร์หลัก ✨
        </Typography>

        <Grid container spacing={4}>
          {features
            .filter((feature) => hasPermission(feature.permission))
            .map((feature, index) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                <Card
                  className="card-kiddo animate-scaleIn"
                  sx={{
                    height: "100%",
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    "&:hover": {
                      transform: "translateY(-8px) scale(1.02)",
                      boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
                    },
                    animation: `scaleIn 0.5s ease-out ${index * 0.1}s both`,
                  }}
                  onClick={() => navigate(feature.path)}
                >
                  <CardContent sx={{ textAlign: "center", p: 4 }}>
                    <Box
                      sx={{
                        width: 80,
                        height: 80,
                        borderRadius: "50%",
                        background: feature.gradient,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto 1.5rem",
                        color: "white",
                        boxShadow: `0 8px 20px ${feature.color}40`,
                      }}
                    >
                      {feature.icon}
                    </Box>
                    <Typography
                      variant="h5"
                      sx={{
                        mb: 1.5,
                        fontWeight: 600,
                        color: feature.color,
                      }}
                    >
                      {feature.title}
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        color: "#636e72",
                        lineHeight: 1.6,
                      }}
                    >
                      {feature.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
        </Grid>
      </Container>

      {/* Stats Section */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #f5f7fa 0%, #e4e9f2 100%)",
          py: { xs: 6, md: 8 },
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4}>
            {[
              { number: "1000+", label: "ลูกค้าที่ใช้บริการ", icon: "👨‍👩‍👧‍👦" },
              { number: "5000+", label: "ออเดอร์ที่จัดการ", icon: "🍕" },
              { number: "99.9%", label: "ความพึงพอใจ", icon: "⭐" },
              { number: "24/7", label: "พร้อมให้บริการ", icon: "🎉" },
            ].map((stat, index) => (
              <Grid size={{ xs: 6, md: 3 }} key={index}>
                <Box
                  className="glass-effect"
                  sx={{
                    textAlign: "center",
                    p: 4,
                    borderRadius: "1.5rem",
                    transition: "all 0.3s ease",
                    "&:hover": {
                      transform: "scale(1.05)",
                      boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
                    },
                  }}
                >
                  <Typography variant="h2" sx={{ fontSize: "2.5rem", mb: 1 }}>
                    {stat.icon}
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 700,
                      mb: 1,
                      background:
                        "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      backgroundClip: "text",
                    }}
                  >
                    {stat.number}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "#636e72",
                      fontWeight: 500,
                    }}
                  >
                    {stat.label}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>
    </Box>
  );
};

export default Home;
