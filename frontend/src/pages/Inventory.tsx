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
  LinearProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  InputAdornment,
  CircularProgress,
  Alert,
  List,
  ListItem,
  Divider,
} from "@mui/material";
import {
  Add,
  Edit,
  Delete,
  Search,
  Inventory2,
  TrendingUp,
  Warning,
  CheckCircle,
  AddCircle,
  RemoveCircle,
  SwapHoriz,
  History,
} from "@mui/icons-material";
import {
  getAllInventoryItems,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  addStock,
  removeStock,
  adjustStock,
  recordWaste,
  getStockTransactions,
  getInventoryValue,
  type InventoryItem,
  type StockTransaction,
} from "../services/apiService";

const Inventory = () => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [stockDialogOpen, setStockDialogOpen] = useState(false);
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentItem, setCurrentItem] = useState<InventoryItem | null>(null);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [stockAction, setStockAction] = useState<
    "in" | "out" | "adjust" | "waste"
  >("in");
  const [inventoryValue, setInventoryValue] = useState({
    total_items: 0,
    total_value: 0,
    low_stock_count: 0,
  });

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    unit: "piece",
    current_stock: "0",
    minimum_stock: "0",
    maximum_stock: "",
    unit_cost: "",
    supplier_name: "",
    supplier_contact: "",
    notes: "",
  });

  const [stockFormData, setStockFormData] = useState({
    quantity: "",
    unit_cost: "",
    notes: "",
  });

  const units = [
    { value: "kg", label: "กิโลกรัม (kg)" },
    { value: "g", label: "กรัม (g)" },
    { value: "l", label: "ลิตร (l)" },
    { value: "ml", label: "มิลลิลิตร (ml)" },
    { value: "piece", label: "ชิ้น" },
    { value: "pack", label: "แพ็ค" },
    { value: "bottle", label: "ขวด" },
    { value: "can", label: "กระป๋อง" },
    { value: "box", label: "กล่อง" },
  ];

  useEffect(() => {
    fetchItems();
    fetchInventoryValue();
  }, []);

  const fetchItems = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAllInventoryItems();
      setItems(data);
    } catch (err) {
      setError("ไม่สามารถโหลดข้อมูลคลังสินค้าได้");
      console.error("Failed to load inventory:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchInventoryValue = async () => {
    try {
      const value = await getInventoryValue();
      setInventoryValue(value);
    } catch (err) {
      console.error("Failed to fetch inventory value:", err);
    }
  };

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const getStockStatus = (item: InventoryItem) => {
    if (item.current_stock <= item.minimum_stock) return "low";
    if (item.maximum_stock && item.current_stock / item.maximum_stock >= 0.8)
      return "high";
    return "normal";
  };

  const getStockColor = (status: string) => {
    switch (status) {
      case "low":
        return "#ff6b6b";
      case "high":
        return "#4ecdc4";
      default:
        return "#ffd93d";
    }
  };

  const getStockLabel = (status: string) => {
    switch (status) {
      case "low":
        return "สต็อกต่ำ";
      case "high":
        return "สต็อกดี";
      default:
        return "ปกติ";
    }
  };

  const handleOpenDialog = (item?: InventoryItem) => {
    if (item) {
      setEditMode(true);
      setCurrentItem(item);
      setFormData({
        name: item.name,
        description: item.description || "",
        unit: item.unit,
        current_stock: item.current_stock.toString(),
        minimum_stock: item.minimum_stock.toString(),
        maximum_stock: item.maximum_stock?.toString() || "",
        unit_cost: item.unit_cost?.toString() || "",
        supplier_name: item.supplier_name || "",
        supplier_contact: item.supplier_contact || "",
        notes: item.notes || "",
      });
    } else {
      setEditMode(false);
      setCurrentItem(null);
      setFormData({
        name: "",
        description: "",
        unit: "piece",
        current_stock: "0",
        minimum_stock: "0",
        maximum_stock: "",
        unit_cost: "",
        supplier_name: "",
        supplier_contact: "",
        notes: "",
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setCurrentItem(null);
  };

  const handleSave = async () => {
    try {
      setError("");
      const data = {
        name: formData.name,
        description: formData.description,
        unit: formData.unit,
        current_stock: parseFloat(formData.current_stock),
        minimum_stock: parseFloat(formData.minimum_stock),
        maximum_stock: formData.maximum_stock
          ? parseFloat(formData.maximum_stock)
          : undefined,
        unit_cost: formData.unit_cost
          ? parseFloat(formData.unit_cost)
          : undefined,
        supplier_name: formData.supplier_name,
        supplier_contact: formData.supplier_contact,
        notes: formData.notes,
      };

      if (editMode && currentItem) {
        await updateInventoryItem(currentItem.id, data);
      } else {
        await createInventoryItem(data);
      }

      await fetchItems();
      await fetchInventoryValue();
      handleCloseDialog();
    } catch (err) {
      setError("ไม่สามารถบันทึกข้อมูลได้");
      console.error("Failed to save item:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("คุณต้องการลบรายการนี้ใช่หรือไม่?")) return;

    try {
      await deleteInventoryItem(id);
      await fetchItems();
      await fetchInventoryValue();
    } catch (err) {
      setError("ไม่สามารถลบรายการได้");
      console.error("Failed to delete item:", err);
    }
  };

  const handleOpenStockDialog = (
    item: InventoryItem,
    action: "in" | "out" | "adjust" | "waste",
  ) => {
    setCurrentItem(item);
    setStockAction(action);
    setStockFormData({ quantity: "", unit_cost: "", notes: "" });
    setStockDialogOpen(true);
  };

  const handleStockAction = async () => {
    if (!currentItem) return;

    try {
      setError("");
      const quantity = parseFloat(stockFormData.quantity);
      const unitCost = stockFormData.unit_cost
        ? parseFloat(stockFormData.unit_cost)
        : undefined;

      switch (stockAction) {
        case "in":
          await addStock(
            currentItem.id,
            quantity,
            unitCost,
            stockFormData.notes,
          );
          break;
        case "out":
          await removeStock(currentItem.id, quantity, stockFormData.notes);
          break;
        case "adjust":
          await adjustStock(currentItem.id, quantity, stockFormData.notes);
          break;
        case "waste":
          await recordWaste(currentItem.id, quantity, stockFormData.notes);
          break;
      }

      await fetchItems();
      await fetchInventoryValue();
      setStockDialogOpen(false);
    } catch (err) {
      setError("ไม่สามารถดำเนินการได้");
      console.error("Stock action failed:", err);
    }
  };

  const handleViewTransactions = async (item: InventoryItem) => {
    try {
      setCurrentItem(item);
      const data = await getStockTransactions(item.id, 50);
      setTransactions(data);
      setTransactionDialogOpen(true);
    } catch (err) {
      setError("ไม่สามารถโหลดประวัติได้");
      console.error("Failed to load transactions:", err);
    }
  };

  const getStockActionTitle = () => {
    switch (stockAction) {
      case "in":
        return "➕ เพิ่มสต็อก";
      case "out":
        return "➖ ลดสต็อก";
      case "adjust":
        return "🔄 ปรับสต็อก";
      case "waste":
        return "🗑️ บันทึกของเสีย";
      default:
        return "";
    }
  };

  const getTransactionTypeLabel = (type: string) => {
    switch (type) {
      case "stock_in":
        return "เพิ่มสต็อก";
      case "stock_out":
        return "ลดสต็อก";
      case "adjustment":
        return "ปรับสต็อก";
      case "waste":
        return "ของเสีย";
      case "order_deduction":
        return "หักจากการขาย";
      default:
        return type;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case "stock_in":
        return "#4ecdc4";
      case "stock_out":
        return "#ff6b9d";
      case "adjustment":
        return "#ffd93d";
      case "waste":
        return "#ff6b6b";
      case "order_deduction":
        return "#9d84b7";
      default:
        return "#636e72";
    }
  };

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
              📦 คลังสินค้า
            </Typography>
            <Typography variant="body1" sx={{ color: "#636e72" }}>
              จัดการสต็อกและวัตถุดิบ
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
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            เพิ่มสินค้า
          </Button>
        </Box>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 4, borderRadius: "1rem" }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {/* Summary Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
                color: "white",
              }}
            >
              <CardContent>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}
                >
                  <Inventory2 sx={{ fontSize: 40 }} />
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {inventoryValue.total_items}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  รายการทั้งหมด
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #ffd93d 0%, #ffbe76 100%)",
                color: "#2d3436",
              }}
            >
              <CardContent>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}
                >
                  <TrendingUp sx={{ fontSize: 40 }} />
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  ฿{inventoryValue.total_value.toLocaleString()}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.8 }}>
                  มูลค่าคลังรวม
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #ff6b6b 0%, #ffa8a8 100%)",
                color: "white",
              }}
            >
              <CardContent>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}
                >
                  <Warning sx={{ fontSize: 40 }} />
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {inventoryValue.low_stock_count}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  สต็อกต่ำ
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              className="card-kiddo"
              sx={{
                background: "linear-gradient(135deg, #9d84b7 0%, #dda0dd 100%)",
                color: "white",
              }}
            >
              <CardContent>
                <Box
                  sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}
                >
                  <CheckCircle sx={{ fontSize: 40 }} />
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {items.filter((i) => getStockStatus(i) === "high").length}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  สต็อกดี
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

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
            placeholder="ค้นหาสินค้า..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "1rem" } }}
          />
        </Paper>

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

        {!loading && (
          <Grid container spacing={3}>
            {filteredItems.map((item) => {
              const status = getStockStatus(item);
              const percentage = item.maximum_stock
                ? (item.current_stock / item.maximum_stock) * 100
                : 50;
              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
                  <Card
                    className="card-kiddo"
                    sx={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <CardContent sx={{ flexGrow: 1, p: 3 }}>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "start",
                          mb: 2,
                        }}
                      >
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography
                            variant="h6"
                            sx={{ fontWeight: 600, mb: 0.5 }}
                          >
                            {item.name}
                          </Typography>
                          {item.description && (
                            <Typography
                              variant="body2"
                              sx={{ color: "#636e72", mb: 1 }}
                            >
                              {item.description}
                            </Typography>
                          )}
                        </Box>
                        <Chip
                          label={getStockLabel(status)}
                          size="small"
                          sx={{
                            background: getStockColor(status),
                            color: "white",
                            fontWeight: 600,
                          }}
                        />
                      </Box>
                      <Box sx={{ mb: 2 }}>
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            mb: 0.5,
                          }}
                        >
                          <Typography variant="body2" sx={{ color: "#636e72" }}>
                            สต็อกปัจจุบัน
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 600,
                              color: getStockColor(status),
                            }}
                          >
                            {item.current_stock} {item.unit}
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(percentage, 100)}
                          sx={{
                            height: 8,
                            borderRadius: 1,
                            background: "#f1f3f5",
                            "& .MuiLinearProgress-bar": {
                              background: getStockColor(status),
                              borderRadius: 1,
                            },
                          }}
                        />
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            mt: 0.5,
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{ color: "#636e72" }}
                          >
                            ต่ำสุด: {item.minimum_stock}
                          </Typography>
                          {item.maximum_stock && (
                            <Typography
                              variant="caption"
                              sx={{ color: "#636e72" }}
                            >
                              สูงสุด: {item.maximum_stock}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                      <Divider sx={{ my: 2 }} />
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          mb: 2,
                        }}
                      >
                        {item.unit_cost != null && (
                          <Box>
                            <Typography
                              variant="caption"
                              sx={{ color: "#636e72" }}
                            >
                              ราคา/หน่วย
                            </Typography>
                            <Typography
                              variant="body1"
                              sx={{ fontWeight: 600 }}
                            >
                              ฿{Number(item.unit_cost).toFixed(2)}
                            </Typography>
                          </Box>
                        )}
                        {item.supplier_name && (
                          <Box sx={{ textAlign: "right" }}>
                            <Typography
                              variant="caption"
                              sx={{ color: "#636e72" }}
                            >
                              ผู้จัดจำหน่าย
                            </Typography>
                            <Typography
                              variant="body2"
                              sx={{ fontWeight: 600 }}
                            >
                              {item.supplier_name}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenStockDialog(item, "in")}
                          sx={{
                            background: "#4ecdc420",
                            color: "#4ecdc4",
                            "&:hover": { background: "#4ecdc440" },
                          }}
                        >
                          <AddCircle />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenStockDialog(item, "out")}
                          sx={{
                            background: "#ff6b9d20",
                            color: "#ff6b9d",
                            "&:hover": { background: "#ff6b9d40" },
                          }}
                        >
                          <RemoveCircle />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenStockDialog(item, "adjust")}
                          sx={{
                            background: "#ffd93d20",
                            color: "#ffd93d",
                            "&:hover": { background: "#ffd93d40" },
                          }}
                        >
                          <SwapHoriz />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleViewTransactions(item)}
                          sx={{
                            background: "#9d84b720",
                            color: "#9d84b7",
                            "&:hover": { background: "#9d84b740" },
                          }}
                        >
                          <History />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenDialog(item)}
                          sx={{
                            ml: "auto",
                            color: "#636e72",
                            "&:hover": { background: "#f1f3f5" },
                          }}
                        >
                          <Edit />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDelete(item.id)}
                          sx={{
                            color: "#ff6b6b",
                            "&:hover": { background: "#ffe0e0" },
                          }}
                        >
                          <Delete />
                        </IconButton>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}

        {!loading && filteredItems.length === 0 && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography variant="h4" sx={{ mb: 2, opacity: 0.5 }}>
              📦
            </Typography>
            <Typography variant="h6" sx={{ color: "#636e72" }}>
              ไม่พบรายการสินค้า
            </Typography>
          </Box>
        )}
      </Container>

      {/* Add/Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: "1.5rem" } }}
      >
        <DialogTitle
          sx={{
            background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
            color: "white",
            fontWeight: 700,
          }}
        >
          {editMode ? "✏️ แก้ไขสินค้า" : "➕ เพิ่มสินค้าใหม่"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="ชื่อสินค้า"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>หน่วย</InputLabel>
                <Select
                  value={formData.unit}
                  label="หน่วย"
                  onChange={(e) =>
                    setFormData({ ...formData, unit: e.target.value })
                  }
                >
                  {units.map((unit) => (
                    <MenuItem key={unit.value} value={unit.value}>
                      {unit.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="รายละเอียด"
                multiline
                rows={2}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="สต็อกปัจจุบัน"
                type="number"
                value={formData.current_stock}
                onChange={(e) =>
                  setFormData({ ...formData, current_stock: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="สต็อกต่ำสุด"
                type="number"
                value={formData.minimum_stock}
                onChange={(e) =>
                  setFormData({ ...formData, minimum_stock: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="สต็อกสูงสุด"
                type="number"
                value={formData.maximum_stock}
                onChange={(e) =>
                  setFormData({ ...formData, maximum_stock: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="ราคา/หน่วย"
                type="number"
                value={formData.unit_cost}
                onChange={(e) =>
                  setFormData({ ...formData, unit_cost: e.target.value })
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">฿</InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="ผู้จัดจำหน่าย"
                value={formData.supplier_name}
                onChange={(e) =>
                  setFormData({ ...formData, supplier_name: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="เบอร์ติดต่อผู้จัดจำหน่าย"
                value={formData.supplier_contact}
                onChange={(e) =>
                  setFormData({ ...formData, supplier_contact: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="หมายเหตุ"
                multiline
                rows={2}
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleCloseDialog} sx={{ color: "#636e72" }}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={!formData.name}
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            {editMode ? "บันทึก" : "เพิ่มสินค้า"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Stock Action Dialog */}
      <Dialog
        open={stockDialogOpen}
        onClose={() => setStockDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: "1.5rem" } }}
      >
        <DialogTitle
          sx={{
            background: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
            color: "white",
            fontWeight: 700,
          }}
        >
          {getStockActionTitle()}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          {currentItem && (
            <Box
              sx={{ mb: 3, p: 2, borderRadius: "1rem", background: "#f8f9fa" }}
            >
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {currentItem.name}
              </Typography>
              <Typography variant="body2" sx={{ color: "#636e72" }}>
                สต็อกปัจจุบัน: {currentItem.current_stock} {currentItem.unit}
              </Typography>
            </Box>
          )}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              fullWidth
              label={stockAction === "adjust" ? "จำนวนสต็อกใหม่" : "จำนวน"}
              type="number"
              value={stockFormData.quantity}
              onChange={(e) =>
                setStockFormData({ ...stockFormData, quantity: e.target.value })
              }
            />
            {stockAction === "in" && (
              <TextField
                fullWidth
                label="ราคาต่อหน่วย (ถ้ามี)"
                type="number"
                value={stockFormData.unit_cost}
                onChange={(e) =>
                  setStockFormData({
                    ...stockFormData,
                    unit_cost: e.target.value,
                  })
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">฿</InputAdornment>
                  ),
                }}
              />
            )}
            <TextField
              fullWidth
              label="หมายเหตุ"
              multiline
              rows={2}
              value={stockFormData.notes}
              onChange={(e) =>
                setStockFormData({ ...stockFormData, notes: e.target.value })
              }
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setStockDialogOpen(false)}
            sx={{ color: "#636e72" }}
          >
            ยกเลิก
          </Button>
          <Button
            onClick={handleStockAction}
            variant="contained"
            disabled={!stockFormData.quantity}
            sx={{
              background: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #3dbdb3 0%, #a4d9c6 100%)",
              },
            }}
          >
            ยืนยัน
          </Button>
        </DialogActions>
      </Dialog>

      {/* Transaction History Dialog */}
      <Dialog
        open={transactionDialogOpen}
        onClose={() => setTransactionDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: "1.5rem" } }}
      >
        <DialogTitle
          sx={{
            background: "linear-gradient(135deg, #9d84b7 0%, #dda0dd 100%)",
            color: "white",
            fontWeight: 700,
          }}
        >
          📊 ประวัติการเคลื่อนไหว
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          {currentItem && (
            <Box
              sx={{ mb: 3, p: 2, borderRadius: "1rem", background: "#f8f9fa" }}
            >
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {currentItem.name}
              </Typography>
              <Typography variant="body2" sx={{ color: "#636e72" }}>
                สต็อกปัจจุบัน: {currentItem.current_stock} {currentItem.unit}
              </Typography>
            </Box>
          )}
          {transactions.length > 0 ? (
            <List>
              {transactions.map((trans) => (
                <ListItem
                  key={trans.id}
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
                    <Chip
                      label={getTransactionTypeLabel(trans.transaction_type)}
                      size="small"
                      sx={{
                        background: getTransactionColor(trans.transaction_type),
                        color: "white",
                        fontWeight: 600,
                      }}
                    />
                    <Typography variant="caption" sx={{ color: "#636e72" }}>
                      {new Date(trans.created_at).toLocaleString("th-TH")}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      width: "100%",
                      mb: 0.5,
                    }}
                  >
                    <Typography variant="body2" sx={{ color: "#636e72" }}>
                      จำนวน:
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: trans.quantity >= 0 ? "#4ecdc4" : "#ff6b6b",
                      }}
                    >
                      {trans.quantity > 0 ? "+" : ""}
                      {trans.quantity}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      width: "100%",
                      mb: 0.5,
                    }}
                  >
                    <Typography variant="body2" sx={{ color: "#636e72" }}>
                      สต็อกก่อน → หลัง:
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {trans.previous_stock} → {trans.new_stock}
                    </Typography>
                  </Box>
                  {trans.notes && (
                    <Typography
                      variant="caption"
                      sx={{ color: "#636e72", fontStyle: "italic", mt: 0.5 }}
                    >
                      📝 {trans.notes}
                    </Typography>
                  )}
                </ListItem>
              ))}
            </List>
          ) : (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <Typography variant="body1" sx={{ color: "#636e72" }}>
                ยังไม่มีประวัติการเคลื่อนไหว
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setTransactionDialogOpen(false)}
            variant="contained"
            sx={{
              background: "linear-gradient(135deg, #9d84b7 0%, #dda0dd 100%)",
            }}
          >
            ปิด
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Inventory;
