import { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Chip,
  Paper,
  Grid,
  List,
  ListItem,
  CircularProgress,
  Alert,
  Divider,
  InputAdornment,
} from "@mui/material";
import {
  Add,
  Edit,
  Delete,
  Restaurant,
  Inventory2,
  Calculate,
  Search,
} from "@mui/icons-material";
import {
  getAvailableMenu,
  getAllInventoryItems,
  type InventoryItem,
} from "../services/apiService";
import { API_BASE_URL, API_ENDPOINTS } from "../config/api";


interface Recipe {
  id: string;
  menu_item_id: string;
  inventory_item_id: string;
  quantity_used: number;
  notes?: string;
  inventory_item_name?: string;
  inventory_item_unit?: string;
}

interface MenuItem {
  menu_item_id: string;
  menu_item_name: string;
  price: string;
  category_name: string;
}

const Recipes = () => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recipeDialogOpen, setRecipeDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentRecipe, setCurrentRecipe] = useState<Recipe | null>(null);

  const [recipeFormData, setRecipeFormData] = useState({
    inventory_item_id: "",
    quantity_used: "",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const [menuData, inventoryData] = await Promise.all([
        getAvailableMenu(),
        getAllInventoryItems(),
      ]);
      setMenuItems(menuData);
      setInventoryItems(inventoryData);
    } catch (err) {
      setError("ไม่สามารถโหลดข้อมูลได้");
      console.error("Failed to load data:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipes = async (menuItemId: string) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}${API_ENDPOINTS.INVENTORY.RECIPES(menuItemId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error("Failed to fetch recipes");
      const data = await response.json();
      setRecipes(data.recipes || []);
    } catch (err) {
      console.error("Failed to fetch recipes:", err);
      setRecipes([]);
    }
  };

  const handleSelectMenuItem = async (item: MenuItem) => {
    setSelectedMenuItem(item);
    setDialogOpen(true);
    await fetchRecipes(item.menu_item_id);
  };

  const handleOpenRecipeDialog = (recipe?: Recipe) => {
    if (recipe) {
      setEditMode(true);
      setCurrentRecipe(recipe);
      setRecipeFormData({
        inventory_item_id: recipe.inventory_item_id,
        quantity_used: recipe.quantity_used.toString(),
        notes: recipe.notes || "",
      });
    } else {
      setEditMode(false);
      setCurrentRecipe(null);
      setRecipeFormData({
        inventory_item_id: "",
        quantity_used: "",
        notes: "",
      });
    }
    setRecipeDialogOpen(true);
  };

  const handleSaveRecipe = async () => {
    if (!selectedMenuItem) return;

    try {
      setError("");
      const token = localStorage.getItem("token");
      const url = editMode && currentRecipe
        ? `${API_BASE_URL}${API_ENDPOINTS.INVENTORY.DELETE_RECIPE(currentRecipe.id)}`
        : `${API_BASE_URL}${API_ENDPOINTS.INVENTORY.SAVE_RECIPE}`;

      const method = editMode ? "PATCH" : "POST";
      const body = editMode
        ? {
          quantity_used: parseFloat(recipeFormData.quantity_used),
          notes: recipeFormData.notes,
        }
        : {
          menu_item_id: selectedMenuItem.menu_item_id,
          inventory_item_id: recipeFormData.inventory_item_id,
          quantity_used: parseFloat(recipeFormData.quantity_used),
          notes: recipeFormData.notes,
        };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) throw new Error("Failed to save recipe");

      await fetchRecipes(selectedMenuItem.menu_item_id);
      setRecipeDialogOpen(false);
    } catch (err) {
      setError("ไม่สามารถบันทึกสูตรได้");
      console.error("Failed to save recipe:", err);
    }
  };

  const handleDeleteRecipe = async (recipeId: string) => {
    if (!window.confirm("คุณต้องการลบสูตรนี้ใช่หรือไม่?")) return;
    if (!selectedMenuItem) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}${API_ENDPOINTS.INVENTORY.DELETE_RECIPE(recipeId)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) throw new Error("Failed to delete recipe");

      await fetchRecipes(selectedMenuItem.menu_item_id);
    } catch (err) {
      setError("ไม่สามารถลบสูตรได้");
      console.error("Failed to delete recipe:", err);
    }
  };

  const calculateCost = () => {
    let totalCost = 0;
    recipes.forEach((recipe) => {
      const item = inventoryItems.find((i) => i.id === recipe.inventory_item_id);
      if (item?.unit_cost) {
        totalCost += item.unit_cost * recipe.quantity_used;
      }
    });
    return totalCost;
  };

  const filteredMenuItems = menuItems.filter((item) =>
    item.menu_item_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box className="min-h-screen bg-gradient-to-br from-pink-50 via-blue-50 to-purple-50">
      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Header */}
        <Box sx={{ mb: 4 }}>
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
            🧑‍🍳 จัดการสูตรอาหาร (Recipe)
          </Typography>
          <Typography variant="body1" sx={{ color: "#636e72" }}>
            เชื่อมเมนูอาหารกับวัตถุดิบ และคำนวณต้นทุน
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 4, borderRadius: "1rem" }} onClose={() => setError("")}>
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
            placeholder="ค้นหาเมนูอาหาร..."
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
            <Typography variant="h6" sx={{ color: "#636e72", mt: 2, fontWeight: 600 }}>
              กำลังโหลดข้อมูล...
            </Typography>
          </Box>
        )}

        {/* Menu Items Grid */}
        {!loading && (
          <Grid container spacing={3}>
            {filteredMenuItems.map((item) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.menu_item_id}>
                <Card
                  className="card-kiddo"
                  sx={{
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    "&:hover": {
                      transform: "translateY(-8px)",
                      boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
                    },
                  }}
                  onClick={() => handleSelectMenuItem(item)}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "start", mb: 2 }}>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                          {item.menu_item_name}
                        </Typography>
                        <Chip
                          label={item.category_name}
                          size="small"
                          sx={{
                            background: "rgba(157, 132, 183, 0.15)",
                            color: "#9d84b7",
                            fontWeight: 500,
                          }}
                        />
                      </Box>
                      <Restaurant sx={{ fontSize: 40, color: "#ff6b9d", opacity: 0.3 }} />
                    </Box>
                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        ราคาขาย
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: "#ff6b9d" }}>
                        ฿{parseFloat(item.price).toFixed(2)}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {!loading && filteredMenuItems.length === 0 && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography variant="h4" sx={{ mb: 2, opacity: 0.5 }}>
              🍽️
            </Typography>
            <Typography variant="h6" sx={{ color: "#636e72" }}>
              ไม่พบเมนูอาหาร
            </Typography>
          </Box>
        )}
      </Container>

      {/* Recipe Management Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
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
          🧑‍🍳 สูตร: {selectedMenuItem?.menu_item_name}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenRecipeDialog()}
              sx={{
                background: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
                color: "white",
                "&:hover": {
                  background: "linear-gradient(135deg, #3dbdb3 0%, #a4d9c6 100%)",
                },
              }}
            >
              เพิ่มวัตถุดิบ
            </Button>
          </Box>

          {/* Cost Summary */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              mb: 3,
              borderRadius: "1.5rem",
              background: "linear-gradient(135deg, #ffd93d15 0%, #ffd93d25 100%)",
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                💰 ต้นทุนรวม
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: "#ffd93d" }}>
                ฿{calculateCost().toFixed(2)}
              </Typography>
            </Box>
            {selectedMenuItem && (
              <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2 }}>
                <Typography variant="body2" sx={{ color: "#636e72" }}>
                  ราคาขาย: ฿{parseFloat(selectedMenuItem.price).toFixed(2)}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                    color: parseFloat(selectedMenuItem.price) > calculateCost() ? "#4ecdc4" : "#ff6b6b",
                  }}
                >
                  กำไร: ฿{(parseFloat(selectedMenuItem.price) - calculateCost()).toFixed(2)} (
                  {((parseFloat(selectedMenuItem.price) - calculateCost()) / parseFloat(selectedMenuItem.price) * 100).toFixed(1)}
                  %)
                </Typography>
              </Box>
            )}
          </Paper>

          {/* Recipe List */}
          {recipes.length > 0 ? (
            <List>
              {recipes.map((recipe) => {
                const item = inventoryItems.find((i) => i.id === recipe.inventory_item_id);
                return (
                  <ListItem
                    key={recipe.id}
                    sx={{
                      borderRadius: "1rem",
                      mb: 1,
                      background: "#f8f9fa",
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {recipe.inventory_item_name || item?.name}
                      </Typography>
                      <Typography variant="body2" sx={{ color: "#636e72" }}>
                        จำนวน: {recipe.quantity_used} {recipe.inventory_item_unit || item?.unit}
                      </Typography>
                      {item?.unit_cost && (
                        <Typography variant="caption" sx={{ color: "#ff6b9d", fontWeight: 600 }}>
                          ต้นทุน: ฿{(item.unit_cost * recipe.quantity_used).toFixed(2)}
                        </Typography>
                      )}
                      {recipe.notes && (
                        <Typography variant="caption" sx={{ color: "#636e72", fontStyle: "italic", display: "block" }}>
                          📝 {recipe.notes}
                        </Typography>
                      )}
                    </Box>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() => handleOpenRecipeDialog(recipe)}
                        sx={{ color: "#636e72" }}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteRecipe(recipe.id)}
                        sx={{ color: "#ff6b6b" }}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </ListItem>
                );
              })}
            </List>
          ) : (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <Typography variant="body1" sx={{ color: "#636e72" }}>
                ยังไม่มีสูตรสำหรับเมนูนี้
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setDialogOpen(false)}
            variant="contained"
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            ปิด
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Recipe Dialog */}
      <Dialog
        open={recipeDialogOpen}
        onClose={() => setRecipeDialogOpen(false)}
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
          {editMode ? "✏️ แก้ไขวัตถุดิบ" : "➕ เพิ่มวัตถุดิบ"}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 4, pb: 3 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {!editMode && (
              <FormControl fullWidth>
                <InputLabel>วัตถุดิบ</InputLabel>
                <Select
                  value={recipeFormData.inventory_item_id}
                  label="วัตถุดิบ"
                  onChange={(e) =>
                    setRecipeFormData({ ...recipeFormData, inventory_item_id: e.target.value })
                  }
                >
                  {inventoryItems.map((item) => (
                    <MenuItem key={item.id} value={item.id}>
                      {item.name} ({item.unit})
                      {item.unit_cost && ` - ฿${item.unit_cost.toFixed(2)}/${item.unit}`}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            <TextField
              fullWidth
              label="จำนวนที่ใช้"
              type="number"
              value={recipeFormData.quantity_used}
              onChange={(e) =>
                setRecipeFormData({ ...recipeFormData, quantity_used: e.target.value })
              }
            />
            <TextField
              fullWidth
              label="หมายเหตุ"
              multiline
              rows={2}
              value={recipeFormData.notes}
              onChange={(e) =>
                setRecipeFormData({ ...recipeFormData, notes: e.target.value })
              }
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={() => setRecipeDialogOpen(false)} sx={{ color: "#636e72" }}>
            ยกเลิก
          </Button>
          <Button
            onClick={handleSaveRecipe}
            variant="contained"
            disabled={!recipeFormData.quantity_used || (!editMode && !recipeFormData.inventory_item_id)}
            sx={{
              background: "linear-gradient(135deg, #4ecdc4 0%, #b5ead7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #3dbdb3 0%, #a4d9c6 100%)",
              },
            }}
          >
            {editMode ? "บันทึก" : "เพิ่ม"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Recipes;
