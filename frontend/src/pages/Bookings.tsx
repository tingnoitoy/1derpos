import { useState } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Paper,
  Grid,
  Divider,
  Avatar,
  IconButton,
} from "@mui/material";
import {
  Add,
  Event,
  Person,
  Phone,
  People,
  AccessTime,
  Edit,
  Delete,
  CheckCircle,
  RestaurantMenu,
} from "@mui/icons-material";

interface Booking {
  id: string;
  customerName: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  tableNumber: string;
  status: "confirmed" | "pending" | "cancelled" | "completed";
  notes: string;
  color: string;
}

const Bookings = () => {
  const [bookings, setBookings] = useState<Booking[]>([
    {
      id: "1",
      customerName: "คุณสมชาย ใจดี",
      phone: "089-123-4567",
      date: "2024-02-15",
      time: "10:00",
      guests: 4,
      tableNumber: "T01",
      status: "confirmed",
      notes: "มีเค้กวันเกิด",
      color: "#4ecdc4",
    },
    {
      id: "2",
      customerName: "คุณสมหญิง รักดี",
      phone: "089-234-5678",
      date: "2024-02-15",
      time: "14:00",
      guests: 6,
      tableNumber: "T03",
      status: "pending",
      notes: "",
      color: "#ff6b9d",
    },
    {
      id: "3",
      customerName: "คุณวิไล สวยงาม",
      phone: "089-345-6789",
      date: "2024-02-16",
      time: "11:00",
      guests: 3,
      tableNumber: "T02",
      status: "confirmed",
      notes: "งานวันเกิดเด็ก",
      color: "#9d84b7",
    },
  ]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentBooking, setCurrentBooking] = useState<Booking | null>(null);
  const [formData, setFormData] = useState({
    customerName: "",
    phone: "",
    date: "",
    time: "",
    guests: "",
    tableNumber: "",
    notes: "",
  });

  const bookingColors = [
    "#ff6b9d",
    "#4ecdc4",
    "#9d84b7",
    "#ffd93d",
    "#74b9ff",
    "#ff6b6b",
  ];

  const getRandomColor = () => {
    return bookingColors[Math.floor(Math.random() * bookingColors.length)];
  };

  const handleOpenDialog = (booking?: Booking) => {
    if (booking) {
      setEditMode(true);
      setCurrentBooking(booking);
      setFormData({
        customerName: booking.customerName,
        phone: booking.phone,
        date: booking.date,
        time: booking.time,
        guests: booking.guests.toString(),
        tableNumber: booking.tableNumber,
        notes: booking.notes,
      });
    } else {
      setEditMode(false);
      setCurrentBooking(null);
      setFormData({
        customerName: "",
        phone: "",
        date: "",
        time: "",
        guests: "",
        tableNumber: "",
        notes: "",
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setCurrentBooking(null);
    setFormData({
      customerName: "",
      phone: "",
      date: "",
      time: "",
      guests: "",
      tableNumber: "",
      notes: "",
    });
  };

  const handleSave = () => {
    if (editMode && currentBooking) {
      setBookings(
        bookings.map((booking) =>
          booking.id === currentBooking.id
            ? {
                ...booking,
                customerName: formData.customerName,
                phone: formData.phone,
                date: formData.date,
                time: formData.time,
                guests: parseInt(formData.guests),
                tableNumber: formData.tableNumber,
                notes: formData.notes,
              }
            : booking,
        ),
      );
    } else {
      const newBooking: Booking = {
        id: Date.now().toString(),
        customerName: formData.customerName,
        phone: formData.phone,
        date: formData.date,
        time: formData.time,
        guests: parseInt(formData.guests),
        tableNumber: formData.tableNumber,
        status: "pending",
        notes: formData.notes,
        color: getRandomColor(),
      };
      setBookings([...bookings, newBooking]);
    }
    handleCloseDialog();
  };

  const handleDelete = (id: string) => {
    if (window.confirm("คุณต้องการลบการจองนี้ใช่หรือไม่?")) {
      setBookings(bookings.filter((booking) => booking.id !== id));
    }
  };

  const handleStatusChange = (id: string, status: Booking["status"]) => {
    setBookings(
      bookings.map((booking) =>
        booking.id === id ? { ...booking, status } : booking,
      ),
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "#4ecdc4";
      case "pending":
        return "#ffd93d";
      case "cancelled":
        return "#ff6b6b";
      case "completed":
        return "#9d84b7";
      default:
        return "#636e72";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "confirmed":
        return "ยืนยันแล้ว";
      case "pending":
        return "รอยืนยัน";
      case "cancelled":
        return "ยกเลิก";
      case "completed":
        return "เสร็จสิ้น";
      default:
        return status;
    }
  };

  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
  const pendingBookings = bookings.filter((b) => b.status === "pending");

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
              📅 จองโต๊ะ
            </Typography>
            <Typography variant="body1" sx={{ color: "#636e72" }}>
              จัดการการจองโต๊ะและอีเวนท์
            </Typography>
          </Box>
          <Button
            variant="contained"
            size="large"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              px: 4,
              py: 1.5,
              fontSize: "1.1rem",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            จองโต๊ะใหม่
          </Button>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: "1.5rem",
                background: "linear-gradient(135deg, #ff6b9d 0%, #ffb5e8 100%)",
                color: "white",
                textAlign: "center",
              }}
            >
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                {bookings.length}
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                📅 การจองทั้งหมด
              </Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: "1.5rem",
                background: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
                color: "white",
                textAlign: "center",
              }}
            >
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                {confirmedBookings.length}
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                ✅ ยืนยันแล้ว
              </Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: "1.5rem",
                background: "linear-gradient(135deg, #ffd93d 0%, #fff9c4 100%)",
                color: "white",
                textAlign: "center",
              }}
            >
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                {pendingBookings.length}
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                ⏳ รอยืนยัน
              </Typography>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: "1.5rem",
                background: "linear-gradient(135deg, #74b9ff 0%, #b4e7ff 100%)",
                color: "white",
                textAlign: "center",
              }}
            >
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                12
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                🪑 โต๊ะว่าง
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        {/* Bookings List */}
        <Grid container spacing={3}>
          {bookings.map((booking, index) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={booking.id}>
              <Card
                className="card-kiddo"
                sx={{
                  height: "100%",
                  borderLeft: `6px solid ${booking.color}`,
                  animation: `scaleIn 0.3s ease-out ${index * 0.05}s both`,
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      mb: 2,
                    }}
                  >
                    <Chip
                      label={getStatusText(booking.status)}
                      size="small"
                      sx={{
                        background: getStatusColor(booking.status),
                        color: "white",
                        fontWeight: 600,
                      }}
                    />
                    <Avatar
                      sx={{
                        width: 50,
                        height: 50,
                        background: `${booking.color}20`,
                        color: booking.color,
                        fontSize: "1.5rem",
                      }}
                    >
                      📅
                    </Avatar>
                  </Box>

                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 600, mb: 1, color: "#2d3436" }}
                  >
                    {booking.customerName}
                  </Typography>

                  <Box sx={{ mb: 2 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        mb: 0.5,
                      }}
                    >
                      <Phone sx={{ fontSize: 16, color: "#636e72" }} />
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        {booking.phone}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        mb: 0.5,
                      }}
                    >
                      <Event sx={{ fontSize: 16, color: "#636e72" }} />
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        {new Date(booking.date).toLocaleDateString("th-TH", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        mb: 0.5,
                      }}
                    >
                      <AccessTime sx={{ fontSize: 16, color: "#636e72" }} />
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        {booking.time} น.
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                      }}
                    >
                      <People sx={{ fontSize: 16, color: "#636e72" }} />
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        {booking.guests} ท่าน • โต๊ะ {booking.tableNumber}
                      </Typography>
                    </Box>
                  </Box>

                  {booking.notes && (
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: "0.75rem",
                        background: `${booking.color}15`,
                        mb: 2,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{ color: "#636e72", fontStyle: "italic" }}
                      >
                        📝 {booking.notes}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
                    {booking.status === "pending" && (
                      <Button
                        fullWidth
                        variant="contained"
                        size="small"
                        startIcon={<CheckCircle />}
                        onClick={() =>
                          handleStatusChange(booking.id, "confirmed")
                        }
                        sx={{
                          background: "#4ecdc4",
                          "&:hover": {
                            background: "#3eb8af",
                          },
                        }}
                      >
                        ยืนยัน
                      </Button>
                    )}
                    {booking.status === "confirmed" && (
                      <Button
                        fullWidth
                        variant="contained"
                        size="small"
                        startIcon={<RestaurantMenu />}
                        onClick={() =>
                          handleStatusChange(booking.id, "completed")
                        }
                        sx={{
                          background: "#9d84b7",
                          "&:hover": {
                            background: "#8d74a7",
                          },
                        }}
                      >
                        เสร็จสิ้น
                      </Button>
                    )}
                  </Box>

                  <Box sx={{ display: "flex", gap: 1 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      size="small"
                      startIcon={<Edit />}
                      onClick={() => handleOpenDialog(booking)}
                      sx={{
                        borderColor: booking.color,
                        color: booking.color,
                        "&:hover": {
                          borderColor: booking.color,
                          background: `${booking.color}10`,
                        },
                      }}
                    >
                      แก้ไข
                    </Button>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(booking.id)}
                      sx={{
                        color: "#ff6b6b",
                        "&:hover": {
                          background: "rgba(255, 107, 107, 0.1)",
                        },
                      }}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {bookings.length === 0 && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography variant="h4" sx={{ mb: 2, opacity: 0.5 }}>
              📅
            </Typography>
            <Typography variant="h6" sx={{ color: "#636e72" }}>
              ยังไม่มีการจอง
            </Typography>
          </Box>
        )}
      </Container>

      {/* Add/Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "1.5rem",
          },
        }}
      >
        <DialogTitle
          sx={{
            background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
            color: "white",
            textAlign: "center",
            py: 3,
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            {editMode ? "✏️ แก้ไขการจอง" : "➕ จองโต๊ะใหม่"}
          </Typography>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 4, px: 4, pb: 2 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3, mt: 1 }}>
            <TextField
              fullWidth
              label="ชื่อลูกค้า"
              placeholder="คุณสมชาย ใจดี"
              value={formData.customerName}
              onChange={(e) =>
                setFormData({ ...formData, customerName: e.target.value })
              }
              required
              InputProps={{
                startAdornment: <Person sx={{ mr: 1, color: "#9e9e9e" }} />,
              }}
            />

            <TextField
              fullWidth
              label="เบอร์โทรศัพท์"
              placeholder="089-123-4567"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              required
              InputProps={{
                startAdornment: <Phone sx={{ mr: 1, color: "#9e9e9e" }} />,
              }}
            />

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="วันที่"
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  required
                  InputLabelProps={{
                    shrink: true,
                  }}
                  InputProps={{
                    startAdornment: <Event sx={{ mr: 1, color: "#9e9e9e" }} />,
                  }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="เวลา"
                  type="time"
                  value={formData.time}
                  onChange={(e) =>
                    setFormData({ ...formData, time: e.target.value })
                  }
                  required
                  InputLabelProps={{
                    shrink: true,
                  }}
                  InputProps={{
                    startAdornment: (
                      <AccessTime sx={{ mr: 1, color: "#9e9e9e" }} />
                    ),
                  }}
                />
              </Grid>
            </Grid>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="จำนวนคน"
                  type="number"
                  placeholder="4"
                  value={formData.guests}
                  onChange={(e) =>
                    setFormData({ ...formData, guests: e.target.value })
                  }
                  required
                  InputProps={{
                    startAdornment: <People sx={{ mr: 1, color: "#9e9e9e" }} />,
                  }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="หมายเลขโต๊ะ"
                  placeholder="T01"
                  value={formData.tableNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, tableNumber: e.target.value })
                  }
                  required
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              label="หมายเหตุ"
              placeholder="งานวันเกิด, เค้ก, อื่นๆ"
              multiline
              rows={3}
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={handleCloseDialog}
            sx={{
              borderColor: "#ff6b9d",
              color: "#ff6b9d",
              "&:hover": {
                borderColor: "#ff5a8d",
                background: "rgba(255, 107, 157, 0.05)",
              },
            }}
          >
            ยกเลิก
          </Button>
          <Button
            fullWidth
            variant="contained"
            onClick={handleSave}
            disabled={
              !formData.customerName ||
              !formData.phone ||
              !formData.date ||
              !formData.time ||
              !formData.guests ||
              !formData.tableNumber
            }
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            {editMode ? "บันทึก" : "จองโต๊ะ"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Bookings;
