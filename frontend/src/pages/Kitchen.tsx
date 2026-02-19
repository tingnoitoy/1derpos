import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Alert,
  IconButton,
  Button,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  PlayArrow,
  CheckCircle,
  Refresh,
  Restaurant,
  LocalCafe,
  MenuBook,
  Close,
} from "@mui/icons-material";
import { useEffect, useState, useMemo, useCallback } from "react";
import {
  getKitchenOrders,
  startOrderItem,
  completeOrderItem,
} from "../services/apiService";
import type { KitchenOrderItem } from "../services/apiService";
import { useKitchenWebSocket } from "../hooks/useKitchenWebSocket";
import type { WebSocketStatus } from "../hooks/useKitchenWebSocket";

const Kitchen = () => {
  const [orders, setOrders] = useState<KitchenOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [processingItems, setProcessingItems] = useState<Set<string>>(
    new Set(),
  );
  const [wsStatus, setWsStatus] = useState<WebSocketStatus>("connecting");
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [recipeDialogOpen, setRecipeDialogOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<{
    name: string;
    recipe: string;
    ingredients?: Array<{
      name: string;
      quantity: number;
      unit: string;
    }>;
  } | null>(null);

  const fetchOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      }
      const data = await getKitchenOrders();
      setOrders(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch kitchen orders.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // WebSocket connection for real-time updates
  const { status: websocketStatus, clientId } = useKitchenWebSocket({
    onNewOrder: (data) => {
      console.log("🆕 New order received via WebSocket:", data);
      fetchOrders(false);
    },
    onOrderStarted: (data) => {
      console.log("▶️ Order started via WebSocket:", data);
      setOrders((prev) =>
        prev.map((order) =>
          order.order_item_id === data.order_item_id
            ? { ...order, kitchen_status: "preparing" as const }
            : order,
        ),
      );
    },
    onOrderCompleted: (data) => {
      console.log("✅ Order completed via WebSocket:", data);
      setOrders((prev) =>
        prev.filter((order) => order.order_item_id !== data.order_item_id),
      );
    },
    onOrderUpdated: (data) => {
      console.log("🔄 Order updated via WebSocket:", data);
      setOrders((prev) =>
        prev.map((order) =>
          order.order_item_id === data.order_item_id
            ? {
              ...order,
              kitchen_status: data.kitchen_status as
                | "pending"
                | "preparing"
                | "ready",
            }
            : order,
        ),
      );
    },
    onRefresh: () => {
      console.log("🔄 Refresh requested via WebSocket");
      fetchOrders(false);
    },
    autoReconnect: true,
    reconnectInterval: 3000,
    pingInterval: 30000,
  });

  // Update WebSocket status
  useEffect(() => {
    setWsStatus(websocketStatus);
  }, [websocketStatus]);

  // Initial fetch
  useEffect(() => {
    fetchOrders(false);
  }, [fetchOrders]);

  // Handle checkbox toggle
  const handleCheckboxToggle = (orderItemId: string) => {
    setCheckedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(orderItemId)) {
        newSet.delete(orderItemId);
      } else {
        newSet.add(orderItemId);
      }
      return newSet;
    });
  };

  // Handle opening recipe dialog
  const handleOpenRecipe = (
    name: string,
    recipe: string,
    ingredients?: Array<{ name: string; quantity: number; unit: string }>,
  ) => {
    setSelectedRecipe({ name, recipe, ingredients });
    setRecipeDialogOpen(true);
  };

  // Handle closing recipe dialog
  const handleCloseRecipe = () => {
    setRecipeDialogOpen(false);
    setSelectedRecipe(null);
  };

  // Handle starting an order item
  const handleStartOrder = async (orderItemId: string) => {
    if (processingItems.has(orderItemId)) return;

    setProcessingItems((prev) => new Set(prev).add(orderItemId));
    try {
      await startOrderItem(orderItemId);
      setOrders((prev) =>
        prev.map((order) =>
          order.order_item_id === orderItemId
            ? { ...order, kitchen_status: "preparing" as const }
            : order,
        ),
      );
    } catch (err) {
      console.error("Failed to start order:", err);
      setError(
        err instanceof Error ? err.message : "Failed to start order item.",
      );
    } finally {
      setProcessingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(orderItemId);
        return newSet;
      });
    }
  };

  // Handle completing an order item
  const handleCompleteOrder = async (orderItemId: string) => {
    if (processingItems.has(orderItemId)) return;

    setProcessingItems((prev) => new Set(prev).add(orderItemId));
    try {
      await completeOrderItem(orderItemId);
      setOrders((prev) =>
        prev.filter((order) => order.order_item_id !== orderItemId),
      );
      // Remove from checked items
      setCheckedItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(orderItemId);
        return newSet;
      });
    } catch (err) {
      console.error("Failed to complete order:", err);
      setError(
        err instanceof Error ? err.message : "Failed to complete order item.",
      );
    } finally {
      setProcessingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(orderItemId);
        return newSet;
      });
    }
  };

  // Group orders by order_number and table_name
  const groupedOrders = useMemo(() => {
    const groups = new Map<
      string,
      {
        orderNumber: string;
        tableName: string | null;
        items: KitchenOrderItem[];
      }
    >();

    orders.forEach((order) => {
      const key = `${order.order_number}-${order.table_name || "no-table"}`;
      if (!groups.has(key)) {
        groups.set(key, {
          orderNumber: order.order_number,
          tableName: order.table_name,
          items: [],
        });
      }
      groups.get(key)!.items.push(order);
    });

    return Array.from(groups.values());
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

  const getTimeColor = (minutes: number): "error" | "warning" | "success" => {
    if (minutes > 15) return "error";
    if (minutes > 10) return "warning";
    return "success";
  };

  const renderGroupCard = (
    group: {
      orderNumber: string;
      tableName: string | null;
      items: KitchenOrderItem[];
    },
  ) => {
    const { orderNumber, tableName, items } = group;
    const activeItems = items.filter(i => i.kitchen_status !== "ready");
    const allPending = activeItems.length > 0 && activeItems.every((i) => i.kitchen_status === "pending");
    const allPreparing = activeItems.length > 0 && activeItems.every((i) => i.kitchen_status === "preparing");
    const hasActiveItems = activeItems.length > 0;
    const oldestItem = items.reduce((oldest, item) =>
      item.minutes_since_ordered > oldest.minutes_since_ordered ? item : oldest,
    );

    return (
      <Card
        key={`${orderNumber}-${tableName}`}
        sx={{
          borderRadius: "1rem",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          transition: "all 0.3s ease",
          "&:hover": {
            transform: "translateY(-4px)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
          },
        }}
      >
        <CardContent sx={{ p: 3 }}>
          {/* Header */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                fontSize: "1.25rem",
              }}
            >
              {`Order #${orderNumber} ${tableName ? `(${tableName})` : ""}`}
            </Typography>
            <Chip
              label={
                !hasActiveItems
                  ? "เสร็จแล้ว"
                  : allPending
                    ? "รอทำ"
                    : allPreparing
                      ? "กำลังทำ"
                      : `${items.filter((i) => i.kitchen_status === "preparing").length}/${activeItems.length} กำลังทำ`
              }
              size="medium"
              sx={{
                ...getStatusChipColor(!hasActiveItems ? "ready" : allPreparing ? "preparing" : "pending"),
                fontWeight: 700,
                fontSize: "0.875rem",
                px: 2,
                py: 0.5,
              }}
            />
          </Box>

          {/* Items List */}
          <Box sx={{ mb: 2 }}>
            {items.map((item) => {
              const isChecked = checkedItems.has(item.order_item_id);
              const isPreparing = item.kitchen_status === "preparing";
              const isReady = item.kitchen_status === "ready";
              const isFood = ["อาหาร", "ขนม", "อาหารหลัก", "ขนมและของว่าง"].includes(item.category_name);

              return (
                <Box
                  key={item.order_item_id}
                  sx={{
                    mb: 2,
                    p: 2,
                    backgroundColor: isReady
                      ? "rgba(76, 175, 80, 0.05)"
                      : isPreparing
                        ? "rgba(33, 150, 243, 0.1)"
                        : "rgba(0, 0, 0, 0.03)",
                    borderRadius: "12px",
                    border: isReady
                      ? "1px dashed #4caf50"
                      : isPreparing
                        ? "2px solid #2196f3"
                        : "1px solid #e0e0e0",
                    opacity: isReady ? 0.7 : 1,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        flex: 1,
                      }}
                    >
                      {isFood ? (
                        <Restaurant
                          sx={{
                            mr: 1.5,
                            color: "#e67e22",
                            fontSize: "1.4rem",
                          }}
                        />
                      ) : (
                        <LocalCafe
                          sx={{
                            mr: 1.5,
                            color: "#3498db",
                            fontSize: "1.4rem",
                          }}
                        />
                      )}
                      <Typography
                        variant="body1"
                        sx={{
                          fontWeight: 600,
                          fontSize: "1rem",
                          textDecoration: (isChecked || isReady) ? "line-through" : "none",
                          color: (isChecked || isReady) ? "#9e9e9e" : "inherit",
                        }}
                      >
                        {item.menu_item_name}
                      </Typography>
                      {isReady && <CheckCircle sx={{ ml: 1, color: "#4caf50", fontSize: "1.2rem" }} />}
                      <Box
                        component="span"
                        sx={{
                          ml: 1,
                          fontWeight: 700,
                          color: isReady ? "#9e9e9e" : "#ff6b9d",
                          fontSize: "1rem",
                        }}
                      >
                        x{item.quantity}
                      </Box>
                    </Box>

                    {/* Recipe Button - แสดงเมื่อมีสูตร */}
                    {item.recipe && (
                      <IconButton
                        onClick={() =>
                          handleOpenRecipe(
                            item.menu_item_name,
                            item.recipe!,
                            item.ingredients,
                          )
                        }
                        sx={{
                          color: "#9d84b7",
                          backgroundColor: "rgba(157, 132, 183, 0.1)",
                          "&:hover": {
                            backgroundColor: "rgba(157, 132, 183, 0.2)",
                          },
                        }}
                        size="small"
                      >
                        <MenuBook />
                      </IconButton>
                    )}
                    {/* Ingredients Button - แสดงเมื่อมีส่วนผสม แต่ไม่มีสูตร (หรือแสดงทั้งคู่ก็ได้) */}
                    {!item.recipe && item.ingredients && item.ingredients.length > 0 && (
                      <IconButton
                        onClick={() =>
                          handleOpenRecipe(
                            item.menu_item_name,
                            "",
                            item.ingredients,
                          )
                        }
                        sx={{
                          color: "#9d84b7",
                          backgroundColor: "rgba(157, 132, 183, 0.1)",
                          "&:hover": {
                            backgroundColor: "rgba(157, 132, 183, 0.2)",
                          },
                        }}
                        size="small"
                      >
                        <MenuBook />
                      </IconButton>
                    )}

                    {/* Checkbox - แสดงเมื่อกำลังทำอยู่ */}
                    {isPreparing && (
                      <Checkbox
                        checked={isChecked}
                        onChange={() =>
                          handleCheckboxToggle(item.order_item_id)
                        }
                        sx={{
                          color: "#4caf50",
                          "&.Mui-checked": {
                            color: "#4caf50",
                          },
                        }}
                      />
                    )}
                  </Box>

                  {/* Temperature - แสดงสำหรับเครื่องดื่ม */}
                  {
                    item.modifiers?.temperature && (
                      <Box sx={{ mt: 1, ml: 4 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 600,
                            color: "#e67e22",
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                          }}
                        >
                          {item.modifiers.temperature === "hot" && "🔥 ร้อน"}
                          {item.modifiers.temperature === "cold" && "🧊 เย็น"}
                          {item.modifiers.temperature === "blended" && "🥤 ปั่น"}
                        </Typography>
                      </Box>
                    )
                  }

                  {/* Sweetness Level - แสดงสำหรับเครื่องดื่ม */}
                  {
                    item.modifiers?.sweetness !== undefined && (
                      <Box sx={{ mt: 0.5, ml: 4 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 600,
                            color: "#9d84b7",
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                          }}
                        >
                          🍯 ความหวาน: {item.modifiers.sweetness}%
                        </Typography>
                      </Box>
                    )
                  }

                  {/* Addons - แสดงท็อปปิ้ง */}
                  {
                    item.modifiers?.addons && item.modifiers.addons.length > 0 && (
                      <Box sx={{ mt: 0.5, ml: 4, display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                        {item.modifiers.addons.map((addon, index) => (
                          <Chip
                            key={index}
                            label={`+ ${addon}`}
                            size="small"
                            sx={{
                              height: 20,
                              fontSize: "0.7rem",
                              backgroundColor: "#e8f5e9",
                              color: "#2e7d32",
                              fontWeight: 600,
                              border: "1px solid #c8e6c9"
                            }}
                          />
                        ))}
                      </Box>
                    )
                  }

                  {/* Notes - แสดงสำหรับเครื่องดื่ม */}
                  {
                    item.modifiers?.notes && (
                      <Box sx={{ mt: 0.5, ml: 4 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            fontStyle: "italic",
                            color: "#3498db",
                            fontWeight: 500,
                          }}
                        >
                          💬 {item.modifiers.notes}
                        </Typography>
                      </Box>
                    )
                  }

                  {/* Special Instructions */}
                  {
                    item.special_instructions && (
                      <Box sx={{ mt: 0.5, ml: 4 }}>
                        <Typography
                          variant="caption"
                          sx={{
                            fontStyle: "italic",
                            color: "#e65100",
                            fontWeight: 500,
                          }}
                        >
                          📝 {item.special_instructions}
                        </Typography>
                      </Box>
                    )
                  }
                </Box>
              );
            })}
          </Box>

          {/* Time Info */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mt: 2,
              mb: 2,
            }}
          >
            <Typography variant="caption" sx={{ color: "#636e72" }}>
              {new Date(oldestItem.created_at).toLocaleTimeString("th-TH")}
            </Typography>
            <Typography
              variant="h6"
              color={getTimeColor(oldestItem.minutes_since_ordered)}
              sx={{ fontWeight: 700 }}
            >
              {Math.floor(oldestItem.minutes_since_ordered)} min
            </Typography>
          </Box>

          {/* Action Buttons */}
          <Box sx={{ display: "flex", gap: 2 }}>
            {allPending && (
              <Button
                variant="contained"
                fullWidth
                onClick={() => {
                  items.forEach((item) => handleStartOrder(item.order_item_id));
                }}
                disabled={items.some((item) =>
                  processingItems.has(item.order_item_id),
                )}
                startIcon={<PlayArrow />}
                sx={{
                  py: 1.5,
                  fontSize: "1rem",
                  fontWeight: 700,
                  borderRadius: "0.75rem",
                  backgroundColor: "#03a9f4",
                  "&:hover": {
                    backgroundColor: "#0288d1",
                  },
                }}
              >
                เริ่มทำทั้งหมด
              </Button>
            )}
            {allPreparing && (
              <>
                <Box sx={{ flex: 1, textAlign: "center", mb: 1 }}>
                  <Typography variant="caption" sx={{ color: "#757575" }}>
                    ✓ เช็ค{" "}
                    {
                      items.filter((i) => checkedItems.has(i.order_item_id))
                        .length
                    }
                    /{items.length} รายการ
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  fullWidth
                  onClick={() => {
                    activeItems.filter(i => i.kitchen_status === "preparing").forEach((item) =>
                      handleCompleteOrder(item.order_item_id),
                    );
                  }}
                  disabled={
                    !activeItems
                      .filter((item) => item.kitchen_status === "preparing")
                      .every((item) =>
                        checkedItems.has(item.order_item_id),
                      ) ||
                    activeItems.some((item) =>
                      processingItems.has(item.order_item_id),
                    )
                  }
                  startIcon={<CheckCircle />}
                  sx={{
                    py: 1.5,
                    fontSize: "1rem",
                    fontWeight: 700,
                    borderRadius: "0.75rem",
                    backgroundColor: "#4caf50",
                    "&:hover": {
                      backgroundColor: "#388e3c",
                    },
                    "&.Mui-disabled": {
                      backgroundColor: "#e0e0e0",
                      color: "#9e9e9e",
                    },
                  }}
                >
                  เสร็จแล้ว
                </Button>
              </>
            )}
            {hasActiveItems && !allPending && !allPreparing && (
              <>
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => {
                    activeItems
                      .filter((item) => item.kitchen_status === "pending")
                      .forEach((item) => handleStartOrder(item.order_item_id));
                  }}
                  disabled={activeItems.some((item) =>
                    processingItems.has(item.order_item_id),
                  )}
                  startIcon={<PlayArrow />}
                  sx={{
                    py: 1.5,
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    borderRadius: "0.75rem",
                  }}
                >
                  เริ่มที่เหลือ
                </Button>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#757575",
                      display: "block",
                      mb: 0.5,
                      textAlign: "center",
                    }}
                  >
                    ✓ เช็ค{" "}
                    {
                      activeItems.filter(
                        (i) =>
                          i.kitchen_status === "preparing" &&
                          checkedItems.has(i.order_item_id),
                      ).length
                    }
                    /
                    {
                      activeItems.filter((i) => i.kitchen_status === "preparing")
                        .length
                    }{" "}
                    ที่กำลังทำ
                  </Typography>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => {
                      activeItems
                        .filter((item) => item.kitchen_status === "preparing")
                        .forEach((item) =>
                          handleCompleteOrder(item.order_item_id),
                        );
                    }}
                    disabled={
                      !activeItems
                        .filter((item) => item.kitchen_status === "preparing")
                        .every((item) =>
                          checkedItems.has(item.order_item_id),
                        ) ||
                      activeItems.some((item) =>
                        processingItems.has(item.order_item_id),
                      )
                    }
                    startIcon={<CheckCircle />}
                    sx={{
                      py: 1.5,
                      fontSize: "0.9rem",
                      fontWeight: 600,
                      borderRadius: "0.75rem",
                      backgroundColor: "#4caf50",
                      "&:hover": {
                        backgroundColor: "#388e3c",
                      },
                      "&.Mui-disabled": {
                        backgroundColor: "#e0e0e0",
                        color: "#9e9e9e",
                      },
                    }}
                  >
                    เสร็จที่ทำอยู่
                  </Button>
                </Box>
              </>
            )}
          </Box>
        </CardContent>
      </Card >
    );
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
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 4,
          }}
        >
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              color: "#2d3436",
              fontSize: {
                xs: "1.8rem",
                sm: "2rem",
                md: "2.3rem",
                lg: "2.5rem",
              },
            }}
          >
            🍳 Kitchen Display System
          </Typography>
          <IconButton
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
            sx={{
              backgroundColor: "white",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              "&:hover": { backgroundColor: "#f5f5f5" },
            }}
          >
            <Refresh
              sx={{
                fontSize: "1.8rem",
                animation: refreshing ? "spin 1s linear infinite" : "none",
                "@keyframes spin": {
                  "0%": { transform: "rotate(0deg)" },
                  "100%": { transform: "rotate(360deg)" },
                },
              }}
            />
          </IconButton>
        </Box>

        {/* Summary Chips */}
        <Box sx={{ display: "flex", gap: 2, mb: 4, flexWrap: "wrap" }}>
          <Chip
            label={`รายการทั้งหมด: ${orders.length}`}
            sx={{ fontSize: "1rem", fontWeight: 600, py: 2.5, px: 1 }}
          />
          <Chip
            label={`รอทำ: ${orders.filter((o) => o.kitchen_status === "pending").length}`}
            color="warning"
            sx={{ fontSize: "1rem", fontWeight: 600, py: 2.5, px: 1 }}
          />
          <Chip
            label={`กำลังทำ: ${orders.filter((o) => o.kitchen_status === "preparing").length}`}
            color="info"
            sx={{ fontSize: "1rem", fontWeight: 600, py: 2.5, px: 1 }}
          />
          {/* WebSocket Status */}
          <Chip
            icon={
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  backgroundColor:
                    wsStatus === "connected" ? "#4caf50" : "#f44336",
                  animation:
                    wsStatus === "connected" ? "pulse 2s infinite" : "none",
                  "@keyframes pulse": {
                    "0%": { opacity: 1 },
                    "50%": { opacity: 0.5 },
                    "100%": { opacity: 1 },
                  },
                }}
              />
            }
            label={
              wsStatus === "connected"
                ? `Connected ${clientId ? `(${clientId.slice(0, 8)})` : ""}`
                : wsStatus === "connecting"
                  ? "Connecting..."
                  : "Disconnected"
            }
            color={wsStatus === "connected" ? "success" : "default"}
            sx={{
              fontSize: "0.875rem",
              fontWeight: 600,
              py: 2.5,
              px: 1,
            }}
          />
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

        {!loading && !error && (
          <Box>
            {/* Unified Orders Section */}
            {groupedOrders.length > 0 && (
              <Box>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2, 1fr)",
                      lg: "repeat(3, 1fr)",
                    },
                    gap: 3,
                  }}
                >
                  {groupedOrders.map((group) => renderGroupCard(group))}
                </Box>
              </Box>
            )}

            {/* Empty State */}
            {orders.length === 0 && (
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
                  ✨ ไม่มีรายการอาหารที่ต้องทำ
                </Typography>
                <Typography variant="body1" sx={{ color: "#bdbdbd" }}>
                  เมื่อมีออเดอร์เข้ามาจะแสดงที่นี่
                </Typography>
              </Box>
            )}
          </Box>
        )}

        {/* Recipe Dialog */}
        <Dialog
          open={recipeDialogOpen}
          onClose={handleCloseRecipe}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: "1.5rem",
              background: "linear-gradient(135deg, #fff9f0 0%, #ffe8f5 100%)",
            },
          }}
        >
          <DialogTitle
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              color: "white",
              fontWeight: 700,
              fontSize: "1.5rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <MenuBook />
              <span>สูตร: {selectedRecipe?.name}</span>
            </Box>
            <IconButton
              onClick={handleCloseRecipe}
              sx={{
                color: "white",
                "&:hover": {
                  backgroundColor: "rgba(255, 255, 255, 0.2)",
                },
              }}
            >
              <Close />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ mt: 3, p: 3 }}>
            <Box
              sx={{
                backgroundColor: "white",
                borderRadius: "1rem",
                p: 3,
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
              }}
            >
              <Typography
                variant="body1"
                sx={{
                  whiteSpace: "pre-line",
                  lineHeight: 1.8,
                  fontSize: "1rem",
                  color: "#2d3436",
                }}
              >
                {selectedRecipe?.recipe || "ไม่มีวิธีทำ"}
              </Typography>
            </Box>

            {selectedRecipe?.ingredients && selectedRecipe.ingredients.length > 0 && (
              <Box
                sx={{
                  backgroundColor: "white",
                  borderRadius: "1rem",
                  p: 3,
                  mt: 2,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                }}
              >
                <Typography variant="h6" sx={{ mb: 1, fontWeight: 600, color: "#2d3436" }}>
                  ส่วนผสม:
                </Typography>
                {selectedRecipe.ingredients.map((ing, index) => (
                  <Box key={index} sx={{ display: "flex", justifyContent: "space-between", mb: 0.5, borderBottom: "1px dashed #eee", pb: 0.5 }}>
                    <Typography variant="body1" sx={{ color: "#555" }}>{ing.name}</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600, color: "#2d3436" }}>
                      {ing.quantity} {ing.unit}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 0 }}>
            <Button
              onClick={handleCloseRecipe}
              variant="contained"
              sx={{
                background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                color: "white",
                fontWeight: 600,
                px: 4,
                py: 1,
                borderRadius: "2rem",
                textTransform: "none",
                "&:hover": {
                  background:
                    "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                },
              }}
            >
              ปิด
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default Kitchen;
