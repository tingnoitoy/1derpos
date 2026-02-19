import { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  CardMedia,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  Paper,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  InputAdornment,
  Grid,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Tooltip,
} from "@mui/material";
import {
  Add,
  Edit,
  Delete,
  Search,
  AttachMoney,
  Category as CategoryIcon,
  Image,
  Restaurant,
  List as ListIcon,
  Save,
  Close,
} from "@mui/icons-material";
import {
  getAvailableMenu,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllAddons,
  createAddon,
  updateAddon,
  deleteAddon,
} from "../services/apiService";
import type { MenuAddon } from "../services/apiService";

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  categoryId?: string;
  image: string;
  description: string;
  emoji: string;
}

interface Category {
  id: string;
  name: string;
}

const Menu = () => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ทั้งหมด");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentItem, setCurrentItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    categoryId: "",
    image: "",
    description: "",
    emoji: "",
  });

  // Category Management State
  const [categories, setCategories] = useState<Category[]>([]);
  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);
  const [categoryFormData, setCategoryFormData] = useState({ name: "" });
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryError, setCategoryError] = useState("");

  // Addon Management State
  const [addons, setAddons] = useState<MenuAddon[]>([]);
  const [manageAddonsOpen, setManageAddonsOpen] = useState(false);
  const [addonFormData, setAddonFormData] = useState({ name: "", price: "" });
  const [editingAddon, setEditingAddon] = useState<MenuAddon | null>(null);
  const [addonError, setAddonError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const [items, fetchedCategories] = await Promise.all([
        getAvailableMenu(),
        getAllCategories(),
      ]);

      setCategories(fetchedCategories);

      const mappedItems = items.map((item) => ({
        id: item.menu_item_id,
        name: item.menu_item_name,
        price: parseFloat(item.price),
        category: item.category_name,
        categoryId: item.category_id,
        image:
          item.image_url ||
          "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
        description: item.description || "",
        emoji: getCategoryEmoji(item.category_name),
      }));

      setMenuItems(mappedItems);

      const fetchedAddons = await getAllAddons();
      setAddons(fetchedAddons);
    } catch (err) {
      setError("ไม่สามารถโหลดข้อมูลได้");
      console.error("Failed to load data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getCategoryEmoji = (category: string) => {
    const emojiMap: { [key: string]: string } = {
      เครื่องดื่ม: "🥤",
      อาหาร: "🍕",
      ขนม: "🍰",
      ไอศกรีม: "🍦",
    };
    return emojiMap[category] || "🍽️";
  };

  const filteredItems = menuItems.filter(
    (item) =>
      (selectedCategory === "ทั้งหมด" || item.category === selectedCategory) &&
      item.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleOpenDialog = (item?: MenuItem) => {
    if (item) {
      setEditMode(true);
      setCurrentItem(item);
      setFormData({
        name: item.name,
        price: item.price.toString(),
        categoryId: item.categoryId || "",
        image: item.image,
        description: item.description,
        emoji: item.emoji,
      });
    } else {
      setEditMode(false);
      setCurrentItem(null);
      setFormData({
        name: "",
        price: "",
        categoryId: "",
        image: "",
        description: "",
        emoji: "",
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditMode(false);
    setCurrentItem(null);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);

      if (!formData.categoryId) {
        setError("Please select a category");
        setLoading(false);
        return;
      }

      if (editMode && currentItem) {
        await updateMenuItem(currentItem.id, {
          name: formData.name,
          price: parseFloat(formData.price),
          category_id: formData.categoryId,
          description: formData.description,
          image_url: formData.image,
        });
      } else {
        await createMenuItem({
          name: formData.name,
          price: parseFloat(formData.price),
          category_id: formData.categoryId,
          description: formData.description,
          image_url: formData.image,
        });
      }

      await fetchData();
      handleCloseDialog();
    } catch (err) {
      console.error(err);
      setError("Failed to save menu item");
      setLoading(false);
    }
  };

  const handleDeleteClick = (item: MenuItem) => {
    setCurrentItem(item);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (currentItem) {
      try {
        setLoading(true);
        await deleteMenuItem(currentItem.id);
        await fetchData();
      } catch (err) {
        console.error(err);
        setError("Failed to delete menu item");
      } finally {
        setLoading(false);
        setDeleteDialogOpen(false);
        setCurrentItem(null);
      }
    }
  };

  // Category Management Handlers
  const handleManageCategories = () => {
    setCategoryFormData({ name: "" });
    setEditingCategory(null);
    setCategoryError("");
    setManageCategoriesOpen(true);
  };

  const handleSubmitCategory = async () => {
    try {
      setCategoryError("");
      if (!categoryFormData.name.trim()) {
        setCategoryError("Please enter a category name");
        return;
      }

      if (editingCategory) {
        await updateCategory(editingCategory.id, categoryFormData.name);
      } else {
        await createCategory(categoryFormData.name);
      }

      const updatedCategories = await getAllCategories();
      setCategories(updatedCategories);
      setCategoryFormData({ name: "" });
      setEditingCategory(null);
    } catch (err: any) {
      console.error(err);
      setCategoryError(err.message || "Failed to save category");
    }
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryFormData({ name: category.name });
  };

  const handleCancelEditCategory = () => {
    setEditingCategory(null);
    setCategoryFormData({ name: "" });
    setCategoryError("");
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm("คุณแน่ใจหรือไม่ที่จะลบหมวดหมู่นี้?")) return;
    try {
      setCategoryError("");
      await deleteCategory(id);
      const updatedCategories = await getAllCategories();
      setCategories(updatedCategories);
    } catch (err: any) {
      console.error(err);
      setCategoryError(err.message || "Failed to delete category");
    }
  };

  // Addon Management Handlers
  const handleManageAddons = () => {
    setAddonFormData({ name: "", price: "" });
    setEditingAddon(null);
    setAddonError("");
    setManageAddonsOpen(true);
  };

  const handleSubmitAddon = async () => {
    try {
      setAddonError("");
      if (!addonFormData.name.trim() || !addonFormData.price) {
        setAddonError("Please enter both name and price");
        return;
      }

      const payload = {
        name: addonFormData.name,
        price: parseFloat(addonFormData.price),
      };

      if (editingAddon) {
        await updateAddon(editingAddon.id, payload);
      } else {
        await createAddon(payload);
      }

      const updatedAddons = await getAllAddons();
      setAddons(updatedAddons);
      setAddonFormData({ name: "", price: "" });
      setEditingAddon(null);
    } catch (err: any) {
      console.error(err);
      setAddonError(err.message || "Failed to save addon");
    }
  };

  const handleEditAddon = (addon: MenuAddon) => {
    setEditingAddon(addon);
    setAddonFormData({ name: addon.name, price: addon.price.toString() });
  };

  const handleCancelEditAddon = () => {
    setEditingAddon(null);
    setAddonFormData({ name: "", price: "" });
    setAddonError("");
  };

  const handleDeleteAddon = async (id: string) => {
    if (!window.confirm("คุณแน่ใจหรือไม่ที่จะลบท็อปปิ้งนี้?")) return;
    try {
      setAddonError("");
      await deleteAddon(id);
      const updatedAddons = await getAllAddons();
      setAddons(updatedAddons);
    } catch (err: any) {
      console.error(err);
      setAddonError(err.message || "Failed to delete addon");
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
              🍽️ จัดการเมนูอาหาร
            </Typography>
            <Typography variant="body1" sx={{ color: "#636e72" }}>
              เพิ่ม แก้ไข และจัดการรายการเมนูและหมวดหมู่
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 2 }}>
            <Button
              variant="outlined"
              startIcon={<ListIcon />}
              onClick={handleManageCategories}
              sx={{
                borderColor: "#9d84b7",
                color: "#9d84b7",
                px: 2,
                py: 1,
                fontSize: "0.9rem",
                fontWeight: 600,
                borderRadius: "1rem",
                textTransform: "none",
                "&:hover": {
                  borderColor: "#8d74a7",
                  background: "rgba(157, 132, 183, 0.05)",
                },
              }}
            >
              จัดการหมวดหมู่
            </Button>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={handleManageAddons}
              sx={{
                borderColor: "#ff6b9d",
                color: "#ff6b9d",
                px: 2,
                py: 1,
                fontSize: "0.9rem",
                fontWeight: 600,
                borderRadius: "1rem",
                textTransform: "none",
                "&:hover": {
                  borderColor: "#ff5a8d",
                  background: "rgba(255, 107, 157, 0.05)",
                },
              }}
            >
              จัดการท็อปปิ้ง
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenDialog()}
              sx={{
                background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                color: "white",
                px: 3,
                py: 1,
                fontSize: "0.9rem",
                fontWeight: 600,
                borderRadius: "1rem",
                textTransform: "none",
                boxShadow: "0 4px 15px rgba(255, 107, 157, 0.3)",
                "&:hover": {
                  background:
                    "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
                  transform: "translateY(-2px)",
                  boxShadow: "0 6px 20px rgba(255, 107, 157, 0.4)",
                },
              }}
            >
              เพิ่มเมนูใหม่
            </Button>
          </Box>
        </Box>

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 4, borderRadius: "1rem" }}>
            {error}
          </Alert>
        )}

        {/* Search & Filter */}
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
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                placeholder="ค้นหาเมนู..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>หมวดหมู่</InputLabel>
                <Select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  label="หมวดหมู่"
                  sx={{
                    borderRadius: "1rem",
                  }}
                >
                  <MenuItem value="ทั้งหมด">ทั้งหมด</MenuItem>
                  {categories.map((category) => (
                    <MenuItem key={category.id} value={category.name}>
                      {category.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          <Box sx={{ display: "flex", gap: 1, mt: 2, flexWrap: "wrap" }}>
            <Chip
              label={`ทั้งหมด (${menuItems.length})`}
              onClick={() => setSelectedCategory("ทั้งหมด")}
              sx={{
                px: 2,
                py: 2.5,
                fontSize: "0.95rem",
                fontWeight: 500,
                background:
                  selectedCategory === "ทั้งหมด"
                    ? "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)"
                    : "rgba(0,0,0,0.05)",
                color: selectedCategory === "ทั้งหมด" ? "white" : "#2d3436",
                transition: "all 0.3s ease",
                "&:hover": {
                  background:
                    selectedCategory === "ทั้งหมด"
                      ? "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)"
                      : "rgba(0,0,0,0.1)",
                  transform: "scale(1.05)",
                },
              }}
            />
            {categories.map((category) => (
              <Chip
                key={category.id}
                label={`${category.name} (${menuItems.filter((item) => item.category === category.name).length})`}
                onClick={() => setSelectedCategory(category.name)}
                sx={{
                  px: 2,
                  py: 2.5,
                  fontSize: "0.95rem",
                  fontWeight: 500,
                  background:
                    selectedCategory === category.name
                      ? "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)"
                      : "rgba(0,0,0,0.05)",
                  color: selectedCategory === category.name ? "white" : "#2d3436",
                  transition: "all 0.3s ease",
                  "&:hover": {
                    background:
                      selectedCategory === category.name
                        ? "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)"
                        : "rgba(0,0,0,0.1)",
                    transform: "scale(1.05)",
                  },
                }}
              />
            ))}
          </Box>
        </Paper>

        {/* Loading State */}
        {loading && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <CircularProgress size={60} />
            <Typography
              variant="h6"
              sx={{ color: "#636e72", mt: 2, fontWeight: 600 }}
            >
              กำลังโหลดเมนู...
            </Typography>
          </Box>
        )}

        {/* Menu Items Grid */}
        {!loading && (
          <Grid container spacing={3}>
            {filteredItems.map((item) => (
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={item.id}>
                <Card
                  className="card-kiddo"
                  sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    transition: "all 0.3s ease",
                    "&:hover": {
                      transform: "translateY(-8px)",
                      boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
                    },
                  }}
                >
                  <CardMedia
                    component="img"
                    height="200"
                    image={item.image}
                    alt={item.name}
                    sx={{ objectFit: "cover" }}
                  />
                  <CardContent sx={{ flexGrow: 1, p: 2.5 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        mb: 1,
                      }}
                    >
                      <Typography variant="h5" sx={{ fontSize: "1.5rem" }}>
                        {item.emoji}
                      </Typography>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 600,
                          color: "#2d3436",
                          fontSize: "1.1rem",
                        }}
                      >
                        {item.name}
                      </Typography>
                    </Box>
                    <Chip
                      label={item.category}
                      size="small"
                      sx={{
                        mb: 1.5,
                        background: "rgba(157, 132, 183, 0.15)",
                        color: "#9d84b7",
                        fontWeight: 500,
                      }}
                    />
                    <Typography
                      variant="body2"
                      sx={{
                        color: "#636e72",
                        mb: 2,
                        minHeight: 40,
                      }}
                    >
                      {item.description}
                    </Typography>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        color: "#ff6b9d",
                        mb: 2,
                      }}
                    >
                      ฿{item.price.toFixed(2)}
                    </Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Button
                        fullWidth
                        variant="outlined"
                        size="small"
                        startIcon={<Edit />}
                        onClick={() => handleOpenDialog(item)}
                        sx={{
                          borderColor: "#ff6b9d",
                          color: "#ff6b9d",
                          "&:hover": {
                            borderColor: "#ff5a8d",
                            background: "rgba(255, 107, 157, 0.05)",
                          },
                        }}
                      >
                        แก้ไข
                      </Button>
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteClick(item)}
                        sx={{
                          color: "#ff6b6b",
                          "&:hover": {
                            background: "rgba(255, 107, 107, 0.1)",
                          },
                        }}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Empty State */}
        {!loading && filteredItems.length === 0 && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography variant="h4" sx={{ mb: 2, opacity: 0.5 }}>
              😢
            </Typography>
            <Typography variant="h6" sx={{ color: "#636e72" }}>
              ไม่พบเมนูที่ค้นหา
            </Typography>
          </Box>
        )}
      </Container>

      {/* Add/Edit Menu Item Dialog */}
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
          {editMode ? "✏️ แก้ไขเมนู" : "➕ เพิ่มเมนูใหม่"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <TextField
              fullWidth
              label="ชื่อเมนู"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Restaurant />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="ราคา"
              type="number"
              value={formData.price}
              onChange={(e) =>
                setFormData({ ...formData, price: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <AttachMoney />
                  </InputAdornment>
                ),
              }}
            />
            <FormControl fullWidth>
              <InputLabel>หมวดหมู่</InputLabel>
              <Select
                value={formData.categoryId}
                onChange={(e) =>
                  setFormData({ ...formData, categoryId: e.target.value })
                }
                label="หมวดหมู่"
                startAdornment={
                  <InputAdornment position="start">
                    <CategoryIcon />
                  </InputAdornment>
                }
              >
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="URL รูปภาพ"
              value={formData.image}
              onChange={(e) =>
                setFormData({ ...formData, image: e.target.value })
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Image />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              label="คำอธิบาย"
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
            <TextField
              fullWidth
              label="Emoji"
              value={formData.emoji}
              onChange={(e) =>
                setFormData({ ...formData, emoji: e.target.value })
              }
              placeholder="🍕"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={handleCloseDialog}
            sx={{
              color: "#636e72",
              fontWeight: 600,
            }}
          >
            ยกเลิก
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={!formData.name || !formData.price || !formData.categoryId}
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              color: "white",
              fontWeight: 600,
              px: 4,
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
              "&:disabled": {
                background: "#e0e0e0",
                color: "#9e9e9e",
              },
            }}
          >
            {editMode ? "บันทึก" : "เพิ่มเมนู"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Categories Management Dialog */}
      <Dialog
        open={manageCategoriesOpen}
        onClose={() => setManageCategoriesOpen(false)}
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
            background: "linear-gradient(135deg, #9d84b7 0%,rgb(123, 114, 255) 100%)",
            color: "white",
            fontWeight: 700,
            fontSize: "1.3rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>🏷️ จัดการหมวดหมู่</span>
          <IconButton
            onClick={() => setManageCategoriesOpen(false)}
            sx={{ color: "white" }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 4 }}>
          {/* Add/Edit Form */}
          <Box sx={{ mb: 4, display: "flex", gap: 2, alignItems: "flex-start" }}>
            <TextField
              fullWidth
              label={editingCategory ? "แก้ไขชื่อหมวดหมู่" : "ชื่อหมวดหมู่ใหม่"}
              value={categoryFormData.name}
              onChange={(e) => setCategoryFormData({ name: e.target.value })}
              error={!!categoryError}
              helperText={categoryError}
              InputProps={{
                sx: { borderRadius: "1rem" }
              }}
            />
            {editingCategory ? (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="contained"
                  onClick={handleSubmitCategory}
                  sx={{
                    borderRadius: "1rem",
                    height: 56,
                    minWidth: 50,
                    background: "#4caf50",
                    "&:hover": { background: "#43a047" },
                  }}
                >
                  <Save />
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleCancelEditCategory}
                  sx={{
                    borderRadius: "1rem",
                    height: 56,
                    minWidth: 50,
                    borderColor: "#ef5350",
                    color: "#ef5350",
                    "&:hover": { borderColor: "#d32f2f", background: "rgba(239, 83, 80, 0.05)" },
                  }}
                >
                  <Close />
                </Button>
              </Box>

            ) : (
              <Button
                variant="contained"
                onClick={handleSubmitCategory}
                disabled={!categoryFormData.name.trim()}
                sx={{
                  borderRadius: "1rem",
                  height: 56,
                  px: 3,
                  background: "linear-gradient(135deg, #9d84b7 0%,rgb(123, 114, 255) 100%)",
                  fontWeight: 600,
                }}
              >
                เพิ่ม
              </Button>
            )}
          </Box>

          {/* Category List */}
          <Typography
            variant="subtitle2"
            sx={{ mb: 2, color: "#636e72", fontWeight: 600 }}
          >
            รายชื่อหมวดหมู่ทั้งหมด ({categories.length})
          </Typography>
          <Paper
            variant="outlined"
            sx={{
              maxHeight: 400,
              overflow: "auto",
              borderRadius: "1rem",
              borderColor: "#e0e0e0",
            }}
          >
            <List>
              {categories.map((category, index) => (
                <ListItem
                  key={category.id}
                  divider={index !== categories.length - 1}
                  sx={{
                    "&:hover": {
                      backgroundColor: "#f8f9fa",
                    },
                  }}
                >
                  <Tooltip title={category.name}>
                    <ListItemText
                      primary={category.name}
                      primaryTypographyProps={{ fontWeight: 500 }}
                    />
                  </Tooltip>
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      aria-label="edit"
                      onClick={() => handleEditCategory(category)}
                      sx={{ mr: 1, color: "#2196f3" }}
                    >
                      <Edit />
                    </IconButton>
                    <IconButton
                      edge="end"
                      aria-label="delete"
                      onClick={() => handleDeleteCategory(category.id)}
                      sx={{ color: "#ff6b6b" }}
                    >
                      <Delete />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
              {categories.length === 0 && (
                <Box sx={{ p: 4, textAlign: "center", color: "#b0bec5" }}>
                  <Typography>ยังไม่มีหมวดหมู่</Typography>
                </Box>
              )}
            </List>
          </Paper>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        PaperProps={{
          sx: {
            borderRadius: 3,
            minWidth: 400,
          },
        }}
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>
            ยืนยันการลบ
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography>
            คุณแน่ใจหรือไม่ที่จะลบเมนู "{currentItem?.name}" ?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteDialogOpen(false)}>ยกเลิก</Button>
          <Button
            onClick={handleDelete}
            variant="contained"
            color="error"
            sx={{ fontWeight: 600 }}
          >
            ลบ
          </Button>
        </DialogActions>
      </Dialog>
      {/* Addons Management Dialog */}
      <Dialog
        open={manageAddonsOpen}
        onClose={() => setManageAddonsOpen(false)}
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
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>✨ จัดการท็อปปิ้ง</span>
          <IconButton
            onClick={() => setManageAddonsOpen(false)}
            sx={{ color: "white" }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 4 }}>
          {/* Add/Edit Form */}
          <Box sx={{ mb: 4, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "flex-start" }}>
            <TextField
              sx={{ flex: "1 1 200px" }}
              label={editingAddon ? "แก้ไขชื่อท็อปปิ้ง" : "ชื่อท็อปปิ้งใหม่"}
              value={addonFormData.name}
              onChange={(e) => setAddonFormData({ ...addonFormData, name: e.target.value })}
              error={!!addonError}
              InputProps={{ sx: { borderRadius: "1rem" } }}
            />
            <TextField
              sx={{ width: 100 }}
              label="ราคา"
              type="number"
              value={addonFormData.price}
              onChange={(e) => setAddonFormData({ ...addonFormData, price: e.target.value })}
              error={!!addonError}
              InputProps={{ sx: { borderRadius: "1rem" } }}
            />
            {editingAddon ? (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="contained"
                  onClick={handleSubmitAddon}
                  sx={{
                    borderRadius: "1rem",
                    height: 56,
                    minWidth: 50,
                    backgroundColor: "#4caf50",
                    "&:hover": { backgroundColor: "#43a047" },
                  }}
                >
                  <Save />
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleCancelEditAddon}
                  sx={{
                    borderRadius: "1rem",
                    height: 56,
                    minWidth: 50,
                    borderColor: "#ef5350",
                    color: "#ef5350",
                    "&:hover": { borderColor: "#d32f2f", background: "rgba(239, 83, 80, 0.05)" },
                  }}
                >
                  <Close />
                </Button>
              </Box>
            ) : (
              <Button
                variant="contained"
                onClick={handleSubmitAddon}
                disabled={!addonFormData.name.trim() || !addonFormData.price}
                sx={{
                  borderRadius: "1rem",
                  height: 56,
                  px: 3,
                  background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                  fontWeight: 600,
                  "&:disabled": {
                    background: "#e0e0e0",
                    color: "#9e9e9e",
                  }
                }}
              >
                เพิ่ม
              </Button>
            )}
            {addonError && (
              <Typography color="error" variant="caption" sx={{ width: "100%", mt: 1, ml: 1 }}>
                {addonError}
              </Typography>
            )}
          </Box>

          <Typography
            variant="subtitle2"
            sx={{ mb: 2, color: "#636e72", fontWeight: 600 }}
          >
            รายชื่อท็อปปิ้งทั้งหมด ({addons.length})
          </Typography>
          <Paper
            variant="outlined"
            sx={{
              maxHeight: 400,
              overflow: "auto",
              borderRadius: "1rem",
              borderColor: "#e0e0e0",
            }}
          >
            <List>
              {addons.map((addon, index) => (
                <ListItem
                  key={addon.id}
                  divider={index !== addons.length - 1}
                  sx={{
                    "&:hover": {
                      backgroundColor: "#f8f9fa",
                    },
                  }}
                >
                  <ListItemText
                    primary={addon.name}
                    secondary={`฿${addon.price}`}
                    primaryTypographyProps={{ fontWeight: 500 }}
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      aria-label="edit"
                      onClick={() => handleEditAddon(addon)}
                      sx={{ mr: 1, color: "#2196f3" }}
                    >
                      <Edit />
                    </IconButton>
                    <IconButton
                      edge="end"
                      aria-label="delete"
                      onClick={() => handleDeleteAddon(addon.id)}
                      sx={{ color: "#ff6b6b" }}
                    >
                      <Delete />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
              {addons.length === 0 && (
                <Box sx={{ p: 4, textAlign: "center", color: "#b0bec5" }}>
                  <Typography>ยังไม่มีท็อปปิ้ง</Typography>
                </Box>
              )}
            </List>
          </Paper>
        </DialogContent>
      </Dialog>
    </Box>
  );
};
export default Menu;
