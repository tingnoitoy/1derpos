import { useState, useEffect } from "react";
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
  IconButton,
  Avatar,
  Divider,
  InputAdornment,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
} from "@mui/material";
import {
  Add,
  Search,
  Edit,
  Person,
  Phone,
  Email,
  Home,
  CreditCard,
  ChildCare,
  History,
  Close,
  Cake,
  Warning,
  CheckCircle,
  Delete,
} from "@mui/icons-material";
import {
  getAllCustomers,
  searchCustomers,
  getCustomerById,
  createOrFindCustomer,
  updateCustomer,
  addKidToCustomer,
  getCustomerPlayHistory,
  addCreditToCustomer,
  deleteCredit,
  type Customer,
  type Kid,
  type PlaySession,
} from "../services/apiService";

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const Members = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );
  const [playHistory, setPlayHistory] = useState<PlaySession[]>([]);
  const [tabValue, setTabValue] = useState(0);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    notes: "",
  });

  // Kid form state
  const [kidDialogOpen, setKidDialogOpen] = useState(false);
  const [kidFormData, setKidFormData] = useState({
    name: "",
    birthdate: "",
    allergies: "",
  });

  // Credit form state
  const [creditDialogOpen, setCreditDialogOpen] = useState(false);
  const [creditFormData, setCreditFormData] = useState({
    amount: "",
    expires_hours: "24",
    notes: "",
  });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAllCustomers();
      setCustomers(data);
    } catch (err) {
      setError("ไม่สามารถโหลดข้อมูลสมาชิกได้");
      console.error("Failed to load customers:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (value: string) => {
    setSearchTerm(value);
    if (!value.trim()) {
      fetchCustomers();
      return;
    }

    try {
      const results = await searchCustomers(value);
      setCustomers(results);
    } catch (err) {
      console.error("Search failed:", err);
    }
  };

  const handleOpenDialog = (customer?: Customer) => {
    if (customer) {
      setEditMode(true);
      setFormData({
        name: customer.name,
        phone: customer.phone,
        email: customer.email || "",
        address: customer.address || "",
        notes: customer.notes || "",
      });
      setSelectedCustomer(customer);
    } else {
      setEditMode(false);
      setFormData({
        name: "",
        phone: "",
        email: "",
        address: "",
        notes: "",
      });
      setSelectedCustomer(null);
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditMode(false);
    setSelectedCustomer(null);
  };

  const handleSubmit = async () => {
    try {
      if (editMode && selectedCustomer) {
        await updateCustomer(selectedCustomer.id, formData);
      } else {
        await createOrFindCustomer(formData.phone, formData.name);
      }
      await fetchCustomers();
      handleCloseDialog();
    } catch (err) {
      console.error("Failed to save customer:", err);
      setError("ไม่สามารถบันทึกข้อมูลได้");
    }
  };

  const handleViewDetails = async (customer: Customer) => {
    try {
      const fullCustomer = await getCustomerById(customer.id);
      const history = await getCustomerPlayHistory(customer.id);
      setSelectedCustomer(fullCustomer);
      setPlayHistory(history);
      setTabValue(0);
      setDetailDialogOpen(true);
    } catch (err) {
      console.error("Failed to load customer details:", err);
      setError("ไม่สามารถโหลดข้อมูลได้");
    }
  };

  const handleAddKid = async () => {
    if (!selectedCustomer) return;

    try {
      const allergiesArray = kidFormData.allergies
        ? kidFormData.allergies.split(",").map((a) => a.trim())
        : [];

      await addKidToCustomer(selectedCustomer.id, {
        name: kidFormData.name,
        birthdate: kidFormData.birthdate,
        allergies: allergiesArray,
      });

      // Refresh customer data
      const updatedCustomer = await getCustomerById(selectedCustomer.id);
      setSelectedCustomer(updatedCustomer);

      setKidDialogOpen(false);
      setKidFormData({ name: "", birthdate: "", allergies: "" });
    } catch (err) {
      console.error("Failed to add kid:", err);
      setError("ไม่สามารถเพิ่มข้อมูลเด็กได้");
    }
  };

  const getTotalCredits = (customer: Customer) => {
    if (!customer.credits) return 0;
    return customer.credits.reduce((sum, credit) => {
      const isExpired = new Date(credit.expires_at) < new Date();
      const isUsed = credit.is_used || false;
      if (isExpired || isUsed) return sum;
      return sum + (credit.remaining_amount || credit.amount || 0);
    }, 0);
  };

  const handleAddCredit = async () => {
    if (!selectedCustomer) return;

    try {
      await addCreditToCustomer(
        selectedCustomer.id,
        parseFloat(creditFormData.amount),
        parseInt(creditFormData.expires_hours),
        "manual",
        creditFormData.notes,
      );

      // Refresh customer data
      const updatedCustomer = await getCustomerById(selectedCustomer.id);
      setSelectedCustomer(updatedCustomer);

      setCreditDialogOpen(false);
      setCreditFormData({ amount: "", expires_hours: "24", notes: "" });
    } catch (err) {
      console.error("Failed to add credit:", err);
      setError("ไม่สามารถเติมเครดิตได้");
    }
  };

  const handleDeleteCredit = async (creditId: string) => {
    if (!selectedCustomer) return;
    if (!window.confirm("คุณแน่ใจหรือไม่ที่จะลบเครดิตนี้?")) return;

    try {
      await deleteCredit(selectedCustomer.id, creditId);

      // Refresh customer data
      const updatedCustomer = await getCustomerById(selectedCustomer.id);
      setSelectedCustomer(updatedCustomer);
    } catch (err) {
      console.error("Failed to delete credit:", err);
      setError("ไม่สามารถลบเครดิตได้");
    }
  };

  const filteredCustomers = customers;

  return (
    <Box className="min-h-screen bg-gradient-to-br from-pink-50 via-blue-50 to-purple-50">
      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Header */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 4,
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
              👥 สมาชิก
            </Typography>
            <Typography variant="body1" sx={{ color: "#636e72" }}>
              จัดการข้อมูลสมาชิกและลูกค้า
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              color: "white",
              px: 4,
              py: 1.5,
              fontSize: "1rem",
              fontWeight: 600,
              borderRadius: "1rem",
              textTransform: "none",
              boxShadow: "0 4px 15px rgba(255, 107, 157, 0.3)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                transform: "translateY(-2px)",
                boxShadow: "0 6px 20px rgba(255, 107, 157, 0.4)",
              },
            }}
          >
            เพิ่มสมาชิกใหม่
          </Button>
        </Box>

        {/* Error Alert */}
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 4, borderRadius: "1rem" }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {/* Search */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 4,
            borderRadius: "1.5rem",
            background: "white",
            boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          }}
        >
          <TextField
            fullWidth
            placeholder="ค้นหาด้วยชื่อหรือเบอร์โทรศัพท์..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "1rem",
              },
            }}
          />
        </Paper>

        {/* Loading State */}
        {loading && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <CircularProgress size={60} />
            <Typography
              variant="h6"
              sx={{ color: "#636e72", mt: 2, fontWeight: 600 }}
            >
              กำลังโหลดข้อมูล...
            </Typography>
          </Box>
        )}

        {/* Members Grid */}
        {!loading && (
          <Grid container spacing={3}>
            {filteredCustomers.map((customer) => (
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={customer.id}>
                <Card
                  className="card-kiddo"
                  sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    transition: "all 0.3s ease",
                    cursor: "pointer",
                    "&:hover": {
                      transform: "translateY(-8px)",
                      boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
                    },
                  }}
                  onClick={() => handleViewDetails(customer)}
                >
                  <CardContent sx={{ flexGrow: 1, p: 3 }}>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                      <Avatar
                        sx={{
                          width: 60,
                          height: 60,
                          background:
                            "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                          fontSize: "1.5rem",
                          fontWeight: 700,
                        }}
                      >
                        {customer.name.charAt(0)}
                      </Avatar>
                      <Box sx={{ ml: 2, flexGrow: 1 }}>
                        <Typography
                          variant="h6"
                          sx={{ fontWeight: 600, color: "#2d3436" }}
                        >
                          {customer.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{
                            color: "#636e72",
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                          }}
                        >
                          <Phone sx={{ fontSize: 16 }} />
                          {customer.phone}
                        </Typography>
                      </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Credits */}
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: "1rem",
                        background:
                          "linear-gradient(135deg, #ffd93d15 0%, #ffd93d25 100%)",
                        mb: 2,
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          <CreditCard sx={{ color: "#ffd93d" }} />
                          <Typography variant="body2" sx={{ color: "#636e72" }}>
                            เครดิตคงเหลือ
                          </Typography>
                        </Box>
                        <Typography
                          variant="h6"
                          sx={{ fontWeight: 700, color: "#ffd93d" }}
                        >
                          ฿{getTotalCredits(customer).toFixed(2)}
                        </Typography>
                      </Box>
                    </Box>

                    {/* Kids Count */}
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        p: 1.5,
                        borderRadius: "1rem",
                        background: "#f8f9fa",
                      }}
                    >
                      <ChildCare sx={{ color: "#ff6b9d" }} />
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        ลูกน้อย: {customer.kids?.length || 0} คน
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Empty State */}
        {!loading && filteredCustomers.length === 0 && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography variant="h4" sx={{ mb: 2, opacity: 0.5 }}>
              😢
            </Typography>
            <Typography variant="h6" sx={{ color: "#636e72" }}>
              ไม่พบข้อมูลสมาชิก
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
            fontWeight: 700,
            fontSize: "1.3rem",
          }}
        >
          {editMode ? "✏️ แก้ไขข้อมูลสมาชิก" : "➕ เพิ่มสมาชิกใหม่"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              fullWidth
              label="ชื่อ-นามสกุล"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Person />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="เบอร์โทรศัพท์"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              disabled={editMode}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Phone />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="อีเมล (ถ้ามี)"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="ที่อยู่ (ถ้ามี)"
              multiline
              rows={2}
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Home />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="หมายเหตุ (ถ้ามี)"
              multiline
              rows={2}
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleCloseDialog} sx={{ color: "#636e72" }}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={!formData.name || !formData.phone}
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            {editMode ? "บันทึก" : "เพิ่มสมาชิก"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "1.5rem",
            maxHeight: "90vh",
          },
        }}
      >
        {selectedCustomer && (
          <>
            <DialogTitle
              sx={{
                background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                color: "white",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Avatar
                  sx={{
                    width: 50,
                    height: 50,
                    background: "rgba(255,255,255,0.3)",
                    fontSize: "1.5rem",
                  }}
                >
                  {selectedCustomer.name.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {selectedCustomer.name}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    {selectedCustomer.phone}
                  </Typography>
                </Box>
              </Box>
              <IconButton
                onClick={() => setDetailDialogOpen(false)}
                sx={{ color: "white" }}
              >
                <Close />
              </IconButton>
            </DialogTitle>
            <DialogContent sx={{ p: 0 }}>
              <Tabs
                value={tabValue}
                onChange={(_, newValue) => setTabValue(newValue)}
                sx={{
                  borderBottom: 1,
                  borderColor: "divider",
                  px: 3,
                }}
              >
                <Tab label="ข้อมูลทั่วไป" />
                <Tab
                  label={`ลูกน้อย (${selectedCustomer.kids?.length || 0})`}
                />
                <Tab label="เครดิต" />
                <Tab label="ประวัติการใช้บริการ" />
              </Tabs>

              {/* General Info Tab */}
              <TabPanel value={tabValue} index={0}>
                <Box sx={{ px: 3 }}>
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      variant="subtitle2"
                      sx={{ color: "#636e72", mb: 1 }}
                    >
                      เบอร์โทรศัพท์
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {selectedCustomer.phone}
                    </Typography>
                  </Box>
                  {selectedCustomer.email && (
                    <Box sx={{ mb: 3 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{ color: "#636e72", mb: 1 }}
                      >
                        อีเมล
                      </Typography>
                      <Typography variant="body1">
                        {selectedCustomer.email}
                      </Typography>
                    </Box>
                  )}
                  {selectedCustomer.address && (
                    <Box sx={{ mb: 3 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{ color: "#636e72", mb: 1 }}
                      >
                        ที่อยู่
                      </Typography>
                      <Typography variant="body1">
                        {selectedCustomer.address}
                      </Typography>
                    </Box>
                  )}
                  {selectedCustomer.notes && (
                    <Box sx={{ mb: 3 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{ color: "#636e72", mb: 1 }}
                      >
                        หมายเหตุ
                      </Typography>
                      <Typography variant="body1">
                        {selectedCustomer.notes}
                      </Typography>
                    </Box>
                  )}
                  <Button
                    startIcon={<Edit />}
                    variant="outlined"
                    onClick={() => {
                      setDetailDialogOpen(false);
                      handleOpenDialog(selectedCustomer);
                    }}
                    sx={{
                      borderColor: "#ff6b9d",
                      color: "#ff6b9d",
                      "&:hover": {
                        borderColor: "#ff5a8d",
                        background: "rgba(255, 107, 157, 0.05)",
                      },
                    }}
                  >
                    แก้ไขข้อมูล
                  </Button>
                </Box>
              </TabPanel>

              {/* Kids Tab */}
              <TabPanel value={tabValue} index={1}>
                <Box sx={{ px: 3 }}>
                  <Button
                    startIcon={<Add />}
                    variant="contained"
                    onClick={() => setKidDialogOpen(true)}
                    sx={{
                      mb: 3,
                      background:
                        "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                      },
                    }}
                  >
                    เพิ่มลูกน้อย
                  </Button>
                  {selectedCustomer.kids && selectedCustomer.kids.length > 0 ? (
                    <Grid container spacing={2}>
                      {selectedCustomer.kids.map((kid: Kid) => (
                        <Grid size={{ xs: 12, sm: 6 }} key={kid.id}>
                          <Paper
                            elevation={0}
                            sx={{
                              p: 2,
                              borderRadius: "1rem",
                              background: "#f8f9fa",
                            }}
                          >
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 1,
                                mb: 1,
                              }}
                            >
                              <ChildCare sx={{ color: "#ff6b9d" }} />
                              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {kid.name}
                              </Typography>
                            </Box>
                            <Typography
                              variant="body2"
                              sx={{ color: "#636e72", mb: 1 }}
                            >
                              <Cake sx={{ fontSize: 16, mr: 0.5 }} />
                              วันเกิด:{" "}
                              {new Date(kid.birthdate).toLocaleDateString(
                                "th-TH",
                              )}
                            </Typography>
                            {kid.allergies && kid.allergies.length > 0 && (
                              <Box sx={{ mt: 1 }}>
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: "#e74c3c",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 0.5,
                                  }}
                                >
                                  <Warning sx={{ fontSize: 16 }} />
                                  แพ้: {kid.allergies.join(", ")}
                                </Typography>
                              </Box>
                            )}
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  ) : (
                    <Typography
                      variant="body1"
                      sx={{ color: "#636e72", textAlign: "center", py: 4 }}
                    >
                      ยังไม่มีข้อมูลลูกน้อย
                    </Typography>
                  )}
                </Box>
              </TabPanel>

              {/* Credits Tab */}
              <TabPanel value={tabValue} index={2}>
                <Box sx={{ px: 3 }}>
                  <Button
                    startIcon={<Add />}
                    variant="contained"
                    onClick={() => setCreditDialogOpen(true)}
                    sx={{
                      mb: 3,
                      background:
                        "linear-gradient(135deg, #ffd93d 0%, #ffbe76 100%)",
                      color: "#2d3436",
                      fontWeight: 600,
                      "&:hover": {
                        background:
                          "linear-gradient(135deg, #ffc048 0%, #ffa94d 100%)",
                      },
                    }}
                  >
                    เติมเครดิต
                  </Button>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 3,
                      borderRadius: "1.5rem",
                      background:
                        "linear-gradient(135deg, #ffd93d15 0%, #ffd93d25 100%)",
                      mb: 3,
                    }}
                  >
                    <Typography
                      variant="h4"
                      sx={{ fontWeight: 700, color: "#ffd93d", mb: 1 }}
                    >
                      ฿{getTotalCredits(selectedCustomer).toFixed(2)}
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#636e72" }}>
                      เครดิตคงเหลือทั้งหมด
                    </Typography>
                  </Paper>

                  {selectedCustomer.credits &&
                    selectedCustomer.credits.length > 0 ? (
                    <List>
                      {selectedCustomer.credits.map((credit) => {
                        const isExpired =
                          new Date(credit.expires_at) < new Date();
                        return (
                          <ListItem
                            key={credit.id}
                            sx={{
                              borderRadius: "1rem",
                              mb: 1,
                              background: isExpired ? "#f8f9fa" : "#fff",
                              border: isExpired
                                ? "1px solid #e0e0e0"
                                : "1px solid #ffd93d",
                            }}
                          >
                            <ListItemAvatar>
                              <Avatar
                                sx={{
                                  background: isExpired ? "#9e9e9e" : "#ffd93d",
                                }}
                              >
                                <CreditCard />
                              </Avatar>
                            </ListItemAvatar>
                            <ListItemText
                              primary={
                                <Box>
                                  <Typography
                                    sx={{
                                      fontWeight: 600,
                                      color: isExpired ? "#9e9e9e" : "#2d3436",
                                    }}
                                  >
                                    ฿
                                    {(
                                      credit.initial_amount || credit.amount
                                    ).toFixed(2)}
                                  </Typography>
                                  {credit.remaining_amount !== undefined &&
                                    credit.remaining_amount !==
                                    credit.initial_amount && (
                                      <Typography
                                        variant="caption"
                                        sx={{
                                          color: "#4caf50",
                                          fontWeight: 600,
                                        }}
                                      >
                                        คงเหลือ: ฿
                                        {credit.remaining_amount.toFixed(2)}
                                      </Typography>
                                    )}
                                </Box>
                              }
                              secondary={
                                <Typography
                                  variant="caption"
                                  sx={{ color: "#636e72" }}
                                >
                                  หมดอายุ:{" "}
                                  {new Date(
                                    credit.expires_at,
                                  ).toLocaleDateString("th-TH")}
                                  {isExpired && " (หมดอายุแล้ว)"}
                                </Typography>
                              }
                            />
                            {!isExpired && (
                              <CheckCircle sx={{ color: "#4caf50" }} />
                            )}
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteCredit(credit.id)}
                              sx={{
                                ml: 1,
                                color: "#ff6b6b",
                                "&:hover": {
                                  background: "rgba(255, 107, 107, 0.1)",
                                },
                              }}
                            >
                              <Delete />
                            </IconButton>
                          </ListItem>
                        );
                      })}
                    </List>
                  ) : (
                    <Typography
                      variant="body1"
                      sx={{ color: "#636e72", textAlign: "center", py: 4 }}
                    >
                      ไม่มีเครดิตคงเหลือ
                    </Typography>
                  )}
                </Box>
              </TabPanel>

              {/* History Tab */}
              <TabPanel value={tabValue} index={3}>
                <Box sx={{ px: 3 }}>
                  {playHistory.length > 0 ? (
                    <List>
                      {playHistory.map((session) => (
                        <ListItem
                          key={session.id}
                          sx={{
                            borderRadius: "1rem",
                            mb: 1,
                            background: "#f8f9fa",
                            flexDirection: "column",
                            alignItems: "flex-start",
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                              width: "100%",
                              mb: 1,
                            }}
                          >
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 1,
                              }}
                            >
                              <History sx={{ color: "#ff6b9d" }} />
                              <Typography
                                variant="subtitle1"
                                sx={{ fontWeight: 600 }}
                              >
                                {session.package_name || "Play Package"}
                              </Typography>
                            </Box>
                            <Chip
                              label={
                                session.status === "completed"
                                  ? "เสร็จสิ้น"
                                  : "กำลังเล่น"
                              }
                              size="small"
                              sx={{
                                background:
                                  session.status === "completed"
                                    ? "#4caf50"
                                    : "#ff6b9d",
                                color: "white",
                              }}
                            />
                          </Box>
                          <Typography
                            variant="body2"
                            sx={{ color: "#636e72", mb: 0.5 }}
                          >
                            เข้า:{" "}
                            {session.check_in_time
                              ? new Date(session.check_in_time).toLocaleString(
                                "th-TH",
                              )
                              : "-"}
                          </Typography>
                          {session.check_out_time && (
                            <Typography
                              variant="body2"
                              sx={{ color: "#636e72", mb: 0.5 }}
                            >
                              ออก:{" "}
                              {new Date(session.check_out_time).toLocaleString(
                                "th-TH",
                              )}
                            </Typography>
                          )}
                          <Typography
                            variant="body1"
                            sx={{ fontWeight: 700, color: "#ff6b9d", mt: 1 }}
                          >
                            ฿{session.total_amount.toFixed(2)}
                            {session.overtime_fee &&
                              session.overtime_fee > 0 && (
                                <Chip
                                  label={`ค่าเสริมเวลา +฿${session.overtime_fee.toFixed(2)}`}
                                  size="small"
                                  sx={{
                                    ml: 1,
                                    background: "#ff6b6b",
                                    color: "white",
                                  }}
                                />
                              )}
                          </Typography>
                        </ListItem>
                      ))}
                    </List>
                  ) : (
                    <Typography
                      variant="body1"
                      sx={{ color: "#636e72", textAlign: "center", py: 4 }}
                    >
                      ยังไม่มีประวัติการใช้บริการ
                    </Typography>
                  )}
                </Box>
              </TabPanel>
            </DialogContent>
          </>
        )}
      </Dialog>

      {/* Add Kid Dialog */}
      <Dialog
        open={kidDialogOpen}
        onClose={() => setKidDialogOpen(false)}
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
            fontWeight: 700,
            fontSize: "1.3rem",
          }}
        >
          👶 เพิ่มลูกน้อย
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              fullWidth
              label="ชื่อ-นามสกุล"
              value={kidFormData.name}
              onChange={(e) =>
                setKidFormData({ ...kidFormData, name: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <ChildCare />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="วันเกิด"
              type="date"
              value={kidFormData.birthdate}
              onChange={(e) =>
                setKidFormData({ ...kidFormData, birthdate: e.target.value })
              }
              InputLabelProps={{
                shrink: true,
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Cake />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="อาการแพ้ (คั่นด้วยเครื่องหมายจุลภาค)"
              value={kidFormData.allergies}
              onChange={(e) =>
                setKidFormData({ ...kidFormData, allergies: e.target.value })
              }
              placeholder="เช่น นม, ถั่ว, ไข่"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Warning />
                  </InputAdornment>
                ),
              }}
              helperText="ตัวอย่าง: นม, ถั่ว, ไข่, อาหารทะเล"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setKidDialogOpen(false)}
            sx={{ color: "#636e72" }}
          >
            ยกเลิก
          </Button>
          <Button
            onClick={handleAddKid}
            variant="contained"
            disabled={!kidFormData.name || !kidFormData.birthdate}
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            เพิ่มลูกน้อย
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Credit Dialog */}
      <Dialog
        open={creditDialogOpen}
        onClose={() => setCreditDialogOpen(false)}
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
            background: "linear-gradient(135deg, #ffd93d 0%, #ffbe76 100%)",
            color: "#2d3436",
            fontWeight: 700,
            fontSize: "1.3rem",
          }}
        >
          💰 เติมเครดิต
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              fullWidth
              label="จำนวนเงิน (บาท)"
              type="number"
              value={creditFormData.amount}
              onChange={(e) =>
                setCreditFormData({ ...creditFormData, amount: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <CreditCard />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="อายุเครดิต (ชั่วโมง)"
              type="number"
              value={creditFormData.expires_hours}
              onChange={(e) =>
                setCreditFormData({
                  ...creditFormData,
                  expires_hours: e.target.value,
                })
              }
              helperText="ค่าเริ่มต้น 24 ชั่วโมง"
            />
            <TextField
              fullWidth
              label="หมายเหตุ (ถ้ามี)"
              multiline
              rows={2}
              value={creditFormData.notes}
              onChange={(e) =>
                setCreditFormData({ ...creditFormData, notes: e.target.value })
              }
              placeholder="เช่น เติมเงินสด, เติมผ่านโอน"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setCreditDialogOpen(false)}
            sx={{ color: "#636e72" }}
          >
            ยกเลิก
          </Button>
          <Button
            onClick={handleAddCredit}
            variant="contained"
            disabled={
              !creditFormData.amount || parseFloat(creditFormData.amount) <= 0
            }
            sx={{
              background: "linear-gradient(135deg, #ffd93d 0%, #ffbe76 100%)",
              color: "#2d3436",
              fontWeight: 600,
              "&:hover": {
                background: "linear-gradient(135deg, #ffc048 0%, #ffa94d 100%)",
              },
            }}
          >
            เติมเครดิต
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Members;
