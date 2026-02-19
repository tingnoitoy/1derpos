import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  CardMedia,
  Button,
  Paper,
  IconButton,
  Chip,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  CircularProgress,
  Alert,
  Tab,
  Tabs,
} from "@mui/material";
import {
  Add,
  Remove,
  Delete,
  ShoppingCart,
  Search,
  Home,
  ListAlt,
  Close,
} from "@mui/icons-material";
import OrdersTable from "../components/OrdersTable";
import {
  createOrder,
  getAvailableMenu,
  getTables,
  addItemsToOrder,
  removeOrderItem,
  updateOrderItem,
  updateOrderBasicInfo,
  getAllCategories,
  getAllAddons,
} from "../services/apiService";
import type { CreateOrderPayload, KitchenOrderItem, Table, MenuAddon } from "../services/apiService";
import { useAuth } from "../context/AuthContext";
import PlayArea from "./PlayArea";

// Removed hardcoded AVAILABLE_ADDONS

interface CartItem {
  cartItemId: string;
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  category: string;
  emoji: string;
  sweetness?: number;
  notes?: string;
  temperature?: "hot" | "cold" | "blended";
  addons?: string[];
  originalOrderItemId?: string;
}

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  emoji: string;
}

const POS = () => {
  useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ทั้งหมด");
  const [drinkDialogOpen, setDrinkDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sweetness, setSweetness] = useState(50);
  const [notes, setNotes] = useState("");
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [temperature, setTemperature] = useState<"hot" | "cold" | "blended">("cold");
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const diningOption = selectedTable ? "dine-in" : "takeaway";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any | null>(null);
  const [orderListOpen, setOrderListOpen] = useState(false);
  const [editingCartItemId, setEditingCartItemId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [availableAddons, setAvailableAddons] = useState<MenuAddon[]>([]);

  const handleUpdateOrder = async () => {
    if (!editingOrder) return;
    setIsSubmitting(true);
    try {
      const addedItems = cart.filter((item: any) => !item.originalOrderItemId);
      const currentCartIds = new Set(cart.map((item: any) => item.originalOrderItemId).filter(Boolean));
      const removedItemIds = editingOrder.items
        .filter((item: KitchenOrderItem) => !currentCartIds.has(item.order_item_id))
        .map((item: KitchenOrderItem) => item.order_item_id);

      const modifiedItems = cart.filter((item: any) => {
        if (!item.originalOrderItemId) return false;
        const originalItem = editingOrder.items.find((oi: any) => oi.order_item_id === item.originalOrderItemId);
        if (!originalItem) return false;

        const quantityChanged = originalItem.quantity !== item.quantity;

        // Deep compare modifiers
        const modifiersChanged = JSON.stringify({
          sweetness: originalItem.modifiers?.sweetness,
          notes: originalItem.modifiers?.notes,
          temperature: originalItem.modifiers?.temperature,
          addons: originalItem.modifiers?.addons
        }) !== JSON.stringify({
          sweetness: item.sweetness,
          notes: item.notes,
          temperature: item.temperature,
          addons: item.addons
        });

        return quantityChanged || modifiersChanged;
      });

      if (addedItems.length > 0) {
        await addItemsToOrder(editingOrder.orderId, addedItems.map(item => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          modifiers: {
            sweetness: item.sweetness,
            notes: item.notes,
            temperature: item.temperature,
            addons: item.addons
          }
        })));
      }

      if (removedItemIds.length > 0) {
        for (const itemId of removedItemIds) {
          await removeOrderItem(editingOrder.orderId, itemId);
        }
      }

      if (modifiedItems.length > 0) {
        for (const item of modifiedItems) {
          await updateOrderItem(editingOrder.orderId, item.originalOrderItemId!, item.quantity, {
            sweetness: item.sweetness,
            notes: item.notes,
            temperature: item.temperature,
            addons: item.addons
          });
        }
      }

      // 4. Update order basic info (table, notes) if changed
      const tableIdChanged = (editingOrder.items[0]?.table_id || null) !== (selectedTable?.id || null);
      if (tableIdChanged) {
        await updateOrderBasicInfo(editingOrder.orderId, { table_id: selectedTable?.id });
      }

      alert("✅ อัปเดตออเดอร์สำเร็จ!");
      setEditingOrder(null);
      setCart([]);
    } catch (err) {
      console.error("Failed to update order:", err);
      alert("เกิดข้อผิดพลาดในการอัปเดตออเดอร์");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingOrder(null);
    setCart([]);
  };

  const handleEditFromList = (order: any) => {
    setEditingOrder(order);
    setCart(order.items.map((item: any) => ({
      cartItemId: `${item.menu_item_id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      id: item.menu_item_id,
      name: item.menu_item_name,
      price: item.base_price || item.unit_price || 0,
      quantity: item.quantity,
      image: item.image_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
      category: item.category_name,
      emoji: "",
      sweetness: item.modifiers?.sweetness,
      notes: item.modifiers?.notes,
      temperature: item.modifiers?.temperature,
      addons: item.modifiers?.addons,
      originalOrderItemId: item.order_item_id
    })));

    // Set table
    const tableId = order.items[0]?.table_id;
    if (tableId) {
      const table = tables.find(t => t.id === tableId);
      setSelectedTable(table || null);
    } else {
      setSelectedTable(null);
    }

    setOrderListOpen(false);
  };

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        setLoading(true);
        const menuItems = await getAvailableMenu();
        const categoryMapping: { [key: string]: string } = {
          เครื่องดื่มร้อน: "เครื่องดื่ม",
          เครื่องดื่มเย็น: "เครื่องดื่ม",
          ขนมและของว่าง: "ขนม",
          อาหารหลัก: "อาหาร",
        };
        const mappedProducts = menuItems.map((item) => ({
          id: item.menu_item_id,
          name: item.menu_item_name,
          price: parseFloat(item.price),
          image: item.image_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
          category: categoryMapping[item.category_name] || item.category_name,
          emoji: "",
        }));
        setProducts(mappedProducts);
      } catch {
        setError("ไม่สามารถโหลดรายการเมนูได้");
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, []);

  useEffect(() => {
    const fetchTables = async () => {
      try {
        const data = await getTables();
        setTables(data);
      } catch (err) {
        console.error("Failed to load tables:", err);
      }
    };
    fetchTables();
  }, []);

  useEffect(() => {
    const fetchAddons = async () => {
      try {
        const data = await getAllAddons(true);
        setAvailableAddons(data);
      } catch (err) {
        console.error("Failed to load addons:", err);
      }
    };
    fetchAddons();
  }, []);

  const [categories, setCategories] = useState<{ name: string; icon: string; color: string }[]>([
    { name: "ทั้งหมด", icon: "🌟", color: "#ff6b9d" }
  ]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const fetchedCategories = await getAllCategories();
        // Define default styles or specific mappings if you want to keep some specific icons
        const categoryStyles: { [key: string]: { icon: string; color: string } } = {
          "เครื่องดื่ม": { icon: "🥤", color: "#74b9ff" },
          "อาหาร": { icon: "🍕", color: "#ffd93d" },
          "ขนม": { icon: "🍰", color: "#ffb5e8" },
          "ไอศกรีม": { icon: "🍦", color: "#81ecec" }
        };

        const formattedCategories = fetchedCategories.map(cat => ({
          name: cat.name,
          icon: categoryStyles[cat.name]?.icon || "🍽️",
          color: categoryStyles[cat.name]?.color || "#a29bfe"
        }));

        setCategories([
          { name: "ทั้งหมด", icon: "�", color: "#ff6b9d" },
          ...formattedCategories
        ]);
      } catch (err) {
        console.error("Failed to load categories:", err);
      }
    };
    fetchCategories();
  }, []);

  const filteredProducts = products.filter(
    (product) =>
      (selectedCategory === "ทั้งหมด" || product.category === selectedCategory) &&
      product.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleAddToCart = (product: Product) => {
    if (product.category === "เครื่องดื่ม" || product.category === "ไอศกรีม") {
      setSelectedProduct(product);
      setSweetness(50);
      setNotes("");
      setTemperature(product.category === "เครื่องดื่ม" ? "cold" : undefined as any);
      setSelectedAddons([]);
      setEditingCartItemId(null);
      setDrinkDialogOpen(true);
    } else {
      addToCart(product);
    }
  };

  const handleEditCartItem = (item: CartItem) => {
    if (item.category === "เครื่องดื่ม" || item.category === "ไอศกรีม") {
      setSelectedProduct({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        category: item.category,
        emoji: item.emoji
      });
      setSweetness(item.sweetness ?? 50);
      setNotes(item.notes ?? "");
      setTemperature(item.temperature ?? (item.category === "เครื่องดื่ม" ? "cold" : undefined as any));
      setSelectedAddons(item.addons ?? []);
      setEditingCartItemId(item.cartItemId);
      setDrinkDialogOpen(true);
    }
  };

  const getTemperaturePrice = (temp?: "hot" | "cold" | "blended") => {
    if (!temp) return 0;
    switch (temp) {
      case "hot": return 0;
      case "cold": return 5;
      case "blended": return 10;
      default: return 0;
    }
  };

  const getAddonsPrice = (addons?: string[]) => {
    if (!addons || addons.length === 0) return 0;
    return addons.reduce((sum, addonName) => {
      const addon = availableAddons.find(a => a.name === addonName);
      return sum + (addon ? addon.price : 0);
    }, 0);
  };

  const getItemPrice = (item: CartItem) => {
    return item.price + getTemperaturePrice(item.temperature) + getAddonsPrice(item.addons);
  };

  const addToCart = (
    product: Product,
    customSweetness?: number,
    customNotes?: string,
    customTemperature?: "hot" | "cold" | "blended",
    customAddons?: string[],
  ) => {
    // Check if an identical item already exists in the cart (same options)
    const existingItem = cart.find((item) => {
      if (item.id !== product.id) return false;

      // Do not merge if this is an item from an existing order being edited
      if (item.originalOrderItemId) return false;

      const sameSweetness = item.sweetness === customSweetness;
      const sameTemperature = item.temperature === customTemperature;
      const sameNotes = (item.notes || "") === (customNotes || "");

      // Deep compare addons (sort to order doesn't matter)
      const itemAddons = [...(item.addons || [])].sort().join(",");
      const newAddons = [...(customAddons || [])].sort().join(",");
      const sameAddons = itemAddons === newAddons;

      return sameSweetness && sameTemperature && sameNotes && sameAddons;
    });

    if (existingItem) {
      setCart(cart.map((item) =>
        item.cartItemId === existingItem.cartItemId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      const cartItemId = `${product.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const cartItem: CartItem = {
        cartItemId,
        ...product,
        quantity: 1,
        sweetness: customSweetness,
        notes: customNotes,
        temperature: customTemperature,
        addons: customAddons,
      };
      setCart([...cart, cartItem]);
    }
  };

  const confirmDrinkCustomization = () => {
    if (selectedProduct) {
      const isDrink = selectedProduct.category === "เครื่องดื่ม";
      if (editingCartItemId) {
        setCart(prev => prev.map(item => item.cartItemId === editingCartItemId ? {
          ...item,
          sweetness: isDrink ? sweetness : undefined,
          notes,
          temperature: isDrink ? temperature : undefined as any,
          addons: selectedAddons
        } : item));
        setEditingCartItemId(null);
      } else {
        addToCart(
          selectedProduct,
          isDrink ? sweetness : undefined,
          notes,
          isDrink ? temperature : undefined as any,
          selectedAddons
        );
      }
      setDrinkDialogOpen(false);
      setSelectedProduct(null);
    }
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCart(prevCart => prevCart.map((item) => {
      if (item.cartItemId === cartItemId) {
        const newQuantity = item.quantity + delta;
        return newQuantity > 0 ? { ...item, quantity: newQuantity } : null;
      }
      return item;
    }).filter((item): item is CartItem => item !== null));
  };

  const handleConfirmOrder = async () => {
    if (cart.length === 0) return;
    setIsSubmitting(true);
    try {
      const payload: CreateOrderPayload = {
        table_id: diningOption === "dine-in" ? selectedTable?.id : undefined,
        dining_option: diningOption,
        items: cart.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          modifiers: {
            sweetness: item.sweetness,
            notes: item.notes,
            temperature: item.temperature,
            addons: item.addons
          },
        })),
        total_amount: getTotalPrice(),
      };
      await createOrder(payload);
      alert("✅ สั่งอาหารเรียบร้อย!");
      setCart([]);
      setSelectedTable(null);
    } catch (err) {
      console.error("Failed to confirm order:", err);
      alert("เกิดข้อผิดพลาดในการสั่งอาหาร");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTotalItems = () => cart.reduce((sum, item) => sum + item.quantity, 0);
  const getTotalPrice = () => cart.reduce((sum, item) => sum + getItemPrice(item) * item.quantity, 0);

  return (
    <Box className="min-h-screen bg-gray-50">
      <Container maxWidth="xl" sx={{ py: 1, height: "100vh", display: "flex", flexDirection: "column", px: { xs: 1, md: 2 } }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, newValue) => setActiveTab(newValue)}
            sx={{
              '& .MuiTab-root': {
                fontWeight: 700,
                fontSize: '1rem',
                minHeight: 48,
              },
              '& .Mui-selected': {
                color: '#ff6b9d !important',
              },
              '& .MuiTabs-indicator': {
                backgroundColor: '#ff6b9d',
              }
            }}
          >
            <Tab label="💰 POS (ขายสินค้า)" />
            <Tab label="🎪 Play Area (พื้นที่เล่น)" />
          </Tabs>
        </Box>

        {activeTab === 0 ? (
          <>
            {editingOrder && (
              <Box sx={{
                mb: 2,
                bgcolor: "#fff3e0",
                color: "#e65100",
                px: 2,
                py: 1,
                borderRadius: "2rem",
                fontWeight: "bold",
                border: "1px solid #ffe0b2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 1
              }}>
                <span>✏️ กำลังแก้ไขออเดอร์ #{editingOrder.orderNumber}</span>
                <Button size="small" color="inherit" onClick={handleCancelEdit}>ยกเลิก</Button>
              </Box>
            )}

            <Box sx={{ flexGrow: 1, display: "flex", gap: 3, overflow: "hidden" }}>
              {/* LEFT PANE */}
              <Box sx={{ flex: 2.5, height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
                <Box sx={{ mb: 3, flexShrink: 0 }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, md: 3 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <IconButton
                          onClick={() => navigate("/")}
                          sx={{
                            bgcolor: "white",
                            boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
                            "&:hover": { bgcolor: "#f8f9fa", transform: "scale(1.05)" },
                            transition: "all 0.2s"
                          }}
                        >
                          <Home sx={{ color: "#ff6b9d" }} />
                        </IconButton>
                        <TextField
                          fullWidth
                          size="small"
                          placeholder="ค้นหาสินค้า... 🔍"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          InputProps={{
                            startAdornment: <Search sx={{ mr: 1, color: "#9e9e9e" }} />,
                          }}
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              borderRadius: "2rem",
                              backgroundColor: "white",
                              boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
                              border: "none",
                              "& fieldset": { border: "none" },
                              "&:hover": { backgroundColor: "#fff" },
                            }
                          }}
                        />
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12, md: 9 }}>
                      <Box sx={{ display: "flex", gap: 1, overflowX: "auto", pb: 1, "::-webkit-scrollbar": { display: "none" } }}>
                        {categories.map((category) => (
                          <Chip
                            key={category.name}
                            label={
                              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                <span style={{ fontSize: "1.1rem" }}>{category.icon}</span>
                                <span>{category.name}</span>
                              </Box>
                            }
                            onClick={() => setSelectedCategory(category.name)}
                            sx={{
                              px: 1,
                              py: 2.2,
                              fontSize: "0.95rem",
                              fontWeight: 600,
                              borderRadius: "1rem",
                              background: selectedCategory === category.name ? `linear-gradient(135deg, ${category.color}dd, ${category.color}ff)` : "white",
                              border: "none",
                              color: selectedCategory === category.name ? "white" : "#636e72",
                              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                              boxShadow: selectedCategory === category.name ? "0 4px 12px rgba(0,0,0,0.15)" : "0 2px 8px rgba(0,0,0,0.05)",
                              "&:hover": { transform: "translateY(-2px)" },
                            }}
                          />
                        ))}
                      </Box>
                    </Grid>
                  </Grid>
                </Box>

                <Box sx={{ flexGrow: 1, overflowY: "auto", pr: 1, pb: 2, mr: -1 }}>
                  {loading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "50%" }}>
                      <CircularProgress color="primary" />
                    </Box>
                  ) : error ? (
                    <Alert severity="error" sx={{ borderRadius: "1rem" }}>{error}</Alert>
                  ) : (
                    <Grid container spacing={1} columns={24}>
                      {filteredProducts.map((product) => (
                        <Grid size={{ xs: 12, sm: 8, md: 4, lg: 3 }} key={product.id}>
                          <Card
                            onClick={() => handleAddToCart(product)}
                            sx={{
                              height: "100%",
                              display: "flex",
                              flexDirection: "column",
                              borderRadius: "1.2rem",
                              cursor: "pointer",
                              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                              border: "1px solid #f0f0f0",
                              boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
                              "&:hover": {
                                transform: "translateY(-6px)",
                                boxShadow: "0 12px 24px rgba(0,0,0,0.08)",
                                borderColor: "#ff6b9d88",
                              },
                            }}
                          >
                            <Box sx={{ position: "relative", pt: "85%" }}>
                              <CardMedia
                                component="img"
                                image={product.image}
                                alt={product.name}
                                sx={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }}
                              />
                              <Box sx={{ position: "absolute", top: 8, right: 8, background: "rgba(255, 255, 255, 0.95)", backdropFilter: "blur(4px)", borderRadius: "1rem", px: 1.2, py: 0.4, fontWeight: 800, color: "#ff6b9d", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", fontSize: "0.75rem" }}>
                                ฿{product.price}
                              </Box>
                            </Box>
                            <CardContent sx={{ p: 1, flexGrow: 1 }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#2d3436", lineHeight: 1.2, mb: 0.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: "0.8rem" }}>
                                {product.name}
                              </Typography>
                              <Typography variant="caption" sx={{ color: "#9e9e9e", fontWeight: 600, fontSize: "0.7rem" }}>
                                {product.category}
                              </Typography>
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  )}
                  {filteredProducts.length === 0 && !loading && (
                    <Box sx={{ textAlign: "center", py: 12, opacity: 0.4 }}>
                      <Typography variant="h1" sx={{ mb: 1 }}>🔍</Typography>
                      <Typography variant="h6">ไม่พบสินค้า</Typography>
                    </Box>
                  )}
                </Box>
              </Box>

              {/* RIGHT PANE */}
              <Box sx={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", minWidth: 320 }}>
                <Paper elevation={0} sx={{ flexGrow: 1, display: "flex", flexDirection: "column", borderRadius: "1.5rem", background: "white", boxShadow: "0 4px 20px rgba(0,0,0,0.05)", overflow: "hidden", border: "1px solid #f0f0f0" }}>
                  <Box sx={{ p: 2, background: "#f8f9fa", borderBottom: "1px solid #eee" }}>
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={<ListAlt />}
                      onClick={() => setOrderListOpen(true)}
                      sx={{
                        mb: 2,
                        borderRadius: "1rem",
                        py: 1.2,
                        background: "linear-gradient(135deg, #ff6b9d 0%, #ee5253 100%)",
                        boxShadow: "0 4px 15px rgba(255, 107, 157, 0.3)",
                        fontWeight: 700,
                        fontSize: "0.9rem",
                        "&:hover": {
                          background: "linear-gradient(135deg, #ee5253 0%, #ff6b9d 100%)",
                          transform: "translateY(-1px)",
                          boxShadow: "0 6px 20px rgba(255, 107, 157, 0.4)",
                        },
                        transition: "all 0.2s"
                      }}
                    >
                      รายการออเดอร์ทั้งหมด
                    </Button>

                    <Box>
                      <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: "#666" }}>
                        รูปแบบการสั่งซื้อ
                      </Typography>
                      <TextField select fullWidth size="small" value={selectedTable?.id || ""} onChange={(e) => setSelectedTable(tables.find(t => t.id === e.target.value) || null)} SelectProps={{ native: true }} sx={{ "& .MuiOutlinedInput-root": { borderRadius: "1rem", backgroundColor: "white" } }}>
                        <option value="">🥡 สั่งกลับบ้าน (Takeaway)</option>
                        {tables.map((table) => (
                          <option key={table.id} value={table.id}>🍽️ ทานที่ร้าน - {table.name} ({table.seats} ที่นั่ง)</option>
                        ))}
                      </TextField>
                    </Box>
                  </Box>

                  <Box sx={{ flexGrow: 1, overflowY: "auto", p: 2 }}>
                    {cart.length === 0 ? (
                      <Box sx={{ textAlign: "center", py: 8, opacity: 0.5 }}>
                        <ShoppingCart sx={{ fontSize: 48, mb: 2, color: "#ddd" }} />
                        <Typography variant="body1" color="textSecondary">ตะกร้าว่างเปล่า</Typography>
                        <Typography variant="caption" color="textSecondary">เลือกสินค้าจากเมนูทางซ้าย</Typography>
                      </Box>
                    ) : (
                      cart.map((item) => (
                        <Box key={item.cartItemId} onClick={() => handleEditCartItem(item)} sx={{ display: "flex", gap: 2, mb: 2, p: 1.5, borderRadius: "1rem", background: "#fff", border: "1px solid #f0f0f0", transition: "all 0.2s", cursor: (item.category === "เครื่องดื่ม" || item.category === "ไอศกรีม") ? "pointer" : "default", "&:hover": { borderColor: "#ff6b9d" } }}>
                          <Box component="img" src={item.image} sx={{ width: 60, height: 60, borderRadius: "0.8rem", objectFit: "cover" }} />
                          <Box sx={{ flexGrow: 1 }}>
                            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                              <Typography variant="subtitle2" fontWeight={600} sx={{ lineHeight: 1.2 }}>{item.name}</Typography>
                              <Typography variant="subtitle2" fontWeight={700} color="primary">฿{getItemPrice(item) * item.quantity}</Typography>
                            </Box>
                            {(item.temperature || item.sweetness !== undefined || item.notes || (item.addons && item.addons.length > 0)) && (
                              <Box sx={{ mb: 1 }}>
                                {item.temperature && item.category === "เครื่องดื่ม" && <Chip label={item.temperature === "hot" ? "ร้อน" : item.temperature === "cold" ? "เย็น" : "ปั่น"} size="small" sx={{ height: 16, fontSize: "0.6rem", mr: 0.5, bgcolor: "#e3f2fd", color: "#1976d2" }} />}
                                {item.sweetness !== undefined && item.category === "เครื่องดื่ม" && <Chip label={`หวาน ${item.sweetness}%`} size="small" sx={{ height: 16, fontSize: "0.6rem", mr: 0.5, bgcolor: "#f3e5f5", color: "#7b1fa2" }} />}
                                {item.addons?.map((addon, idx) => <Chip key={idx} label={`+${addon}`} size="small" sx={{ height: 16, fontSize: "0.6rem", mr: 0.5, bgcolor: "#e0f2f1", color: "#00695c" }} />)}
                              </Box>
                            )}
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <Box sx={{ display: "flex", alignItems: "center", bgcolor: "#f5f5f5", borderRadius: "2rem" }} onClick={(e) => e.stopPropagation()}>
                                <IconButton size="small" onClick={(e) => { e.stopPropagation(); updateQuantity(item.cartItemId, -1); }} sx={{ width: 24, height: 24, p: 0.5 }}>
                                  {item.quantity === 1 ? <Delete fontSize="inherit" color="error" /> : <Remove fontSize="inherit" />}
                                </IconButton>
                                <Typography variant="body2" fontWeight={600} sx={{ mx: 1.5 }}>{item.quantity}</Typography>
                                <IconButton size="small" onClick={(e) => { e.stopPropagation(); updateQuantity(item.cartItemId, 1); }} sx={{ width: 24, height: 24, p: 0.5 }}>
                                  <Add fontSize="inherit" />
                                </IconButton>
                              </Box>
                            </Box>
                          </Box>
                        </Box>
                      ))
                    )}
                  </Box>

                  <Box sx={{ p: 2, background: "white", borderTop: "1px solid #f0f0f0", boxShadow: "0 -4px 10px rgba(0,0,0,0.02)" }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                      <Typography color="textSecondary">จำนวนรายการ</Typography>
                      <Typography fontWeight={600}>{getTotalItems()}</Typography>
                    </Box>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
                      <Typography variant="h6" fontWeight={700}>ยอดรวมทั้งสิ้น</Typography>
                      <Typography variant="h5" fontWeight={800} color="#ff6b9d">฿{getTotalPrice()}</Typography>
                    </Box>
                    <Button fullWidth variant="contained" size="large" disabled={cart.length === 0 || isSubmitting} onClick={editingOrder ? handleUpdateOrder : handleConfirmOrder} sx={{ borderRadius: "1rem", py: 1.5, fontSize: "1.1rem", fontWeight: 700, background: "linear-gradient(135deg, #ff6b9d 0%, #ff8fa3 100%)", boxShadow: "0 4px 12px rgba(255, 107, 157, 0.4)", "&:hover": { boxShadow: "0 6px 16px rgba(255, 107, 157, 0.5)" }, "&:disabled": { background: "#e0e0e0", color: "#9e9e9e" } }}>
                      {isSubmitting ? <CircularProgress size={24} color="inherit" /> : editingOrder ? "บันทึกการแก้ไข" : `ยืนยันออเดอร์ (฿${getTotalPrice()})`}
                    </Button>
                    {editingOrder && <Button fullWidth variant="outlined" color="error" sx={{ mt: 1, borderRadius: "1rem" }} onClick={handleCancelEdit}>ยกเลิกการแก้ไข</Button>}
                  </Box>
                </Paper>
              </Box>
            </Box>
          </>
        ) : (
          <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
            <PlayArea />
          </Box>
        )}
      </Container>

      <Dialog open={drinkDialogOpen} onClose={() => setDrinkDialogOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: "1.5rem" } }}>
        <DialogTitle sx={{ borderBottom: "1px solid #eee", pb: 1 }}>
          <Typography variant="h6" fontWeight={700}>
            ปรับแต่ง{selectedProduct?.category === "ไอศกรีม" ? "ไอศกรีม 🍦" : "เครื่องดื่ม 🥤"}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {selectedProduct && (
            <Box>
              <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
                <Box component="img" src={selectedProduct.image} sx={{ width: 80, height: 80, borderRadius: "1rem", objectFit: "cover" }} />
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>{selectedProduct.name}</Typography>
                  <Typography variant="body2" color="textSecondary">{selectedProduct.category}</Typography>
                  <Typography variant="h6" color="primary" fontWeight={700} sx={{ mt: 0.5 }}>฿{selectedProduct.price + (temperature === "cold" ? 5 : temperature === "blended" ? 10 : 0) + getAddonsPrice(selectedAddons)}</Typography>
                </Box>
              </Box>
              {selectedProduct.category === "เครื่องดื่ม" && (
                <>
                  <Typography variant="subtitle2" gutterBottom fontWeight={600}>รูปแบบ</Typography>
                  <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
                    {[{ value: "hot", label: "ร้อน", price: 0 }, { value: "cold", label: "เย็น", price: 5 }, { value: "blended", label: "ปั่น", price: 10 }].map((option) => (
                      <Chip key={option.value} label={`${option.label} ${option.price > 0 ? `+${option.price}` : ""}`} onClick={() => setTemperature(option.value as any)} color={temperature === option.value ? "primary" : "default"} variant={temperature === option.value ? "filled" : "outlined"} sx={{ borderRadius: "0.8rem", px: 1 }} />
                    ))}
                  </Box>
                  <Typography variant="subtitle2" gutterBottom fontWeight={600}>ความหวาน ({sweetness}%)</Typography>
                  <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
                    {[0, 25, 50, 75, 100].map((level) => (
                      <Box key={level} onClick={() => setSweetness(level)} sx={{ width: 45, height: 45, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${sweetness === level ? "#ff6b9d" : "#eee"}`, bgcolor: sweetness === level ? "#fff0f6" : "transparent", color: sweetness === level ? "#ff6b9d" : "#666", cursor: "pointer", fontWeight: 600, transition: "all 0.2s" }}>{level}</Box>
                    ))}
                  </Box>
                </>
              )}
              <Typography variant="subtitle2" gutterBottom fontWeight={600}>ท็อปปิ้ง</Typography>
              <Box sx={{ display: "flex", gap: 1, mb: 3, flexWrap: "wrap" }}>
                {availableAddons.length > 0 ? (
                  availableAddons.map((addon) => {
                    const isSelected = selectedAddons.includes(addon.name);
                    return <Chip key={addon.id} label={`${addon.name} (+${addon.price})`} onClick={() => isSelected ? setSelectedAddons(selectedAddons.filter(a => a !== addon.name)) : setSelectedAddons([...selectedAddons, addon.name])} color={isSelected ? "primary" : "default"} variant={isSelected ? "filled" : "outlined"} sx={{ borderRadius: "0.8rem", px: 1 }} />;
                  })
                ) : (
                  <Typography variant="caption" color="textSecondary">ไม่มีท็อปปิ้งที่มีอยู่</Typography>
                )}
              </Box>
              <Typography variant="subtitle2" gutterBottom fontWeight={600}>เพิ่มเติม</Typography>
              <TextField fullWidth multiline rows={2} placeholder="เช่น ไม่ใส่คอฟฟี่เมต, แยกน้ำแข็ง..." value={notes} onChange={(e) => setNotes(e.target.value)} sx={{ "& .MuiOutlinedInput-root": { borderRadius: "1rem" } }} />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: "1px solid #eee" }}>
          <Button onClick={() => setDrinkDialogOpen(false)} sx={{ borderRadius: "0.8rem", color: "#666" }}>ยกเลิก</Button>
          <Button variant="contained" onClick={confirmDrinkCustomization} sx={{ borderRadius: "0.8rem", px: 3, background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)" }}>ยืนยัน</Button>
        </DialogActions>
      </Dialog>

      {/* Order List Dialog */}
      <Dialog
        open={orderListOpen}
        onClose={() => setOrderListOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{ sx: { borderRadius: "1.5rem", height: "90vh" } }}
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #eee" }}>
          <Typography variant="h6" fontWeight={700}>📋 รายการออเดอร์ทั้งหมด</Typography>
          <IconButton onClick={() => setOrderListOpen(false)}><Close /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 2, bgcolor: "#f8f9fa" }}>
          <OrdersTable onEditOrder={handleEditFromList} />
        </DialogContent>
      </Dialog>
    </Box >
  );
};

export default POS;
