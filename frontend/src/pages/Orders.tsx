import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  Paper,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from "@mui/material";
import { useEffect, useState, useMemo } from "react";
import {
  getOrderDetails,
  getAllOrderItems,
  addItemsToOrder,
  removeOrderItem,
  processPayment,
  getAvailableMenu,
} from "../services";
import type {
  KitchenOrderItem,
  OrderDetails,
  AvailableMenuItem,
} from "../services";
import {
  Receipt,
  Restaurant,
  LocalCafe,
  AccessTime,
  TableBar,
  Print,
  Close,
  Edit,
  Payment,
  Add,
  Delete,
  AttachMoney,
} from "@mui/icons-material";

interface GroupedOrder {
  orderNumber: string;
  orderId: string; // Added orderId
  tableName: string | null;
  items: KitchenOrderItem[];
  createdAt: string;
  oldestMinutes: number;
  hasFood: boolean;
  hasDrink: boolean;
  totalAmount?: number;
  status?: string; // Added status
}

const Orders = () => {
  const [orders, setOrders] = useState<KitchenOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetails | null>(null);
  const [loadingReceipt, setLoadingReceipt] = useState(false);

  // Edit Order State
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<GroupedOrder | null>(null);
  const [menuItems, setMenuItems] = useState<AvailableMenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [selectedMenuItemId, setSelectedMenuItemId] = useState<string>("");

  // Payment State
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState<GroupedOrder | null>(null);
  const [amountTendered, setAmountTendered] = useState<string>("");
  const [changeAmount, setChangeAmount] = useState<number | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);

  // Date Filtering State
  const [period, setPeriod] = useState("today");
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        let fetchStart = "";
        let fetchEnd = "";

        if (period === "custom") {
          fetchStart = startDate;
          fetchEnd = endDate;
        } else {
          const now = new Date();
          const todayStr = now.toISOString().split('T')[0];
          fetchEnd = todayStr;

          if (period === "today") {
            fetchStart = todayStr;
          } else if (period === "week") {
            const startOfWeek = new Date(now);
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is 0 (Sunday) to start from Monday
            startOfWeek.setDate(diff);
            fetchStart = startOfWeek.toISOString().split('T')[0];
          } else if (period === "month") {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            fetchStart = startOfMonth.toISOString().split('T')[0];
          }
        }

        // Use a new API endpoint to get all order items with date filtering
        const data = await getAllOrderItems(fetchStart, fetchEnd);
        setOrders(data);
        setError("");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to fetch all order items."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
    const intervalId = setInterval(fetchOrders, 30000);
    return () => clearInterval(intervalId);
  }, [period, startDate, endDate]);

  const handlePrintReceipt = async (orderNumber: string) => {
    try {
      setLoadingReceipt(true);
      const details = await getOrderDetails(orderNumber);
      setSelectedOrder(details);
      setReceiptDialogOpen(true);
    } catch (err) {
      console.error("Failed to fetch order details:", err);
      alert("ไม่สามารถโหลดข้อมูลใบเสร็จได้");
    } finally {
      setLoadingReceipt(false);
    }
  };

  const handleCloseReceipt = () => {
    setReceiptDialogOpen(false);
    setSelectedOrder(null);
  };

  const handlePrint = async () => {
    if (!selectedOrder) return;
    try {
      const response = await fetch(import.meta.env.VITE_PRINT_SERVICE_URL || "http://onederlandpos.local:5555/print", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(selectedOrder),
      });
      console.log(response);
    } catch (err) {
      console.error("Failed to print order:", err);
    }
  };

  // Group orders by order_number
  const groupedOrders = useMemo(() => {
    const grouped = orders.reduce((acc, item) => {
      const key = item.order_number;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(item);
      return acc;
    }, {} as Record<string, KitchenOrderItem[]>);

    // Convert to array and add metadata
    return Object.entries(grouped)
      .map(([orderNumber, items]): GroupedOrder => {
        const oldestItem = items.reduce((oldest, current) =>
          new Date(current.created_at) < new Date(oldest.created_at)
            ? current
            : oldest
        );

        const hasFood = items.some((item) =>
          ["อาหารหลัก", "ขนมและของว่าง"].includes(item.category_name)
        );
        const hasDrink = items.some((item) =>
          ["เครื่องดื่มร้อน", "เครื่องดื่มเย็น"].includes(item.category_name)
        );

        // Calculate total amount (mock calculation if not provided by backend yet)
        // In a real scenario, we should get this from the order details or sum items
        // For now, let's sum items based on a mock price or if we have it.
        // KitchenOrderItem doesn't have price.
        // We'll rely on the backend for total or fetch details.
        // For now, let's leave totalAmount undefined or 0 if not available.

        return {
          orderNumber,
          orderId: items[0].order_id, // Added orderId
          tableName: items[0].table_name,
          items,
          createdAt: oldestItem.created_at,
          oldestMinutes: oldestItem.minutes_since_ordered,
          hasFood,
          hasDrink,
          status: items.every(i => i.kitchen_status === 'ready') ? 'ready' : 'pending' // Simple status logic
        };
      })
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [orders]);

  const getStatusChipColor = (status: string) => {
    switch (status) {
      case "pending":
        return { backgroundColor: "#ffc107", color: "white" };
      case "preparing":
        return { backgroundColor: "#03a9f4", color: "white" };
      case "ready":
        return { backgroundColor: "#4caf50", color: "white" };
      default:
        return { backgroundColor: "#9e9e9e", color: "white" };
    }
  };

  const getTimeColor = (minutes: number) => {
    if (minutes > 15) return "#ef5350";
    if (minutes > 10) return "#ff9800";
    return "#66bb6a";
  };

  const getCategoryIcon = (categoryName: string) => {
    if (["อาหารหลัก", "ขนมและของว่าง"].includes(categoryName)) {
      return <Restaurant sx={{ fontSize: "1.2rem", mr: 0.5 }} />;
    }
    return <LocalCafe sx={{ fontSize: "1.2rem", mr: 0.5 }} />;
  };

  const getCategoryColor = (categoryName: string) => {
    if (["อาหารหลัก", "ขนมและของว่าง"].includes(categoryName)) {
      return "#e67e22";
    }
    return "#3498db";
  };

  // Handlers
  const handleOpenEdit = async (order: GroupedOrder) => {
    setEditingOrder(order);
    setEditDialogOpen(true);
    if (menuItems.length === 0) {
      setLoadingMenu(true);
      try {
        const items = await getAvailableMenu();
        setMenuItems(items);
      } catch (err) {
        console.error("Failed to load menu:", err);
      } finally {
        setLoadingMenu(false);
      }
    }
  };

  const handleCloseEdit = () => {
    setEditDialogOpen(false);
    setEditingOrder(null);
    setSelectedMenuItemId("");
  };

  const handleAddItem = async () => {
    if (!editingOrder || !selectedMenuItemId) return;
    try {
      await addItemsToOrder(editingOrder.orderId, [
        { menu_item_id: selectedMenuItemId, quantity: 1 }
      ]);
      // Refresh orders
      const data = await getAllOrderItems();
      setOrders(data);
      // Update editing order local state if needed, or just close/refresh
      // For simplicity, we'll close the dialog or let the refresh handle it.
      // But groupedOrders is derived from orders, so updating orders is enough.
      // However, editingOrder is a separate object. We might want to keep dialog open.
      // Let's just refresh orders.
      alert("เพิ่มรายการสำเร็จ");
      handleCloseEdit();
    } catch (err) {
      console.error("Failed to add item:", err);
      alert("เพิ่มรายการไม่สำเร็จ");
    }
  };

  const handleRemoveItem = async (orderItemId: string) => {
    if (!editingOrder) return;
    if (!confirm("คุณต้องการลบรายการนี้ใช่หรือไม่?")) return;
    try {
      await removeOrderItem(editingOrder.orderId, orderItemId);
      // Refresh orders
      const data = await getAllOrderItems();
      setOrders(data);
      alert("ลบรายการสำเร็จ");
      handleCloseEdit();
    } catch (err) {
      console.error("Failed to remove item:", err);
      alert("ลบรายการไม่สำเร็จ");
    }
  };

  const handleOpenPayment = async (order: GroupedOrder) => {
    setPaymentOrder(order);
    setPaymentDialogOpen(true);
    setAmountTendered("");
    setChangeAmount(null);

    // Fetch order details to get the exact total amount
    try {
      const details = await getOrderDetails(order.orderNumber);
      // Update the paymentOrder with the fetched total amount
      setPaymentOrder(prev => prev ? { ...prev, totalAmount: details.final_total } : null);
    } catch (err) {
      console.error("Failed to fetch order details for payment:", err);
    }
  };

  const handleClosePayment = () => {
    setPaymentDialogOpen(false);
    setPaymentOrder(null);
    setAmountTendered("");
    setChangeAmount(null);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setAmountTendered(val);
    if (paymentOrder?.totalAmount && val) {
      const tendered = parseFloat(val);
      if (!isNaN(tendered)) {
        setChangeAmount(tendered - paymentOrder.totalAmount);
      } else {
        setChangeAmount(null);
      }
    } else {
      setChangeAmount(null);
    }
  };

  const handleProcessPayment = async () => {
    if (!paymentOrder || !amountTendered) return;
    setProcessingPayment(true);
    try {
      const result = await processPayment(paymentOrder.orderId, {
        paymentMethod: "cash",
        amountTendered: parseFloat(amountTendered)
      });
      alert(`ชำระเงินสำเร็จ! เงินทอน: ${result.change.toLocaleString()} บาท`);
      handleClosePayment();
      // Refresh orders
      const data = await getAllOrderItems();
      setOrders(data);
    } catch (err) {
      console.error("Payment failed:", err);
      alert("ชำระเงินไม่สำเร็จ: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <Box
      sx={{
        background: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
        minHeight: "100vh",
        py: 4,
      }}
    >
      <Container maxWidth="xl">
        {/* Header */}
        <Box sx={{ mb: 4, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
          <Box>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                mb: 1,
              }}
            >
              🧾 รายการออเดอร์
            </Typography>
            <Typography variant="body1" sx={{ color: "#636e72" }}>
              รายการออเดอร์ทั้งหมด ({period === "today" ? "วันนี้" : period === "week" ? "สัปดาห์นี้" : period === "month" ? "เดือนนี้" : "ช่วงที่กำหนด"})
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
                  sx={{ bgcolor: "white", borderRadius: "1rem", "& .MuiOutlinedInput-notchedOutline": { borderRadius: "1rem" } }}
                />
                <TextField
                  label="วันที่สิ้นสุด"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  sx={{ bgcolor: "white", borderRadius: "1rem", "& .MuiOutlinedInput-notchedOutline": { borderRadius: "1rem" } }}
                />
              </Box>
            )}
            <FormControl sx={{ minWidth: 200 }} size="small">
              <InputLabel>ช่วงเวลา</InputLabel>
              <Select
                value={period}
                label="ช่วงเวลา"
                onChange={(e) => setPeriod(e.target.value)}
                sx={{
                  borderRadius: "1rem",
                  background: "white",
                  "& .MuiOutlinedInput-notchedOutline": { borderRadius: "1rem" }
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

        {/* Summary Cards */}
        <Box sx={{ display: "flex", gap: 2, mb: 4, flexWrap: "wrap" }}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "1rem",
              background: "white",
              boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
              flex: 1,
              minWidth: 200,
            }}
          >
            <Typography variant="body2" sx={{ color: "#636e72", mb: 0.5 }}>
              ออเดอร์ทั้งหมด
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, color: "#2d3436" }}>
              {groupedOrders.length}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "1rem",
              background: "white",
              boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
              flex: 1,
              minWidth: 200,
            }}
          >
            <Typography variant="body2" sx={{ color: "#636e72", mb: 0.5 }}>
              รายการทั้งหมด
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, color: "#2d3436" }}>
              {orders.length}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "1rem",
              background: "white",
              boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
              flex: 1,
              minWidth: 200,
            }}
          >
            <Typography variant="body2" sx={{ color: "#636e72", mb: 0.5 }}>
              รอทำ
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, color: "#ffc107" }}>
              {orders.filter((o) => o.kitchen_status === "pending").length}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "1rem",
              background: "white",
              boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
              flex: 1,
              minWidth: 200,
            }}
          >
            <Typography variant="body2" sx={{ color: "#636e72", mb: 0.5 }}>
              กำลังทำ
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, color: "#03a9f4" }}>
              {orders.filter((o) => o.kitchen_status === "preparing").length}
            </Typography>
          </Paper>
        </Box>

        {loading && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress size={60} />
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 4, borderRadius: "1rem" }}>
            {error}
          </Alert>
        )}

        {!loading && !error && groupedOrders.length === 0 && (
          <Box
            sx={{
              textAlign: "center",
              py: 8,
            }}
          >
            <Typography
              variant="h5"
              sx={{
                color: "#9e9e9e",
                mb: 2,
                fontWeight: 700,
              }}
            >
              ✨ ไม่มีออเดอร์
            </Typography>
            <Typography variant="body1" sx={{ color: "#bdbdbd" }}>
              เมื่อมีออเดอร์เข้ามาจะแสดงที่นี่
            </Typography>
          </Box>
        )}

        {!loading && !error && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, 1fr)",
                lg: "repeat(3, 1fr)",
              },
              gap: 3,
            }}
          >
            {groupedOrders.map((order) => (
              <Card
                key={order.orderNumber}
                sx={{
                  borderRadius: "1.5rem",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
                  transition: "all 0.3s ease",
                  "&:hover": {
                    transform: "translateY(-4px)",
                    boxShadow: "0 12px 48px rgba(0,0,0,0.15)",
                  },
                  background: "white",
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  {/* Order Header */}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      mb: 2,
                    }}
                  >
                    <Box>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                          mb: 1,
                        }}
                      >
                        <Receipt
                          sx={{ color: "#ff6b9d", fontSize: "1.5rem" }}
                        />
                        <Typography
                          variant="h6"
                          sx={{ fontWeight: 700, color: "#2d3436" }}
                        >
                          #{order.orderNumber}
                        </Typography>
                      </Box>
                      {order.tableName && (
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                          }}
                        >
                          <TableBar
                            sx={{ fontSize: "1rem", color: "#636e72" }}
                          />
                          <Typography variant="body2" sx={{ color: "#636e72" }}>
                            {order.tableName}
                          </Typography>
                        </Box>
                      )}
                    </Box>

                    <Box sx={{ textAlign: "right" }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 0.5,
                          mb: 0.5,
                        }}
                      >
                        <AccessTime
                          sx={{ fontSize: "1rem", color: "#636e72" }}
                        />
                        <Typography variant="caption" sx={{ color: "#636e72" }}>
                          {new Date(order.createdAt).toLocaleTimeString(
                            "th-TH",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </Typography>
                      </Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 700,
                          color: getTimeColor(order.oldestMinutes),
                        }}
                      >
                        {Math.floor(order.oldestMinutes)} นาที
                      </Typography>
                    </Box>
                  </Box>

                  {/* Category Tags */}
                  <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
                    {order.hasFood && (
                      <Chip
                        icon={<Restaurant />}
                        label="อาหาร"
                        size="small"
                        sx={{
                          backgroundColor: "rgba(230, 126, 34, 0.1)",
                          color: "#e67e22",
                          fontWeight: 600,
                        }}
                      />
                    )}
                    {order.hasDrink && (
                      <Chip
                        icon={<LocalCafe />}
                        label="เครื่องดื่ม"
                        size="small"
                        sx={{
                          backgroundColor: "rgba(52, 152, 219, 0.1)",
                          color: "#3498db",
                          fontWeight: 600,
                        }}
                      />
                    )}
                  </Box>

                  <Divider sx={{ mb: 2 }} />

                  {/* Order Items */}
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}
                  >
                    {order.items.map((item) => (
                      <Box
                        key={item.order_item_id}
                        sx={{
                          p: 1.5,
                          borderRadius: "0.75rem",
                          backgroundColor: "#f8f9fa",
                          transition: "all 0.2s ease",
                          "&:hover": {
                            backgroundColor: "#e9ecef",
                          },
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            mb: 0.5,
                          }}
                        >
                          <Box sx={{ flex: 1 }}>
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                mb: 0.5,
                              }}
                            >
                              {getCategoryIcon(item.category_name)}
                              <Typography
                                variant="body1"
                                sx={{
                                  fontWeight: 600,
                                  color: getCategoryColor(item.category_name),
                                }}
                              >
                                {item.menu_item_name}
                              </Typography>
                              <Typography
                                variant="body1"
                                sx={{
                                  fontWeight: 700,
                                  color: "#ff6b9d",
                                  ml: 1,
                                }}
                              >
                                x{item.quantity}
                              </Typography>
                            </Box>

                            {/* Modifiers for drinks */}
                            {item.modifiers?.temperature && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: "#e67e22",
                                  display: "block",
                                  fontWeight: 600,
                                }}
                              >
                                {item.modifiers.temperature === "hot" &&
                                  "🔥 ร้อน"}
                                {item.modifiers.temperature === "cold" &&
                                  "🧊 เย็น"}
                                {item.modifiers.temperature === "blended" &&
                                  "🥤 ปั่น"}
                              </Typography>
                            )}

                            {item.modifiers?.sweetness !== undefined && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: "#9d84b7",
                                  display: "block",
                                  fontWeight: 600,
                                }}
                              >
                                🍯 ความหวาน: {item.modifiers.sweetness}%
                              </Typography>
                            )}

                            {item.modifiers?.notes && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: "#3498db",
                                  display: "block",
                                  fontStyle: "italic",
                                }}
                              >
                                💬 {item.modifiers.notes}
                              </Typography>
                            )}

                            {item.special_instructions && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: "#e65100",
                                  display: "block",
                                  fontStyle: "italic",
                                  fontWeight: 500,
                                }}
                              >
                                📝 {item.special_instructions}
                              </Typography>
                            )}
                          </Box>

                          <Chip
                            label={
                              item.kitchen_status === "pending"
                                ? "รอทำ"
                                : item.kitchen_status === "preparing"
                                  ? "กำลังทำ"
                                  : "เสร็จแล้ว"
                            }
                            size="small"
                            sx={{
                              ...getStatusChipColor(item.kitchen_status),
                              fontWeight: 600,
                              fontSize: "0.75rem",
                            }}
                          />
                        </Box>
                      </Box>
                    ))}
                  </Box>

                  {/* Order Summary */}
                  <Box
                    sx={{
                      mt: 2,
                      pt: 2,
                      borderTop: "2px dashed #e9ecef",
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        mb: 1,
                      }}
                    >
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        รวม {order.items.length} รายการ
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: "#636e72", fontWeight: 600 }}
                      >
                        {order.items.reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        )}{" "}
                        ชิ้น
                      </Typography>
                    </Box>

                    {/* Order Actions */}
                    <Box
                      sx={{
                        mt: 2,
                        pt: 2,
                        borderTop: "2px dashed #e9ecef",
                        display: "flex",
                        gap: 1,
                        flexWrap: "wrap"
                      }}
                    >
                      <Button
                        onClick={() => handleOpenEdit(order)}
                        sx={{
                          flex: 1,
                          borderRadius: "0.75rem",
                          textTransform: "none",
                          borderColor: "#3498db",
                          color: "#3498db",
                          "&:hover": {
                            borderColor: "#2980b9",
                            backgroundColor: "rgba(52, 152, 219, 0.05)"
                          }
                        }}
                      >
                        แก้ไข
                      </Button>
                      <Button
                        onClick={() => handleOpenPayment(order)}
                        sx={{
                          flex: 1,
                          borderRadius: "0.75rem",
                          textTransform: "none",
                          borderColor: "#27ae60",
                          color: "#27ae60",
                          "&:hover": {
                            borderColor: "#2ecc71",
                            backgroundColor: "rgba(39, 174, 96, 0.05)"
                          }
                        }}
                      >
                        ชำระเงิน
                      </Button>
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<Print />}
                        onClick={() => handlePrintReceipt(order.orderNumber)}
                        disabled={loadingReceipt}
                        sx={{
                          mt: 1,
                          background:
                            "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                          color: "white",
                          fontWeight: 600,
                          py: 1,
                          borderRadius: "0.75rem",
                          textTransform: "none",
                          "&:hover": {
                            background:
                              "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                          },
                          "&:disabled": {
                            background: "#e0e0e0",
                            color: "#9e9e9e",
                          },
                        }}
                      >
                        {loadingReceipt ? "กำลังโหลด..." : "ปริ้นใบเสร็จ"}
                      </Button>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}

        {/* Receipt Dialog */}
        <Dialog
          open={receiptDialogOpen}
          onClose={handleCloseReceipt}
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
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              py: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Receipt sx={{ fontSize: "1.5rem" }} />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                ใบเสร็จรับเงิน
              </Typography>
            </Box>
            <IconButton onClick={handleCloseReceipt} sx={{ color: "white" }}>
              <Close />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={{ p: 0 }}>
            {selectedOrder && (
              <Box
                id="receipt-content"
                sx={{
                  width: "100%",
                  maxWidth: "58mm",
                  margin: "0 auto",
                  p: 2,
                  fontFamily: "monospace",
                  fontSize: "12px",
                  backgroundColor: "white",
                  "@media print": {
                    width: "58mm",
                    maxWidth: "58mm",
                    p: "5mm 2mm",
                    margin: 0,
                    fontSize: "10px",
                  },
                }}
              >
                {/* Header */}
                <Box sx={{ textAlign: "center", mb: 1.5 }}>
                  <Typography
                    sx={{
                      fontSize: "14px",
                      fontWeight: 700,
                      mb: 0.5,
                      color: "#000",
                      "@media print": {
                        fontSize: "12px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      },
                    }}
                  >
                    1derland
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: "9px",
                      color: "#000",
                      "@media print": {
                        fontSize: "8px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      },
                    }}
                  >
                    ร้านอาหารและสนามเด็กเล่น
                  </Typography>
                  <Box
                    sx={{
                      borderTop: "1px dashed #000",
                      my: 1,
                      "@media print": { my: 0.5 },
                    }}
                  />
                </Box>

                {/* Order Info */}
                <Box sx={{ mb: 1, fontSize: "10px" }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      mb: 0.25,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>เลขที่:</span>
                    <span>{selectedOrder.order_number}</span>
                  </Box>
                  {selectedOrder.table_name && (
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 0.25,
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>โต๊ะ:</span>
                      <span>{selectedOrder.table_name}</span>
                    </Box>
                  )}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      mb: 0.25,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>วันที่:</span>
                    <span>
                      {new Date(selectedOrder.created_at).toLocaleString(
                        "th-TH",
                        {
                          day: "2-digit",
                          month: "2-digit",
                          year: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </span>
                  </Box>
                  {selectedOrder.notes && (
                    <Box sx={{ mb: 0.25 }}>
                      <span style={{ fontWeight: 600 }}>หมายเหตุ: </span>
                      <span>{selectedOrder.notes}</span>
                    </Box>
                  )}
                </Box>

                <Box
                  sx={{
                    borderTop: "1px dashed #000",
                    my: 1,
                    "@media print": { my: 0.5 },
                  }}
                />

                {/* Items */}
                <Box sx={{ mb: 1 }}>
                  {selectedOrder.items.map((item, index) => (
                    <Box key={index} sx={{ mb: 0.5 }}>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "10px",
                        }}
                      >
                        <span style={{ flex: 1 }}>{item.menu_item_name}</span>
                        <span style={{ marginLeft: "4px" }}>
                          x{item.quantity}
                        </span>
                        <span style={{ marginLeft: "8px" }}>
                          {item.subtotal.toFixed(2)}
                        </span>
                      </Box>
                      {/* Modifiers in receipt */}
                      {item.modifiers && (
                        <Box sx={{ pl: 1, fontSize: "9px", color: "#444" }}>
                          {item.modifiers.temperature && (
                            <div>- {item.modifiers.temperature}</div>
                          )}
                          {item.modifiers.sweetness !== undefined && (
                            <div>- หวาน {item.modifiers.sweetness}%</div>
                          )}
                          {item.modifiers.notes && (
                            <div>- {item.modifiers.notes}</div>
                          )}
                        </Box>
                      )}
                    </Box>
                  ))}
                </Box>

                <Box
                  sx={{
                    borderTop: "1px dashed #000",
                    my: 1,
                    "@media print": { my: 0.5 },
                  }}
                />

                {/* Totals */}
                <Box sx={{ fontSize: "10px" }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      mb: 0.25,
                    }}
                  >
                    <span>ยอดรวม:</span>
                    <span>฿{selectedOrder.sub_total.toFixed(2)}</span>
                  </Box>
                  {selectedOrder.tax_amount > 0 && (
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 0.25,
                      }}
                    >
                      <span>ภาษี:</span>
                      <span>฿{selectedOrder.tax_amount.toFixed(2)}</span>
                    </Box>
                  )}
                  {selectedOrder.service_charge > 0 && (
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 0.25,
                      }}
                    >
                      <span>ค่าบริการ:</span>
                      <span>฿{selectedOrder.service_charge.toFixed(2)}</span>
                    </Box>
                  )}
                  {selectedOrder.discount_amount > 0 && (
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        mb: 0.25,
                      }}
                    >
                      <span>ส่วนลด:</span>
                      <span>-฿{selectedOrder.discount_amount.toFixed(2)}</span>
                    </Box>
                  )}
                  <Box
                    sx={{
                      borderTop: "1px solid #000",
                      my: 0.5,
                      "@media print": { my: 0.25 },
                    }}
                  />
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "12px",
                      fontWeight: 700,
                      py: 0.5,
                      "@media print": { fontSize: "11px" },
                    }}
                  >
                    <span>ยอดชำระทั้งสิ้น:</span>
                    <span>฿{selectedOrder.final_total.toFixed(2)}</span>
                  </Box>
                </Box>

                <Box
                  sx={{
                    borderTop: "1px dashed #000",
                    my: 1,
                    "@media print": { my: 0.5 },
                  }}
                />

                {/* Footer */}
                <Box sx={{ textAlign: "center", fontSize: "8px" }}>
                  <Box sx={{ mb: 0.25 }}>ขอบคุณที่ใช้บริการ</Box>
                  <Box>โปรดเก็บใบเสร็จไว้เป็นหลักฐาน</Box>
                </Box>

                <Box
                  sx={{ height: "10mm", "@media print": { height: "5mm" } }}
                />
              </Box>
            )}
          </DialogContent>

          <DialogActions
            sx={{
              p: 2,
              "@media print": {
                display: "none",
              },
            }}
          >
            <Button
              onClick={handleCloseReceipt}
              sx={{
                color: "#636e72",
                fontWeight: 600,
              }}
            >
              ปิด
            </Button>
            <Button
              variant="contained"
              startIcon={<Print />}
              onClick={handlePrint}
              sx={{
                background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                color: "white",
                fontWeight: 600,
                px: 3,
                "&:hover": {
                  background:
                    "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                },
              }}
            >
              ปริ้น
            </Button>
          </DialogActions>
        </Dialog>
        {/* Edit Order Dialog */}
        <Dialog
          open={editDialogOpen}
          onClose={handleCloseEdit}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: "1.5rem" } }}
        >
          <DialogTitle sx={{ background: "#f8f9fa", borderBottom: "1px solid #eee" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Edit color="primary" />
              <Typography variant="h6" fontWeight="bold">แก้ไขออเดอร์ #{editingOrder?.orderNumber}</Typography>
            </Box>
          </DialogTitle>
          <DialogContent sx={{ pt: 2 }}>
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" gutterBottom>เพิ่มรายการใหม่</Typography>
              <Box sx={{ display: "flex", gap: 1 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="เลือกเมนู"
                  value={selectedMenuItemId}
                  onChange={(e) => setSelectedMenuItemId(e.target.value)}
                  SelectProps={{ native: true }}
                >
                  <option value="">-- เลือกเมนู --</option>
                  {menuItems.map((item) => (
                    <option key={item.menu_item_id} value={item.menu_item_id}>
                      {item.menu_item_name} ({item.price}.-)
                    </option>
                  ))}
                </TextField>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={handleAddItem}
                  disabled={!selectedMenuItemId}
                >
                  เพิ่ม
                </Button>
              </Box>
            </Box>

            <Divider sx={{ mb: 2 }} />

            <Typography variant="subtitle2" gutterBottom>รายการปัจจุบัน</Typography>
            <List dense>
              {editingOrder?.items.map((item) => (
                <ListItem key={item.order_item_id} divider>
                  <ListItemText
                    primary={item.menu_item_name}
                    secondary={`x${item.quantity} | ${item.kitchen_status}`}
                  />
                  <ListItemSecondaryAction>
                    <IconButton edge="end" aria-label="delete" onClick={() => handleRemoveItem(item.order_item_id)}>
                      <Delete color="error" />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          </DialogContent>
          <DialogActions sx={{ p: 2, borderTop: "1px solid #eee" }}>
            <Button onClick={handleCloseEdit}>ปิด</Button>
          </DialogActions>
        </Dialog>

        {/* Payment Dialog */}
        <Dialog
          open={paymentDialogOpen}
          onClose={handleClosePayment}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: "1.5rem" } }}
        >
          <DialogTitle sx={{ background: "#e8f5e9", borderBottom: "1px solid #c8e6c9" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Payment color="success" />
              <Typography variant="h6" fontWeight="bold">ชำระเงิน #{paymentOrder?.orderNumber}</Typography>
            </Box>
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            <Box sx={{ textAlign: "center", mb: 4 }}>
              <Typography variant="body1" color="textSecondary">ยอดชำระทั้งหมด</Typography>
              <Typography variant="h3" color="primary" fontWeight="bold">
                {paymentOrder?.totalAmount?.toLocaleString() || "0.00"} ฿
              </Typography>
            </Box>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="รับเงินมา (บาท)"
                  variant="outlined"
                  type="number"
                  value={amountTendered}
                  onChange={handleAmountChange}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><AttachMoney /></InputAdornment>,
                    sx: { fontSize: "1.5rem" }
                  }}
                />
              </Grid>

              {changeAmount !== null && (
                <Grid size={{ xs: 12 }}>
                  <Alert severity={changeAmount < 0 ? "error" : "success"} icon={false} sx={{ justifyContent: "center" }}>
                    <Typography variant="h6" align="center">
                      {changeAmount < 0
                        ? `เงินไม่พอ: ${Math.abs(changeAmount).toLocaleString()} บาท`
                        : `เงินทอน: ${changeAmount.toLocaleString()} บาท`}
                    </Typography>
                  </Alert>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2, borderTop: "1px solid #eee" }}>
            <Button onClick={handleClosePayment} size="large">ยกเลิก</Button>
            <Button
              onClick={handleProcessPayment}
              variant="contained"
              color="success"
              size="large"
              disabled={!amountTendered || (changeAmount !== null && changeAmount < 0) || processingPayment}
              startIcon={processingPayment ? <CircularProgress size={20} /> : <Payment />}
            >
              {processingPayment ? "กำลังประมวลผล..." : "ยืนยันการชำระเงิน"}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default Orders;
