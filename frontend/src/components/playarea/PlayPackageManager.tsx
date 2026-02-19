import { useState, useEffect } from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Box,
    Typography,
    List,
    ListItem,
    ListItemText,
    ListItemSecondaryAction,
    IconButton,
    Switch,
    FormControlLabel,
    Alert,
    CircularProgress,
    InputAdornment,
} from "@mui/material";
import { Edit, Add, Save, Cancel } from "@mui/icons-material";
import {
    getPlayPackages,
    createPlayPackage,
    updatePlayPackage,
    type PlayPackage,
} from "../../services/apiService";

interface PlayPackageManagerProps {
    open: boolean;
    onClose: () => void;
    areaType: string;
    onPackageChange?: () => void;
}

const PlayPackageManager = ({ open, onClose, areaType, onPackageChange }: PlayPackageManagerProps) => {
    const [packages, setPackages] = useState<PlayPackage[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);

    // Form state
    const [formData, setFormData] = useState<{
        name: string;
        price: string;
        duration: string;
        description: string;
        isActive: boolean;
    }>({
        name: "",
        price: "",
        duration: "",
        description: "",
        isActive: true,
    });

    useEffect(() => {
        if (open) {
            setPackages([]); // Clear previous packages to avoid stale data
            if (areaType) {
                fetchPackages();
            } else {
                console.warn("PlayPackageManager: areaType is missing");
            }
        }
    }, [open, areaType]);

    const fetchPackages = async () => {
        if (!areaType) return;
        try {
            setLoading(true);
            setError("");
            // Fetch packages specifically for this area type
            const data = await getPlayPackages(areaType);
            setPackages(data);
        } catch (err) {
            console.error("Failed to fetch packages:", err);
            setError("ไม่สามารถโหลดข้อมูลแพ็คเกจได้");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (pkg: PlayPackage) => {
        setEditingId(pkg.id);
        setFormData({
            name: pkg.name,
            price: pkg.price.toString(),
            duration: pkg.duration_minutes?.toString() || "",
            description: pkg.description || "",
            isActive: pkg.is_active,
        });
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        resetForm();
    };

    const resetForm = () => {
        setFormData({
            name: "",
            price: "",
            duration: "",
            description: "",
            isActive: true,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!areaType) return;

        try {
            setLoading(true);
            setError("");

            const payload = {
                name: formData.name,
                price: Number(formData.price),
                duration_minutes: formData.duration ? Number(formData.duration) : undefined,
                description: formData.description,
                is_active: formData.isActive,
                area_type: areaType as "small_kids" | "big_kids", // Bind package to this area type
                credit_conversion_amount: 0, // Default
            };

            if (editingId) {
                await updatePlayPackage(editingId, payload);
            } else {
                await createPlayPackage(payload);
            }

            await fetchPackages();
            if (onPackageChange) {
                onPackageChange();
            }
            handleCancelEdit();
        } catch (err) {
            console.error("Failed to save package:", err);
            setError("บันทึกข้อมูลไม่สำเร็จ");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ background: "#f5f7fa", pb: 2 }}>
                จัดการแพ็คเกจ: {areaType === "small_kids" ? "โซนเด็กเล็ก" : "โซนเด็กโต"}
            </DialogTitle>
            <DialogContent sx={{ pt: 3 }}>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                <Box sx={{ display: "flex", gap: 3, flexDirection: { xs: "column", md: "row" } }}>
                    {/* List of existing packages */}
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ mb: 2 }}>
                            แพ็คเกจที่มีอยู่
                        </Typography>
                        {loading && !packages.length ? (
                            <CircularProgress />
                        ) : (
                            <List sx={{ bgcolor: "background.paper", borderRadius: 1, border: "1px solid #eee" }}>
                                {packages.length === 0 ? (
                                    <ListItem>
                                        <ListItemText primary="ยังไม่มีแพ็คเกจสำหรับโซนนี้" />
                                    </ListItem>
                                ) : (
                                    packages.map((pkg) => (
                                        <ListItem
                                            key={pkg.id}
                                            divider
                                            sx={{
                                                opacity: pkg.is_active ? 1 : 0.6,
                                                bgcolor: editingId === pkg.id ? "#f0f7ff" : "transparent",
                                            }}
                                        >
                                            <ListItemText
                                                primary={
                                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                        <Typography variant="subtitle1" fontWeight="bold">
                                                            {pkg.name}
                                                        </Typography>
                                                        {!pkg.is_active && (
                                                            <Typography variant="caption" color="error">
                                                                (ไม่ใช้งาน)
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                }
                                                secondary={
                                                    <>
                                                        <Typography variant="body2" component="span" display="block">
                                                            ราคา: {pkg.price} บาท | เวลา: {pkg.duration_minutes || "ไม่จำกัด"} นาที
                                                        </Typography>
                                                        {pkg.description && (
                                                            <Typography variant="caption" color="text.secondary">
                                                                {pkg.description}
                                                            </Typography>
                                                        )}
                                                    </>
                                                }
                                            />
                                            <ListItemSecondaryAction>
                                                <IconButton edge="end" onClick={() => handleEdit(pkg)} sx={{ mr: 1 }}>
                                                    <Edit />
                                                </IconButton>
                                            </ListItemSecondaryAction>
                                        </ListItem>
                                    ))
                                )}
                            </List>
                        )}
                    </Box>

                    {/* Form to add/edit */}
                    <Box sx={{ flex: 1, bgcolor: "#fafafa", p: 3, borderRadius: 2 }}>
                        <Typography variant="h6" sx={{ mb: 2 }}>
                            {editingId ? "แก้ไขแพ็คเกจ" : "เพิ่มแพ็คเกจใหม่"}
                        </Typography>
                        <form onSubmit={handleSubmit}>
                            <TextField
                                fullWidth
                                label="ชื่อแพ็คเกจ"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                                sx={{ mb: 2, bgcolor: "white" }}
                            />
                            <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
                                <TextField
                                    fullWidth
                                    label="ราคา"
                                    type="number"
                                    value={formData.price}
                                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                    required
                                    InputProps={{
                                        endAdornment: <InputAdornment position="end">บาท</InputAdornment>,
                                    }}
                                    sx={{ bgcolor: "white" }}
                                />
                                <TextField
                                    fullWidth
                                    label="เวลาเล่น"
                                    type="number"
                                    value={formData.duration}
                                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                    placeholder="ว่าง = ไม่จำกัด"
                                    InputProps={{
                                        endAdornment: <InputAdornment position="end">นาที</InputAdornment>,
                                    }}
                                    sx={{ bgcolor: "white" }}
                                />
                            </Box>
                            <TextField
                                fullWidth
                                label="รายละเอียด"
                                multiline
                                rows={2}
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                sx={{ mb: 2, bgcolor: "white" }}
                            />
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={formData.isActive}
                                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                        color="primary"
                                    />
                                }
                                label="เปิดใช้งาน"
                                sx={{ mb: 2 }}
                            />

                            <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
                                {editingId && (
                                    <Button
                                        variant="outlined"
                                        startIcon={<Cancel />}
                                        onClick={handleCancelEdit}
                                    >
                                        ยกเลิก
                                    </Button>
                                )}
                                <Button
                                    type="submit"
                                    variant="contained"
                                    startIcon={editingId ? <Save /> : <Add />}
                                    disabled={loading}
                                    sx={{
                                        background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
                                    }}
                                >
                                    {editingId ? "บันทึกการแก้ไข" : "เพิ่มแพ็คเกจ"}
                                </Button>
                            </Box>
                        </form>
                    </Box>
                </Box>
            </DialogContent>
            <DialogActions sx={{ p: 2, bgcolor: "#f5f7fa" }}>
                <Button onClick={onClose} color="inherit">
                    ปิดหน้าต่าง
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default PlayPackageManager;
