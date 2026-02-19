import { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Switch,
  FormControlLabel,
  Divider,
  Alert,
  CircularProgress,
  Grid,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  ExpandMore,
  Save,
  AdminPanelSettings,
  Person,
  CreditCard,
  Restaurant,
  ChildCare,
  Kitchen,
  Group,
  Settings,
  Refresh as RefreshIcon,
  Add,
  Edit,
  Delete,
} from "@mui/icons-material";
import { API_BASE_URL } from "../config/api";
import { useAuth } from "../context/AuthContext";

// Define role details with icons and colors
const roleDetails = {
  admin: {
    name: "ผู้ดูแลระบบ",
    icon: <AdminPanelSettings />,
    color: "#ff6b9d",
    description:
      "มีสิทธิ์เข้าถึงทุกส่วนของระบบ สามารถจัดการผู้ใช้ สิทธิ์ และดูรายงานทั้งหมด",
  },
  cashier: {
    name: "พนักงานเก็บเงิน",
    icon: <CreditCard />,
    color: "#4ecdc4",
    description: "สามารถใช้ระบบขายสินค้า (POS) จัดการออเดอร์ และจัดการสมาชิก",
  },
  kitchen: {
    name: "พนักงานครัว",
    icon: <Kitchen />,
    color: "#ffd93d",
    description: "สามารถดูและจัดการออเดอร์ในครัว (KDS) และจัดการเมนู",
  },
  staff: {
    name: "พนักงานทั่วไป",
    icon: <Person />,
    color: "#9d84b7",
    description: "สามารถจัดการพื้นที่เล่น การจองโต๊ะ และข้อมูลลูกค้า",
  },
};

// Define permission categories
const permissionCategories = [
  {
    id: "general",
    name: "เมนูหลัก",
    icon: "🏠",
    description: "ส่วนหลักของระบบ",
    permissions: ["home", "profile"],
  },
  {
    id: "sales",
    name: "การขายและออเดอร์",
    icon: "💰",
    description: "ระบบขายสินค้าและจัดการออเดอร์",
    permissions: ["pos", "orders"],
  },
  {
    id: "operations",
    name: "การดำเนินงาน",
    icon: "👨‍🍳",
    description: "จัดการเมนู ครัวและสต็อกสินค้า",
    permissions: ["menu", "kitchen", "inventory"],
  },
  {
    id: "customer",
    name: "ลูกค้าและพื้นที่เล่น",
    icon: "👨‍👩‍👧‍👦",
    description: "จัดการข้อมูลลูกค้าและการจองพื้นที่เล่น",
    permissions: ["play-area", "bookings", "members"],
  },
  {
    id: "management",
    name: "การจัดการระบบ",
    icon: "⚙️",
    description: "รายงานและการจัดการระบบขั้นสูง",
    permissions: ["reports", "user-management", "permissions"],
  },
];

