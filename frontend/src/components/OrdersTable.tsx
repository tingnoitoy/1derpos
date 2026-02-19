
import {
    Box,
    Typography,
    Chip,
    CircularProgress,
    Alert,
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
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Tooltip,
    Divider,
    RadioGroup,
    FormControlLabel,
    Radio,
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
} from "../services/apiService";
import type {
    KitchenOrderItem,
    OrderDetails,
    AvailableMenuItem,
} from "../services/apiService";
import {
    Receipt,
    Restaurant,
    LocalCafe,
    TableBar,
    Print,
    Close,
    Edit,
    Payment,
    Add,
    Delete,
    AttachMoney,
    QrCodeScanner,
    Percent,
} from "@mui/icons-material";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";

interface GroupedOrder {
    orderNumber: string;
    orderId: string;
    tableName: string | null;
    items: KitchenOrderItem[];
    createdAt: string;
    oldestMinutes: number;
    hasFood: boolean;
    hasDrink: boolean;
    hasIceCream: boolean;
    totalAmount?: number;
    status?: string;
}

interface OrdersTableProps {
    onEditOrder?: (order: GroupedOrder) => void;
}

const OrdersTable = ({ onEditOrder }: OrdersTableProps) => {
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
    const [paymentMethod, setPaymentMethod] = useState<"cash" | "qr">("cash");
    const [discount, setDiscount] = useState<string>("");
    const [discountType, setDiscountType] = useState<"amount" | "percent">("amount");

    // Date Filtering State
    const [period, setPeriod] = useState("today");
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

    const calculateDiscountAmount = (val: string, type: "amount" | "percent", subtotal: number) => {
        const numVal = parseFloat(val) || 0;
        if (type === "amount") return numVal;
        return (subtotal * numVal) / 100;
    };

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
                        const diff = now.getDate() - day + (day === 0 ? -6 : 1);
                        startOfWeek.setDate(diff);
                        fetchStart = startOfWeek.toISOString().split('T')[0];
                    } else if (period === "month") {
                        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                        fetchStart = startOfMonth.toISOString().split('T')[0];
                    }
                }

                const data = await getAllOrderItems(fetchStart, fetchEnd);
                if (Array.isArray(data)) {
                    setOrders(data);
                } else {
                    console.error("Fetched data is not an array:", data);
                    setOrders([]);
                }
                setError("");
            } catch (err) {
                console.error("Error fetching orders:", err);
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
            const response = await fetch("http://onederlandpos.local:5555/print", {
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

    const groupedOrders = useMemo(() => {
        if (!orders || !Array.isArray(orders)) return [];

        try {
            const grouped = orders.reduce((acc, item) => {
                const key = item.order_number;
                if (!acc[key]) {
                    acc[key] = [];
                }
                acc[key].push(item);
                return acc;
            }, {} as Record<string, KitchenOrderItem[]>);

            return Object.entries(grouped)
                .map(([orderNumber, items]): GroupedOrder | null => {
                    if (!items || items.length === 0) return null;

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
                    const hasIceCream = items.some((item) =>
                        item.category_name === "ไอศกรีม"
                    );

                    return {
                        orderNumber,
                        orderId: items[0].order_id,
                        tableName: items[0].table_name,
                        items,
                        createdAt: oldestItem.created_at,
                        oldestMinutes: oldestItem.minutes_since_ordered,
                        hasFood,
                        hasDrink,
                        hasIceCream,
                        totalAmount: items[0].total_amount,
                        status: items[0].order_status || (items.every(i => i.kitchen_status === 'ready') ? 'ready' : 'pending')
                    };
                })
                .filter((item): item is GroupedOrder => item !== null)
                .sort(
                    (a, b) =>
                        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() // Sort by newest first
                );
        } catch (e) {
            console.error("Error grouping orders:", e);
            return [];
        }
    }, [orders]);

    const getTimeColor = (minutes: number) => {
        if (minutes > 15) return "#ef5350";
        if (minutes > 10) return "#ff9800";
        return "#66bb6a";
    };

    const handleOpenEdit = async (order: GroupedOrder) => {
        if (onEditOrder) {
            onEditOrder(order);
            return;
        }

        // Fallback to local dialog if onEditOrder is not provided (though we plan to always provide it)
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
            const data = await getAllOrderItems();
            setOrders(data);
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
        setDiscount("");
        setDiscountType("amount");
        setPaymentMethod("cash");

        try {
            const details = await getOrderDetails(order.orderNumber);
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

    // Auto-fill amount when QR is selected
    useEffect(() => {
        if (paymentMethod === "qr" && paymentOrder?.totalAmount !== undefined) {
            const discountAmount = calculateDiscountAmount(discount, discountType, paymentOrder.totalAmount);
            const total = (paymentOrder.totalAmount - discountAmount).toString();
            setAmountTendered(total);
            setChangeAmount(0);
        } else if (paymentMethod === "cash") {
            setAmountTendered("");
            setChangeAmount(null);
        }
    }, [paymentMethod, paymentOrder, discount, discountType]);

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setAmountTendered(val);
        if (paymentOrder?.totalAmount && val) {
            const tendered = parseFloat(val);
            const discountAmount = calculateDiscountAmount(discount, discountType, paymentOrder.totalAmount);
            const finalTotal = paymentOrder.totalAmount - discountAmount;

            if (!isNaN(tendered)) {
                setChangeAmount(tendered - finalTotal);
            } else {
                setChangeAmount(null);
            }
        } else {
            setChangeAmount(null);
        }
    };

    const handleProcessPayment = async () => {
        if (!paymentOrder) return;

        const discountAmount = calculateDiscountAmount(discount, discountType, paymentOrder.totalAmount || 0);
        const finalTotal = (paymentOrder.totalAmount || 0) - discountAmount;

        // For QR, we use the exact total amount (after discount). For Cash, we use the tendered amount.

        const amountToPay = paymentMethod === "qr"
            ? finalTotal
            : parseFloat(amountTendered);

        if (paymentMethod === "cash" && !amountTendered) return;

        setProcessingPayment(true);
        try {
            const result = await processPayment(paymentOrder.orderId, {
                paymentMethod: paymentMethod,
                amountTendered: amountToPay || 0,
                discount: discountAmount
            });
            alert(`ชำระเงินสำเร็จ! เงินทอน: ${result.change.toLocaleString()} บาท`);
            handleClosePayment();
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
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            {/* Filter Bar */}
            <Box sx={{ mb: 2, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: "#2d3436" }}>
                    รายการออเดอร์ ({period === "today" ? "วันนี้" : period === "week" ? "สัปดาห์นี้" : period === "month" ? "เดือนนี้" : "ช่วงที่กำหนด"})
                </Typography>
                <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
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
                    <FormControl sx={{ minWidth: 150 }} size="small">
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
                <Box sx={{ textAlign: "center", py: 8 }}>
                    <Typography variant="h5" sx={{ color: "#9e9e9e", mb: 2, fontWeight: 700 }}>
                        ✨ ไม่มีออเดอร์
                    </Typography>
                    <Typography variant="body1" sx={{ color: "#bdbdbd" }}>
                        เมื่อมีออเดอร์เข้ามาจะแสดงที่นี่
                    </Typography>
                </Box>
            )}

            {!loading && !error && groupedOrders.length > 0 && (
                <TableContainer component={Paper} elevation={0} sx={{ borderRadius: "1rem", border: "1px solid #eee", flexGrow: 1, overflow: "auto" }}>
                    <Table stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 700, bgcolor: "#f8f9fa" }}>Order #</TableCell>
                                <TableCell sx={{ fontWeight: 700, bgcolor: "#f8f9fa" }}>โต๊ะ</TableCell>
                                <TableCell sx={{ fontWeight: 700, bgcolor: "#f8f9fa" }}>เวลา</TableCell>
                                <TableCell sx={{ fontWeight: 700, bgcolor: "#f8f9fa" }}>รายการ</TableCell>
                                <TableCell sx={{ fontWeight: 700, bgcolor: "#f8f9fa" }}>ราคารวม</TableCell>
                                <TableCell sx={{ fontWeight: 700, bgcolor: "#f8f9fa" }}>สถานะ</TableCell>
                                <TableCell sx={{ fontWeight: 700, bgcolor: "#f8f9fa", textAlign: "right" }}>จัดการ</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {groupedOrders.map((order) => (
                                <TableRow key={order.orderNumber} hover>
                                    <TableCell>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                            <Receipt sx={{ color: "#ff6b9d", fontSize: "1.2rem" }} />
                                            <Typography fontWeight={600}>#{order.orderNumber}</Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        {order.tableName ? (
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                                <TableBar sx={{ fontSize: "1rem", color: "#636e72" }} />
                                                <Typography variant="body2">{order.tableName}</Typography>
                                            </Box>
                                        ) : "-"}
                                    </TableCell>
                                    <TableCell>
                                        <Box>
                                            <Typography variant="body2" fontWeight={600}>
                                                {new Date(order.createdAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: getTimeColor(order.oldestMinutes), fontWeight: 600 }}>
                                                {Math.floor(order.oldestMinutes)} นาที
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        <Tooltip title={
                                            <Box sx={{ p: 0.5 }}>
                                                {order.items.map((item, idx) => (
                                                    <Box key={idx} sx={{ mb: idx === order.items.length - 1 ? 0 : 1 }}>
                                                        <Typography variant="caption" fontWeight="bold" sx={{ display: "block" }}>
                                                            {item.menu_item_name} x{item.quantity}
                                                        </Typography>
                                                        {item.modifiers && (
                                                            <Box sx={{ pl: 1 }}>
                                                                {item.modifiers.temperature && (
                                                                    <Typography variant="caption" sx={{ display: "block", fontSize: "0.7rem", opacity: 0.8 }}>
                                                                        • {item.modifiers.temperature === "hot" ? "ร้อน" : item.modifiers.temperature === "cold" ? "เย็น" : "ปั่น"}
                                                                    </Typography>
                                                                )}
                                                                {item.modifiers.sweetness !== undefined && (
                                                                    <Typography variant="caption" sx={{ display: "block", fontSize: "0.7rem", opacity: 0.8 }}>
                                                                        • หวาน {item.modifiers.sweetness}%
                                                                    </Typography>
                                                                )}
                                                                {Array.isArray(item.modifiers.addons) && item.modifiers.addons.map((addon, i) => (
                                                                    <Typography key={i} variant="caption" sx={{ display: "block", fontSize: "0.7rem", color: "#81ecec" }}>
                                                                        + {addon}
                                                                    </Typography>
                                                                ))}
                                                                {item.modifiers.notes && (
                                                                    <Typography variant="caption" sx={{ display: "block", fontSize: "0.7rem", fontStyle: "italic", opacity: 0.7 }}>
                                                                        * {item.modifiers.notes}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        )}
                                                    </Box>
                                                ))}
                                            </Box>
                                        }>
                                            <Box>
                                                <Typography variant="body2" fontWeight={600}>
                                                    {order.items.reduce((sum, item) => sum + item.quantity, 0)} ชิ้น
                                                </Typography>
                                                <Box sx={{ display: "flex", gap: 0.5, mt: 0.5 }}>
                                                    {order.hasFood && <Restaurant sx={{ fontSize: "0.8rem", color: "#e67e22" }} />}
                                                    {order.hasDrink && <LocalCafe sx={{ fontSize: "0.8rem", color: "#3498db" }} />}
                                                    {order.hasIceCream && <Box component="span" sx={{ fontSize: "0.8rem" }}>🍦</Box>}
                                                </Box>
                                            </Box>
                                        </Tooltip>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2" fontWeight={700} color="primary">
                                            ฿{order.totalAmount?.toLocaleString() || "0"}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={order.status === "PAID" ? "สำเร็จ" : (order.status === "READY" || order.status === "ready" ? "ทำเสร็จแล้ว" : "กำลังทำ")}
                                            size="small"
                                            color={order.status === "PAID" ? "success" : (order.status === "READY" || order.status === "ready" ? "info" : "warning")}
                                            sx={{ fontWeight: 600 }}
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                                            <Tooltip title={order.status === "PAID" ? "ไม่สามารถแก้ไขออเดอร์ที่ชำระเงินแล้ว" : "แก้ไข"}>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleOpenEdit(order)}
                                                        disabled={order.status === "PAID"}
                                                        sx={{ color: "#3498db", bgcolor: "rgba(52, 152, 219, 0.1)" }}
                                                    >
                                                        <Edit fontSize="small" />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>
                                            <Tooltip title={order.status === "PAID" ? "ชำระเงินเรียบร้อยแล้ว" : "ชำระเงิน"}>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleOpenPayment(order)}
                                                        disabled={order.status === "PAID"}
                                                        sx={{ color: "#27ae60", bgcolor: "rgba(39, 174, 96, 0.1)" }}
                                                    >
                                                        <Payment fontSize="small" />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>
                                            <Tooltip title="พิมพ์ใบเสร็จ">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handlePrintReceipt(order.orderNumber)}
                                                    disabled={loadingReceipt}
                                                    sx={{ color: "#9d84b7", bgcolor: "rgba(157, 132, 183, 0.1)" }}
                                                >
                                                    {loadingReceipt ? <CircularProgress size={20} /> : <Print fontSize="small" />}
                                                </IconButton>
                                            </Tooltip>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* Receipt Dialog */}
            <Dialog
                open={receiptDialogOpen}
                onClose={handleCloseReceipt}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: "1.5rem" } }}
            >
                <DialogTitle sx={{ background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)", color: "white", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Receipt />
                        <Typography variant="h6" fontWeight={700}>ใบเสร็จรับเงิน</Typography>
                    </Box>
                    <IconButton onClick={handleCloseReceipt} sx={{ color: "white" }}><Close /></IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: 0 }}>
                    {selectedOrder && (
                        <Box sx={{ p: 2, fontFamily: "monospace", fontSize: "12px" }}>
                            <Typography align="center" fontWeight="bold">1derland</Typography>
                            <Divider sx={{ my: 1, borderStyle: "dashed" }} />
                            <Typography>Order: {selectedOrder.order_number}</Typography>
                            <Typography>Date: {new Date(selectedOrder.created_at).toLocaleString()}</Typography>
                            <Divider sx={{ my: 1, borderStyle: "dashed" }} />
                            {selectedOrder.items.map((item, idx) => {
                                // Safe accessor for modifiers
                                const mods = item.modifiers || {};
                                return (
                                    <Box key={idx} sx={{ mb: 1 }}>
                                        <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                                            <Typography variant="body2">{item.menu_item_name} x{item.quantity}</Typography>
                                            <Typography variant="body2">{item.subtotal.toFixed(2)}</Typography>
                                        </Box>
                                        {/* Modifiers */}
                                        <Box sx={{ pl: 2, fontSize: "11px", color: "text.secondary" }}>
                                            {mods.temperature && (
                                                <Typography variant="inherit" sx={{ display: "block" }}>
                                                    - {mods.temperature === "hot" ? "ร้อน" : mods.temperature === "cold" ? "เย็น" : "ปั่น"}
                                                </Typography>
                                            )}
                                            {mods.sweetness !== undefined && (
                                                <Typography variant="inherit" sx={{ display: "block" }}>
                                                    - หวาน {mods.sweetness}%
                                                </Typography>
                                            )}
                                            {Array.isArray(mods.addons) && mods.addons.length > 0 && mods.addons.map((addon: string, i: number) => (
                                                <Typography key={i} variant="inherit" sx={{ display: "block" }}>
                                                    - {addon}
                                                </Typography>
                                            ))}
                                            {mods.notes && (
                                                <Typography variant="inherit" sx={{ display: "block", fontStyle: "italic" }}>
                                                    ** {mods.notes}
                                                </Typography>
                                            )}
                                        </Box>
                                    </Box>
                                );
                            })}
                            <Divider sx={{ my: 1, borderStyle: "dashed" }} />
                            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                                <Typography variant="body2">Payment Method</Typography>
                                <Typography variant="body2">
                                    {selectedOrder.payment_method === 'qr_promptpay' ? 'QR Scan' : (selectedOrder.payment_method === 'cash' ? 'Cash' : '-')}
                                </Typography>
                            </Box>
                            {selectedOrder.payment_method === 'cash' && (
                                <>
                                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                                        <Typography variant="body2">Cash</Typography>
                                        <Typography variant="body2">{selectedOrder.amount_paid?.toFixed(2)}</Typography>
                                    </Box>
                                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                                        <Typography variant="body2">Change</Typography>
                                        <Typography variant="body2">{selectedOrder.change_amount?.toFixed(2)}</Typography>
                                    </Box>
                                </>
                            )}
                            <Divider sx={{ my: 1, borderStyle: "dashed" }} />
                            <Box sx={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                                <Typography>Total</Typography>
                                <Typography>{selectedOrder.final_total.toFixed(2)}</Typography>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={handleCloseReceipt}>ปิด</Button>
                    <Button variant="contained" onClick={handlePrint} startIcon={<Print />}>พิมพ์</Button>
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
                                <option value="">
                                    {loadingMenu ? "กำลังโหลดเมนู..." : "-- เลือกเมนู --"}
                                </option>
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
                        <Typography variant="body1" color="textSecondary">ยอดรวม (Subtotal)</Typography>
                        <Typography variant="h5" color="textSecondary" fontWeight="bold">
                            {paymentOrder?.totalAmount?.toLocaleString() || "0.00"} ฿
                        </Typography>

                        {(parseFloat(discount) > 0) && (
                            <>
                                <Typography variant="body1" color="error" sx={{ mt: 1 }}>
                                    ส่วนลด ({discountType === 'percent' ? `${discount}%` : 'บาท'})
                                </Typography>
                                <Typography variant="h5" color="error" fontWeight="bold">
                                    -{calculateDiscountAmount(discount, discountType, paymentOrder?.totalAmount || 0).toLocaleString()} ฿
                                </Typography>
                            </>
                        )}

                        <Typography variant="body1" color="textSecondary" sx={{ mt: 2 }}>ยอดสุทธิ (Net Total)</Typography>
                        <Typography variant="h3" color="primary" fontWeight="bold">
                            {((paymentOrder?.totalAmount || 0) - calculateDiscountAmount(discount, discountType, paymentOrder?.totalAmount || 0)).toLocaleString()} ฿
                        </Typography>

                    </Box>

                    <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                        <RadioGroup
                            row
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as "cash" | "qr")}
                        >
                            <FormControlLabel
                                value="cash"
                                control={<Radio />}
                                label={
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                        <AttachMoney fontSize="small" /> เงินสด
                                    </Box>
                                }
                            />
                            <FormControlLabel
                                value="qr"
                                control={<Radio />}
                                label={
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                        <QrCodeScanner fontSize="small" /> สแกน QR
                                    </Box>
                                }
                            />
                        </RadioGroup>
                    </Box>

                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12 }}>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <TextField
                                    fullWidth
                                    label={`ส่วนลด (${discountType === "percent" ? "%" : "บาท"})`}
                                    variant="outlined"
                                    type="number"
                                    value={discount}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        // Validate max 100 if percent
                                        if (discountType === "percent" && parseFloat(val) > 100) return;
                                        setDiscount(val);
                                    }}
                                    InputProps={{
                                        startAdornment: <InputAdornment position="start">
                                            {discountType === "amount" ? <AttachMoney color="error" /> : <Percent color="error" />}
                                        </InputAdornment>,
                                    }}
                                />
                                <ToggleButtonGroup
                                    value={discountType}
                                    exclusive
                                    onChange={(_, newType) => {
                                        if (newType) {
                                            setDiscountType(newType);
                                            setDiscount("");
                                        }
                                    }}
                                    size="small"
                                >
                                    <ToggleButton value="amount">
                                        <AttachMoney />
                                    </ToggleButton>
                                    <ToggleButton value="percent">
                                        <Percent />
                                    </ToggleButton>
                                </ToggleButtonGroup>
                            </Box>
                        </Grid>
                        {paymentMethod === "cash" && (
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
                        )}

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
                        disabled={
                            processingPayment ||
                            (paymentMethod === "cash" && (!amountTendered || (changeAmount !== null && changeAmount < 0)))
                        }
                        startIcon={processingPayment ? <CircularProgress size={20} /> : <Payment />}
                    >
                        {processingPayment ? "กำลังประมวลผล..." : "ยืนยันการชำระเงิน"}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box >
    );
};

export default OrdersTable;
