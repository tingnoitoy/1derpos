import { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Paper,
  Grid,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
} from "@mui/material";
import {
  TrendingUp,
  AttachMoney,
  ShoppingCart,
  People,
  Restaurant,
  LocalDrink,
  Cake,
  QrCodeScanner,
} from "@mui/icons-material";
import { TextField } from "@mui/material";
import { getSalesReports } from "../services/apiService";

const Reports = () => {
  const [period, setPeriod] = useState("today");
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const [salesReports, setSalesReports] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    try {
      setLoading(true);

      let fetchStart = startDate;
      let fetchEnd = endDate;

      if (period !== "custom") {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        fetchEnd = todayStr;

        if (period === "today") {
          fetchStart = todayStr;
        } else if (period === "week") {
          const startOfWeek = new Date(now);
          const day = now.getDay();
          const diff = now.getDate() - day + (day === 0 ? -6 : 1);
          startOfWeek.setDate(diff);
          fetchStart = startOfWeek.toISOString().split('T')[0];
        } else if (period === "month") {
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          fetchStart = startOfMonth.toISOString().split('T')[0];
        }
      }

      const salesRes = await getSalesReports(fetchStart, fetchEnd);

      if (salesRes.success) {
        setSalesReports(salesRes.data);
      }
    } catch (error) {
      console.error("Failed to fetch reports:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [period, startDate, endDate]);

  const salesData = salesReports?.stats || {
    revenue: 0,
    orders: 0,
    customers: 0,
    avgOrder: 0,
    paymentBreakdown: { cash: 0, qr: 0 }
  };

  const currentData = salesData;

  const topProducts = salesReports?.topProducts || [];

  const categoryStats = (salesReports?.categoryStats || []).map((cat: any) => ({
    ...cat,
    icon: cat.category.includes("เครื่องดื่ม") ? (
      <LocalDrink />
    ) : cat.category.includes("ขนม") ? (
      <Cake />
    ) : (
      <Restaurant />
    ),
  }));

  return (
    <Box className="min-h-screen bg-gradient-to-br from-pink-50 via-blue-50 to-purple-50">
      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Header */}
        <Box
          sx={{
            mb: 4,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 700,
                background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                mb: 1,
              }}
            >
              📊 รายงานยอดขาย
            </Typography>
            <Typography variant="body1" sx={{ color: "#636e72" }}>
              สรุปยอดขายและสถิติการขาย
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
            {period === "custom" && (
              <Box sx={{ display: "flex", gap: 2 }}>
                <TextField
                  label="วันที่เริ่ม"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  sx={{ bgcolor: "white", borderRadius: "0.5rem" }}
                />
                <TextField
                  label="วันที่สิ้นสุด"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  sx={{ bgcolor: "white", borderRadius: "0.5rem" }}
                />
              </Box>
            )}
            <FormControl sx={{ minWidth: 200 }}>
              <InputLabel>ช่วงเวลา</InputLabel>
              <Select
                value={period}
                label="ช่วงเวลา"
                onChange={(e) => setPeriod(e.target.value)}
                sx={{
                  borderRadius: "1rem",
                  background: "white",
                }}
              >
                <MenuItem value="today">📅 วันนี้</MenuItem>
                <MenuItem value="week">📆 สัปดาห์นี้</MenuItem>
                <MenuItem value="month">📊 เดือนนี้</MenuItem>
                <MenuItem value="custom">🔍 กำหนดเอง</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Box>



        {/* Main Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #ff6b9d 0%, #ffb5e8 100%)",
                color: "white",
                height: "100%",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <AttachMoney sx={{ fontSize: 48 }} />
                  <Chip
                    label="+12.5%"
                    size="small"
                    icon={<TrendingUp />}
                    sx={{
                      background: "rgba(255, 255, 255, 0.3)",
                      color: "white",
                      fontWeight: 600,
                      "& .MuiChip-icon": {
                        color: "white",
                      },
                    }}
                  />
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                  ฿{currentData.revenue.toLocaleString()}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9 }}>
                  ยอดขายรวม (POS)
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #FF9F43 0%, #FFC371 100%)",
                color: "white",
                height: "100%",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <AttachMoney sx={{ fontSize: 48 }} />
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                  ฿{currentData.paymentBreakdown?.cash?.toLocaleString() || 0}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9 }}>
                  ยอดเงินสด
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #4834d4 0%, #686de0 100%)",
                color: "white",
                height: "100%",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <QrCodeScanner sx={{ fontSize: 48 }} />
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                  ฿{currentData.paymentBreakdown?.qr?.toLocaleString() || 0}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9 }}>
                  ยอดสแกน
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
                color: "white",
                height: "100%",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <ShoppingCart sx={{ fontSize: 48 }} />
                  <Chip
                    label="+8.3%"
                    size="small"
                    icon={<TrendingUp />}
                    sx={{
                      background: "rgba(255, 255, 255, 0.3)",
                      color: "white",
                      fontWeight: 600,
                      "& .MuiChip-icon": {
                        color: "white",
                      },
                    }}
                  />
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                  {currentData.orders}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9 }}>
                  ออเดอร์ทั้งหมด
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #9d84b7 0%, #dda0dd 100%)",
                color: "white",
                height: "100%",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <People sx={{ fontSize: 48 }} />
                  <Chip
                    label="+15.2%"
                    size="small"
                    icon={<TrendingUp />}
                    sx={{
                      background: "rgba(255, 255, 255, 0.3)",
                      color: "white",
                      fontWeight: 600,
                      "& .MuiChip-icon": {
                        color: "white",
                      },
                    }}
                  />
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                  {currentData.customers}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9 }}>
                  ลูกค้าทั้งหมด
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #ffd93d 0%, #fff9c4 100%)",
                color: "#2d3436",
                height: "100%",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <TrendingUp sx={{ fontSize: 48 }} />
                  <Chip
                    label="+5.7%"
                    size="small"
                    icon={<TrendingUp />}
                    sx={{
                      background: "rgba(45, 52, 54, 0.15)",
                      color: "#2d3436",
                      fontWeight: 600,
                      "& .MuiChip-icon": {
                        color: "#2d3436",
                      },
                    }}
                  />
                </Box>
                <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                  ฿{currentData.avgOrder}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.8 }}>
                  ยอดเฉลี่ยต่อออเดอร์
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Category Stats - Full Width */}
        <Paper
          elevation={0}
          sx={{
            p: 4,
            mb: 4,
            borderRadius: "1.5rem",
            background: "white",
            boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          }}
        >
          <Typography
            variant="h5"
            sx={{ fontWeight: 700, mb: 3, color: "#2d3436" }}
          >
            📂 ยอดขายตามหมวดหมู่
          </Typography>
          <Grid container spacing={3}>
            {categoryStats.map((cat: any, index: number) => (
              <Grid size={{ xs: 12, md: 4 }} key={index}>
                <Box
                  sx={{
                    p: 3,
                    borderRadius: "1.5rem",
                    background: `${cat.color}15`,
                    border: `2px solid ${cat.color}30`,
                    textAlign: "center",
                    transition: "all 0.3s ease",
                    "&:hover": {
                      transform: "translateY(-4px)",
                      boxShadow: `0 8px 24px ${cat.color}30`,
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 80,
                      height: 80,
                      borderRadius: "50%",
                      background: `${cat.color}30`,
                      color: cat.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mx: "auto",
                      mb: 2,
                    }}
                  >
                    {cat.icon}
                  </Box>
                  <Typography
                    variant="h5"
                    sx={{ fontWeight: 700, color: "#2d3436", mb: 1 }}
                  >
                    {cat.category}
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{ fontWeight: 700, color: cat.color, mb: 1 }}
                  >
                    ฿{cat.revenue.toLocaleString()}
                  </Typography>
                  <Typography variant="body1" sx={{ color: "#636e72", mb: 1 }}>
                    {cat.sales} รายการ
                  </Typography>
                  <Chip
                    label={`${cat.percentage}% ของยอดรวม`}
                    sx={{
                      background: `${cat.color}30`,
                      color: cat.color,
                      fontWeight: 600,
                    }}
                  />
                </Box>
              </Grid>
            ))}
          </Grid>
        </Paper>

        {/* Top Products */}
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: "1.5rem",
            background: "white",
            boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          }}
        >
          <Typography
            variant="h5"
            sx={{ fontWeight: 700, mb: 3, color: "#2d3436" }}
          >
            🏆 สินค้าขายดี Top 5
          </Typography>
          <Grid container spacing={2}>
            {topProducts.map((product: any, index: number) => (
              <Grid size={{ xs: 12, sm: 6, md: 12 / 5 }} key={index}>
                <Box
                  sx={{
                    p: 3,
                    borderRadius: "1.5rem",
                    background: `${product.color}10`,
                    border: `2px solid ${product.color}30`,
                    textAlign: "center",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    transition: "all 0.3s ease",
                    "&:hover": {
                      transform: "translateY(-8px)",
                      boxShadow: `0 12px 32px ${product.color}40`,
                      background: `${product.color}20`,
                    },
                  }}
                >
                  <Box
                    sx={{
                      fontSize: "3rem",
                      mb: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      height: 80,
                    }}
                  >
                    {product.icon}
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      color: "#2d3436",
                      mb: 1,
                      minHeight: 48,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {product.name}
                  </Typography>
                  <Typography
                    variant="h5"
                    sx={{ fontWeight: 700, color: product.color, mb: 1 }}
                  >
                    ฿{product.revenue.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#636e72" }}>
                    ขาย {product.sales} รายการ
                  </Typography>
                  <Box
                    sx={{
                      mt: 2,
                      pt: 2,
                      borderTop: `1px solid ${product.color}30`,
                    }}
                  >
                    <Chip
                      label={`#${index + 1}`}
                      size="small"
                      sx={{
                        background: product.color,
                        color: "white",
                        fontWeight: 700,
                        fontSize: "0.875rem",
                      }}
                    />
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Paper>
      </Container>
    </Box>
  );
};

export default Reports;