const Permissions = () => {
  const { user, checkPermission } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [allPermissions, setAllPermissions] = useState<any[]>([]);
  const [rolePermissions, setRolePermissions] = useState<any>({});
  const [selectedPermissions, setSelectedPermissions] = useState<any>({});
  const [showChangesDialog, setShowChangesDialog] = useState(false);
  const [changedRoles, setChangedRoles] = useState<string[]>([]);

  // Custom permissions state
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [editingPermission, setEditingPermission] = useState<any>(null);
  const [newPermissionName, setNewPermissionName] = useState("");
  const [newPermissionDescription, setNewPermissionDescription] = useState("");
  const [newPermissionIdentifier, setNewPermissionIdentifier] = useState("");
  const [permissionError, setPermissionError] = useState("");
  const [permissionSuccess, setPermissionSuccess] = useState("");

  // Fetch all permissions on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchAllPermissions(), fetchRolePermissions()]);
      setLoading(false);
    };

    loadData();
  }, []);

  const fetchAllPermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/auth/permissions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setAllPermissions(data.permissions);
          console.log("Loaded permissions:", data.permissions.length);
        } else {
          throw new Error(data.message || "Failed to fetch permissions");
        }
      } else {
        throw new Error("Failed to fetch permissions");
      }
    } catch (error) {
      console.error("Error fetching permissions:", error);
      setError("Failed to load permissions");
    }
  };

  const fetchRolePermissions = async () => {
    try {
      console.log("Fetching role permissions...");
      const token = localStorage.getItem("token");
      const roles = Object.keys(roleDetails);
      const promises = roles.map(async (role) => {
        const response = await fetch(
          `${API_BASE_URL}/auth/permissions/${role}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            console.log(
              `Loaded ${data.permissions.length} permissions for ${role}`,
            );
            return { role, permissions: data.permissions };
          } else {
            throw new Error(
              data.message || `Failed to fetch permissions for ${role}`,
            );
          }
        }

        throw new Error(`Failed to fetch permissions for ${role}`);
      });

      const results = await Promise.all(promises);
      const newRolePermissions: any = {};
      const newSelectedPermissions: any = {};

      results.forEach(({ role, permissions }) => {
        newRolePermissions[role] = permissions;
        newSelectedPermissions[role] = permissions.map((p: any) => p.id);
      });

      setRolePermissions(newRolePermissions);
      setSelectedPermissions(newSelectedPermissions);
      console.log("Role permissions loaded for all roles");
    } catch (error) {
      console.error("Error fetching role permissions:", error);
      setError("Failed to load role permissions");
    }
  };

  const handlePermissionChange = (
    role: string,
    permissionId: string,
    checked: boolean,
  ) => {
    const newSelectedPermissions = { ...selectedPermissions };

    if (!newSelectedPermissions[role]) {
      newSelectedPermissions[role] = [];
    }

    if (checked) {
      newSelectedPermissions[role].push(permissionId);
    } else {
      newSelectedPermissions[role] = newSelectedPermissions[role].filter(
        (id: string) => id !== permissionId,
      );
    }

    setSelectedPermissions(newSelectedPermissions);

    // Track which roles have changes
    if (!changedRoles.includes(role)) {
      setChangedRoles([...changedRoles, role]);
    }
  };

  const savePermissions = async () => {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");
      const promises = changedRoles.map(async (role) => {
        const permissionIds = selectedPermissions[role] || [];
        const response = await fetch(
          `${API_BASE_URL}/api/auth/permissions/${role}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ permission_ids: permissionIds }),
          },
        );

        return response.ok;
      });

      const results = await Promise.all(promises);
      const allSuccessful = results.every((result) => result);

      if (allSuccessful) {
        setSuccess("อัปเดตสิทธิ์การใช้งานเรียบร้อยแล้ว");
        setChangedRoles([]);
        fetchRolePermissions(); // Refresh the data
      } else {
        throw new Error("Some updates failed");
      }
    } catch (error) {
      console.error("Error saving permissions:", error);
      setError("ไม่สามารถบันทึกสิทธิ์การใช้งานได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSaving(false);
      setShowChangesDialog(false);
    }
  };

  const hasPermission = async (page: string) => {
    try {
      return await checkPermission(page);
    } catch (error) {
      console.error("Error checking permission:", error);
      return false;
    }
  };

  const getPermissionDetails = (pageIdentifier: string) => {
    const permission = allPermissions.find(
      (p) => p.page_identifier === pageIdentifier,
    );
    return (
      permission || {
        id: pageIdentifier,
        name: getPermissionDisplayName(pageIdentifier),
        description: getPermissionDescription(pageIdentifier),
        page_identifier: pageIdentifier,
      }
    );
  };

  const getPermissionDisplayName = (pageIdentifier: string): string => {
    const displayNames: Record<string, string> = {
      home: "หน้าแรก",
      pos: "จุดขายสินค้า (POS)",
      menu: "จัดการเมนูอาหาร",
      "play-area": "จัดการพื้นที่เล่น",
      bookings: "ระบบจองโต๊ะ",
      reports: "ดูรายงาน",
      profile: "โปรไฟล์ผู้ใช้",
      orders: "จัดการออเดอร์",
      kitchen: "จอดูสั่งอาหาร (KDS)",
      members: "จัดการสมาชิก",
      "user-management": "จัดการผู้ใช้งาน",
      permissions: "จัดการสิทธิ์การใช้งาน",
      inventory: "คลังสินค้า",
    };

    return displayNames[pageIdentifier] || pageIdentifier;
  };

  const getPermissionDescription = (pageIdentifier: string): string => {
    const descriptions: Record<string, string> = {
      home: "เข้าถึงหน้าแรกและดูภาพรวมระบบ",
      pos: "ใช้ระบบขายสินค้าและชำระเงิน",
      menu: "จัดการเมนูอาหาร ราคา และหมวดหมู่",
      "play-area": "จัดการการเช็คอิน/เอาท์พื้นที่เล่น",
      bookings: "จัดการการจองโต๊ะและการนัดหมาย",
      reports: "ดูรายงานการขายและสถิติต่างๆ",
      profile: "จัดการข้อมูลส่วนตัวและรหัสผ่าน",
      orders: "ดูและจัดการคำสั่งซื้อทั้งหมด",
      kitchen: "จัดการออเดอร์ในห้องครัว",
      members: "จัดการข้อมูลสมาชิกและเครดิต",
      "user-management": "จัดการบัญชีผู้ใช้งานในระบบ",
      permissions: "กำหนดสิทธิ์การใช้งานสำหรับแต่ละบทบาท",
      inventory: "จัดการสต็อกสินค้าและวัตถุดิบ",
    };

    return descriptions[pageIdentifier] || "";
  };

  // Functions for managing custom permissions
  const handleEditPermission = (permission: any) => {
    setEditingPermission(permission);
    setNewPermissionName(permission.name);
    setNewPermissionDescription(permission.description);
    setNewPermissionIdentifier(permission.page_identifier);
    setPermissionError("");
    setShowPermissionDialog(true);
  };

  const handleDeletePermission = async (permissionId: string) => {
    if (!window.confirm("คุณต้องการลบสิทธิ์นี้ใช่หรือไม่?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/permissions/${permissionId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        const result = await response.json();
        setPermissionSuccess("ลบสิทธิ์เรียบร้อย");
        setTimeout(() => setPermissionSuccess(""), 3000);
        fetchAllPermissions();
        fetchRolePermissions();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete permission");
      }
    } catch (error) {
      setPermissionError("ไม่สามารถลบสิทธิ์ได้");
      setTimeout(() => setPermissionError(""), 3000);
    }
  };

  const handleSavePermission = async () => {
    setPermissionError("");

    if (!newPermissionName.trim()) {
      console.log("Validation failed: empty permission name");
      setPermissionError("กรุณาใส่ชื่อสิทธิ์");
      return;
    }

    if (!newPermissionIdentifier.trim()) {
      console.log("Validation failed: empty permission identifier");
      setPermissionError("กรุณาใส่ตัวระบุสิทธิ์");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const url = editingPermission
        ? `${API_BASE_URL}/auth/permissions/${editingPermission.id}`
        : `${API_BASE_URL}/auth/permissions`;

      const method = editingPermission ? "PUT" : "POST";

      console.log("Saving permission:", {
        url,
        method,
        isEditing: !!editingPermission,
        name: newPermissionName,
        identifier: newPermissionIdentifier,
      });

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newPermissionName,
          description: newPermissionDescription,
          page_identifier: newPermissionIdentifier,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        const message = editingPermission
          ? "แก้ไขสิทธิ์เรียบร้อย"
          : "สร้างสิทธิ์ใหม่เรียบร้อย";
        console.log("Permission saved successfully:", message);
        setPermissionSuccess(message);
        setTimeout(() => setPermissionSuccess(""), 3000);
        setShowPermissionDialog(false);
        fetchAllPermissions();
        fetchRolePermissions();
      } else {
        const errorData = await response.json();
        console.error("Permission save failed:", errorData);
        throw new Error(errorData.message || "Failed to save permission");
      }
    } catch (error) {
      setPermissionError(
        error instanceof Error ? error.message : "ไม่สามารถบันทึกสิทธิ์ได้",
      );
      setTimeout(() => setPermissionError(""), 3000);
    }
  };

  // Group permissions by category
  const groupedPermissions: Record<string, any[]> = {};
  permissionCategories.forEach((category) => {
    groupedPermissions[category.id] = category.permissions
      .map((pageIdentifier) => getPermissionDetails(pageIdentifier))
      .filter((p) => p.id); // Filter out any undefined permissions
  });

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "80vh",
        }}
      >
        <CircularProgress size={60} sx={{ color: "#ff6b9d" }} />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            mb: 1,
          }}
        >
          จัดการสิทธิ์การใช้งาน
        </Typography>
        <Typography variant="subtitle1" sx={{ color: "#636e72" }}>
          กำหนดสิทธิ์การเข้าถึงแต่ละหน้าสำหรับบทบาทผู้ใช้งานต่างๆ
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: "1rem" }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: "1rem" }}>
          {success}
        </Alert>
      )}

      <Paper sx={{ p: 3, mb: 3, borderRadius: "1rem" }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            ตั้งค่าสิทธิ์การใช้งานตามบทบาท
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchRolePermissions}
          >
            รีเฟรชข้อมูล
          </Button>
        </Box>
        <Typography variant="body2" sx={{ color: "#636e72", mb: 2 }}>
          เลือกสิทธิ์ที่ต้องการให้แต่ละบทบาทสามารถเข้าถึงได้
          โดยแบ่งตามหมวดหมู่การใช้งาน
        </Typography>

        <Alert severity="info" sx={{ mb: 2, borderRadius: "1rem" }}>
          <Typography variant="body2">
            💡 <strong>เคล็ดลับ:</strong>{" "}
            คุณสามารถเลือกสิทธิ์ทั้งหมดในหมวดหมู่เดียวได้โดยคลิกปุ่ม
            "เลือกทั้งหมด"
          </Typography>
        </Alert>

        <Alert severity="warning" sx={{ mb: 2, borderRadius: "1rem" }}>
          <Typography variant="body2">
            ⚠️ <strong>คำเตือน:</strong>{" "}
            การเปลี่ยนแปลงสิทธิ์อาจส่งผลต่อการเข้าถึงหน้าต่างๆ
            ของผู้ใช้งานในบทบาทนั้นๆ ทันที
          </Typography>
        </Alert>
      </Paper>

      {/* Custom Permissions Management */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: "1rem" }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            จัดการสิทธิ์แบบกำหนดเอง
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => {
              console.log("Add permission button clicked");
              setEditingPermission(null);
              setNewPermissionName("");
              setNewPermissionDescription("");
              setNewPermissionIdentifier("");
              setPermissionError("");
              setShowPermissionDialog(true);
            }}
          >
            เพิ่มสิทธิ์ใหม่
          </Button>
        </Box>

        {permissionError && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: "1rem" }}>
            {permissionError}
          </Alert>
        )}

        {permissionSuccess && (
          <Alert severity="success" sx={{ mb: 2, borderRadius: "1rem" }}>
            {permissionSuccess}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : allPermissions && allPermissions.length > 0 ? (
          <Grid container spacing={2}>
            {allPermissions
              .filter(
                (p) =>
                  !permissionCategories.some((cat) =>
                    cat.permissions.includes(p.page_identifier),
                  ),
              )
              .map((permission) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={permission.id}>
                  <Card sx={{ height: "100%" }}>
                    <CardContent>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                        }}
                      >
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography
                            variant="subtitle1"
                            sx={{ fontWeight: 600 }}
                          >
                            {permission.name}
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{ color: "#636e72", mb: 1 }}
                          >
                            {permission.description}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: "#9e9e9e" }}
                          >
                            ID: {permission.page_identifier}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 1,
                          }}
                        >
                          <Tooltip title="แก้ไข">
                            <IconButton
                              size="small"
                              onClick={() => handleEditPermission(permission)}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="ลบ">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() =>
                                handleDeletePermission(permission.id)
                              }
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
          </Grid>
        ) : !loading ? (
          <Box sx={{ textAlign: "center", py: 3 }}>
            <Typography variant="body2" color="#9e9e9e">
              ยังไม่มีสิทธิ์แบบกำหนดเอง คลิก "เพิ่มสิทธิ์ใหม่" เพื่อสร้าง
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {allPermissions.filter(
          (p) =>
            !permissionCategories.some((cat) =>
              cat.permissions.includes(p.page_identifier),
            ),
        ).length === 0 && (
            <Box sx={{ textAlign: "center", py: 3 }}>
              <Typography variant="body2" color="#9e9e9e">
                ยังไม่มีสิทธิ์แบบกำหนดเอง คลิก "เพิ่มสิทธิ์ใหม่" เพื่อสร้าง
              </Typography>
            </Box>
          )}
      </Paper>

      <Grid container spacing={3}>
        {Object.keys(roleDetails).map((role) => (
          <Grid size={{ xs: 12, md: 6 }} key={role}>
            <Card
              sx={{
                height: "100%",
                boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
                borderRadius: "1rem",
                border: changedRoles.includes(role)
                  ? `2px solid ${roleDetails[role as keyof typeof roleDetails].color}`
                  : "1px solid #e0e0e0",
              }}
            >
              <CardContent sx={{ pb: 1 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mb: 2,
                    pb: 2,
                    borderBottom: "1px solid #f0f0f0",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      backgroundColor: `${roleDetails[role as keyof typeof roleDetails].color}20`,
                      mr: 2,
                    }}
                  >
                    <Box
                      sx={{
                        color:
                          roleDetails[role as keyof typeof roleDetails].color,
                      }}
                    >
                      {roleDetails[role as keyof typeof roleDetails].icon}
                    </Box>
                  </Box>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      {roleDetails[role as keyof typeof roleDetails].name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#636e72" }}>
                      {
                        roleDetails[role as keyof typeof roleDetails]
                          .description
                      }
                    </Typography>
                  </Box>
                </Box>

                {permissionCategories.map((category) => (
                  <Accordion
                    key={category.id}
                    sx={{
                      boxShadow: "none",
                      border: "1px solid #f0f0f0",
                      mb: 1,
                      "&:before": { display: "none" },
                    }}
                  >
                    <AccordionSummary
                      expandIcon={<ExpandMore />}
                      sx={{
                        "& .MuiAccordionSummary-content": {
                          margin: "12px 0",
                        },
                      }}
                    >
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                      >
                        <Typography variant="h5">{category.icon}</Typography>
                        <Box>
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 600 }}
                          >
                            {category.name}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: "#636e72" }}
                          >
                            {category.description}
                          </Typography>
                        </Box>
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails sx={{ pt: 0 }}>
                      {groupedPermissions[category.id].length > 0 ? (
                        <>
                          <Box
                            sx={{
                              mb: 2,
                              display: "flex",
                              justifyContent: "flex-end",
                            }}
                          >
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={(e) => {
                                e.stopPropagation();
                                const permissionIds = groupedPermissions[
                                  category.id
                                ].map((p) => p.id);
                                const allSelected = permissionIds.every((id) =>
                                  selectedPermissions[role]?.includes(id),
                                );

                                permissionIds.forEach((id) => {
                                  handlePermissionChange(
                                    role,
                                    id,
                                    !allSelected,
                                  );
                                });
                              }}
                            >
                              {groupedPermissions[category.id].every((p) =>
                                selectedPermissions[role]?.includes(p.id),
                              )
                                ? "เลือกออกทั้งหมด"
                                : "เลือกทั้งหมด"}
                            </Button>
                          </Box>
                          {groupedPermissions[category.id].map((permission) => (
                            <FormControlLabel
                              key={permission.id}
                              control={
                                <Switch
                                  checked={
                                    selectedPermissions[role]?.includes(
                                      permission.id,
                                    ) || false
                                  }
                                  onChange={(e) =>
                                    handlePermissionChange(
                                      role,
                                      permission.id,
                                      e.target.checked,
                                    )
                                  }
                                  size="small"
                                  color="primary"
                                />
                              }
                              label={
                                <Box>
                                  <Typography
                                    variant="body2"
                                    sx={{ fontWeight: 500 }}
                                  >
                                    {getPermissionDisplayName(
                                      permission.page_identifier,
                                    )}
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    sx={{ color: "#636e72" }}
                                  >
                                    {getPermissionDescription(
                                      permission.page_identifier,
                                    )}
                                  </Typography>
                                </Box>
                              }
                              sx={{ mb: 1, ml: 0 }}
                            />
                          ))}
                        </>
                      ) : (
                        <Typography
                          variant="body2"
                          sx={{ color: "#9e9e9e", textAlign: "center", py: 2 }}
                        >
                          ไม่มีสิทธิ์ในหมวดหมู่นี้
                        </Typography>
                      )}
                    </AccordionDetails>
                  </Accordion>
                ))}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {changedRoles.length > 0 && (
        <Box sx={{ mt: 4, display: "flex", justifyContent: "center" }}>
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={20} /> : <Save />}
            onClick={() => setShowChangesDialog(true)}
            disabled={saving}
            size="large"
            sx={{
              py: 1.5,
              px: 4,
              borderRadius: "1rem",
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            {saving ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
          </Button>
        </Box>
      )}

      <Dialog
        open={showChangesDialog}
        onClose={() => setShowChangesDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>ยืนยันการบันทึกสิทธิ์การใช้งาน</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            คุณได้ทำการเปลี่ยนแปลงสิทธิ์การใช้งานสำหรับบทบาทต่อไปนี้:
          </Typography>

          <Box sx={{ mb: 2 }}>
            {changedRoles.map((role) => (
              <Box
                key={role}
                sx={{
                  mb: 2,
                  p: 2,
                  border: `1px solid ${roleDetails[role as keyof typeof roleDetails].color}`,
                  borderRadius: "1rem",
                  backgroundColor: `${roleDetails[role as keyof typeof roleDetails].color}10`,
                }}
              >
                <Typography
                  variant="subtitle1"
                  sx={{
                    fontWeight: 600,
                    mb: 1,
                    color: roleDetails[role as keyof typeof roleDetails].color,
                  }}
                >
                  {roleDetails[role as keyof typeof roleDetails].name}
                </Typography>

                <Box
                  sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 1 }}
                >
                  {(selectedPermissions[role] || []).map((permissionId: string) => (
                    <Chip
                      key={permissionId}
                      label={getPermissionDisplayName(
                        allPermissions.find((p) => p.id === permissionId)
                          ?.page_identifier || permissionId,
                      )}
                      size="small"
                      color="success"
                      variant="outlined"
                    />
                  ))}
                </Box>

                <Typography variant="caption" sx={{ color: "#636e72" }}>
                  สิทธิ์ทั้งหมด: {selectedPermissions[role]?.length || 0} รายการ
                </Typography>
              </Box>
            ))}
          </Box>

          <Alert severity="warning" sx={{ borderRadius: "1rem" }}>
            <Typography variant="body2">
              การเปลี่ยนแปลงสิทธิ์จะมีผลทันที
              ผู้ใช้งานในบทบาทที่เปลี่ยนแปลงอาจต้องรีเฟรชหน้าเพื่อดูการเปลี่ยนแปลง
            </Typography>
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowChangesDialog(false)}>ยกเลิก</Button>
          <Button
            onClick={savePermissions}
            variant="contained"
            disabled={saving}
          >
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Permission Dialog */}
      <Dialog
        open={showPermissionDialog}
        onClose={() => {
          console.log("Closing permission dialog");
          setShowPermissionDialog(false);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingPermission ? "แก้ไขสิทธิ์" : "เพิ่มสิทธิ์ใหม่"}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="ชื่อสิทธิ์"
              placeholder="เช่น: จัดการคูปอง"
              value={newPermissionName}
              onChange={(e) => setNewPermissionName(e.target.value)}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="ตัวระบุสิทธิ์ (ID)"
              placeholder="เช่น: coupon-management"
              value={newPermissionIdentifier}
              onChange={(e) => setNewPermissionIdentifier(e.target.value)}
              sx={{ mb: 2 }}
              disabled={!!editingPermission}
              helperText={
                editingPermission
                  ? "ไม่สามารถแก้ไขตัวระบุได้"
                  : "ควรใช้อักษรภาษาอังกฤษ และไม่มีช่องว่าง"
              }
            />
            <TextField
              fullWidth
              label="คำอธิบายสิทธิ์"
              placeholder="รายละเอียดเกี่ยวกับสิทธิ์นี้"
              value={newPermissionDescription}
              onChange={(e) => setNewPermissionDescription(e.target.value)}
              multiline
              rows={3}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowPermissionDialog(false)}>ยกเลิก</Button>
          <Button
            onClick={() => {
              console.log("Save permission clicked", {
                name: newPermissionName,
                identifier: newPermissionIdentifier,
                description: newPermissionDescription,
                isEditing: !!editingPermission,
              });
              handleSavePermission();
            }}
            variant="contained"
          >
            {editingPermission ? "แก้ไข" : "เพิ่ม"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Permissions;
