import React, { useState, useEffect } from "react";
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tab,
  Tabs,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  ListItemIcon,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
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
  Assignment,
  Security,
  CheckCircle,
  Cancel,
} from "@mui/icons-material";
import { API_BASE_URL } from "../../config/api";
import { useAuth } from "../../context/AuthContext";
import type { DynamicRole, DynamicPermission } from "../../types";

// Tab Panel Component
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
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const DynamicPermissions: React.FC = () => {
  const {
    user,
    dynamicRoles,
    dynamicPermissions,
    allDynamicPermissions,
    loadDynamicRoles,
    loadDynamicPermissions,
    loadAllDynamicPermissions,
  } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Role management state
  const [rolePermissions, setRolePermissions] = useState<
    Record<string, string[]>
  >({});
  const [showRoleDialog, setShowRoleDialog] = useState(false);
  const [editingRole, setEditingRole] = useState<DynamicRole | null>(null);
  const [roleForm, setRoleForm] = useState({
    role_name: "",
    description: "",
    is_active: true,
  });

  // Permission management state
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [editingPermission, setEditingPermission] =
    useState<DynamicPermission | null>(null);
  const [permissionForm, setPermissionForm] = useState({
    permission_name: "",
    permission_identifier: "",
    description: "",
    category: "general",
    is_active: true,
  });

  // User-Role assignment state
  const [users, setUsers] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<Record<string, string>>({});
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedUserRole, setSelectedUserRole] = useState<string>("");

  // State for add permission dialog
  const [addPermissionDialogOpen, setAddPermissionDialogOpen] = useState(false);
  const [selectedRoleForPermission, setSelectedRoleForPermission] = useState<
    string | null
  >(null);
  const [selectedPermissionToAdd, setSelectedPermissionToAdd] =
    useState<string>("");

  useEffect(() => {
    loadData();
  }, []);

  // Refresh data when switching to role-permissions mapping tab
  useEffect(() => {
    if (tabValue === 0) {
      fetchRolePermissions();
    }
  }, [tabValue]);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      await Promise.all([
        loadDynamicRoles(),
        loadAllDynamicPermissions(),
        fetchRolePermissions(),
      ]);
    } catch (err) {
      setError("Failed to load data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRolePermissions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/user-dynamic-roles/permissions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        const data = await response.json();
        const permissionsMap: Record<string, string[]> = {};
        data.rolePermissions?.forEach((rp: any) => {
          if (!permissionsMap[rp.role_id]) {
            permissionsMap[rp.role_id] = [];
          }
          permissionsMap[rp.role_id].push(rp.permission_id);
        });
        setRolePermissions(permissionsMap);
      }
    } catch (err) {
      console.error("Failed to fetch role permissions:", err);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleCreateRole = () => {
    setEditingRole(null);
    setRoleForm({ role_name: "", description: "", is_active: true });
    setShowRoleDialog(true);
  };

  const handleEditRole = (role: DynamicRole) => {
    setEditingRole(role);
    setRoleForm({
      role_name: role.role_name,
      description: role.description,
      is_active: role.is_active,
    });
    setShowRoleDialog(true);
  };

  const handleSaveRole = async () => {
    try {
      const token = localStorage.getItem("token");
      const url = editingRole
        ? `${API_BASE_URL}/auth/dynamic-roles/${editingRole.id}`
        : `${API_BASE_URL}/auth/dynamic-roles`;

      const method = editingRole ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(roleForm),
      });

      if (response.ok) {
        setSuccess(
          editingRole ? "อัปเดตบทบาทเรียบร้อยแล้ว" : "สร้างบทบาทเรียบร้อยแล้ว",
        );
        setShowRoleDialog(false);
        await loadDynamicRoles();
      } else {
        const errorData = await response.json();
        setError(errorData.error || errorData.message || "Failed to save role");
      }
    } catch (err) {
      setError("Failed to save role");
      console.error(err);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!window.confirm("คุณต้องการลบบทบาทนี้ใช่หรือไม่?")) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/dynamic-roles/${roleId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        setSuccess("ลบบทบาทเรียบร้อยแล้ว");
        await loadDynamicRoles();
      } else {
        const errorData = await response.json();
        setError(errorData.error || errorData.message || "ไม่สามารถลบบทบาทได้");
      }
    } catch (err) {
      setError("ไม่สามารถลบบทบาทได้");
      console.error(err);
    }
  };

  const handleCreatePermission = () => {
    setEditingPermission(null);
    setPermissionForm({
      permission_name: "",
      permission_identifier: "",
      description: "",
      category: "general",
      is_active: true,
    });
    setShowPermissionDialog(true);
  };

  const handleEditPermission = (permission: DynamicPermission) => {
    setEditingPermission(permission);
    setPermissionForm({
      permission_name: permission.permission_name,
      permission_identifier: permission.permission_identifier,
      description: permission.description,
      category: permission.category,
      is_active: permission.is_active,
    });
    setShowPermissionDialog(true);
  };

  const handleSavePermission = async () => {
    try {
      const token = localStorage.getItem("token");
      const url = editingPermission
        ? `${API_BASE_URL}/auth/dynamic-permissions/${editingPermission.id}`
        : `${API_BASE_URL}/auth/dynamic-permissions`;

      const method = editingPermission ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...permissionForm,
          category: permissionForm.category || "general",
        }),
      });

      if (response.ok) {
        setSuccess(
          editingPermission
            ? "อัปเดตสิทธิ์เรียบร้อยแล้ว"
            : "สร้างสิทธิ์เรียบร้อยแล้ว",
        );
        setShowPermissionDialog(false);
        await loadAllDynamicPermissions();
      } else {
        const errorData = await response.json();
        setError(
          errorData.error || errorData.message || "ไม่สามารถบันทึกสิทธิ์ได้",
        );
      }
    } catch (err) {
      setError("ไม่สามารถบันทึกสิทธิ์ได้");
      console.error(err);
    }
  };

  const handleDeletePermission = async (permissionId: string) => {
    if (!window.confirm("คุณต้องการลบสิทธิ์นี้ใช่หรือไม่?")) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/dynamic-permissions/${permissionId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        setSuccess("ลบสิทธิ์เรียบร้อยแล้ว");
        await loadAllDynamicPermissions();
      } else {
        const errorData = await response.json();
        setError(
          errorData.error || errorData.message || "ไม่สามารถลบสิทธิ์ได้",
        );
      }
    } catch (err) {
      setError("ไม่สามารถลบสิทธิ์ได้");
      console.error(err);
    }
  };

  const handleToggleRolePermission = async (
    roleId: string,
    permissionId: string,
  ) => {
    // Add confirmation dialog before removing permission
    if (!window.confirm("คุณต้องการลบสิทธิ์นี้จากบทบาทใช่หรือไม่?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");

      // Optimistically update UI - always remove since we're only showing existing permissions
      const newRolePermissions = { ...rolePermissions };
      if (newRolePermissions[roleId]) {
        newRolePermissions[roleId] = newRolePermissions[roleId].filter(
          (id) => id !== permissionId,
        );
      }
      setRolePermissions(newRolePermissions);

      // Remove permission
      const response = await fetch(
        `${API_BASE_URL}/auth/dynamic-roles/${roleId}/permissions/${permissionId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        setError(
          errorData.error || errorData.message || "Failed to remove permission",
        );
        await fetchRolePermissions(); // Fetch fresh data
        return;
      }

      setSuccess("ลบสิทธิ์ออกจากบทบาทเรียบร้อยแล้ว");
      // Always fetch fresh data to ensure UI is in sync with backend
      await fetchRolePermissions();
    } catch (err) {
      setError("ไม่สามารถลบสิทธิ์ออกจากบทบาทได้");
      console.error(err);
      await fetchRolePermissions(); // Fetch fresh data
    }
  };

  const handleAddPermission = async (roleId: string, permissionId: string) => {
    try {
      const token = localStorage.getItem("token");

      // Optimistically update UI
      const newRolePermissions = { ...rolePermissions };
      if (!newRolePermissions[roleId]) {
        newRolePermissions[roleId] = [];
      }
      if (!newRolePermissions[roleId].includes(permissionId)) {
        newRolePermissions[roleId].push(permissionId);
      }
      setRolePermissions(newRolePermissions);

      // Add permission
      const response = await fetch(
        `${API_BASE_URL}/auth/dynamic-roles/${roleId}/permissions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ permission_id: permissionId }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        setError(
          errorData.error || errorData.message || "ไม่สามารถเพิ่มสิทธิ์ได้",
        );
        await fetchRolePermissions(); // Fetch fresh data
        return;
      }

      setSuccess("เพิ่มสิทธิ์เรียบร้อยแล้ว");
      // Always fetch fresh data to ensure UI is in sync with backend
      await fetchRolePermissions();
    } catch (err) {
      setError("ไม่สามารถเพิ่มสิทธิ์ได้");
      console.error(err);
      await fetchRolePermissions(); // Fetch fresh data
    }
  };

  const handleAssignRole = (user: any) => {
    setSelectedUser(user);
    setSelectedUserRole(userRoles[user.id] || "");
    setShowUserDialog(true);
  };

  const handleSaveUserRole = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/users/${selectedUser.id}/role`,
        {
          method: selectedUserRole ? "POST" : "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: selectedUserRole
            ? JSON.stringify({ role_id: selectedUserRole })
            : undefined,
        },
      );

      if (response.ok) {
        setSuccess("อัปเดตบทบาทของผู้ใช้เรียบร้อยแล้ว");
        setShowUserDialog(false);
      } else {
        const errorData = await response.json();
        setError(
          errorData.error ||
          errorData.message ||
          "ไม่สามารถอัปเดตบทบาทของผู้ใช้ได้",
        );
      }
    } catch (err) {
      setError("ไม่สามารถอัปเดตบทบาทของผู้ใช้ได้");
      console.error(err);
    }
  };

  const handleOpenAddPermissionDialog = (roleId: string) => {
    setSelectedRoleForPermission(roleId);
    setSelectedPermissionToAdd("");
    setAddPermissionDialogOpen(true);
  };

  const handleCloseAddPermissionDialog = () => {
    setAddPermissionDialogOpen(false);
    setSelectedRoleForPermission(null);
    setSelectedPermissionToAdd("");
  };

  const handleConfirmAddPermission = () => {
    if (selectedRoleForPermission && selectedPermissionToAdd) {
      handleAddPermission(selectedRoleForPermission, selectedPermissionToAdd);
      handleCloseAddPermissionDialog();
    }
  };

  // Get available permissions that aren't already assigned to role
  const getAvailablePermissionsForRole = (roleId: string) => {
    const assignedPermissionIds = rolePermissions[roleId] || [];
    return allDynamicPermissions.filter(
      (permission) => !assignedPermissionIds.includes(permission.id),
    );
  };

  const getPermissionCategoryIcon = (category: string) => {
    switch (category) {
      case "users":
        return <Person />;
      case "pos":
        return <CreditCard />;
      case "menu":
        return <Restaurant />;
      case "play_area":
        return <ChildCare />;
      case "kitchen":
        return <Kitchen />;
      case "members":
        return <Group />;
      case "reports":
        return <Assignment />;
      case "settings":
        return <Settings />;
      case "permissions":
        return <Security />;
      default:
        return <Settings />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "users":
        return "#4CAF50";
      case "pos":
        return "#2196F3";
      case "menu":
        return "#FF9800";
      case "play_area":
        return "#9C27B0";
      case "kitchen":
        return "#F44336";
      case "members":
        return "#00BCD4";
      case "reports":
        return "#607D8B";
      case "settings":
        return "#795548";
      case "permissions":
        return "#E91E63";
      default:
        return "#9E9E9E";
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Typography
        variant="h4"
        component="h1"
        gutterBottom
        sx={{
          fontWeight: "bold",
          background: "linear-gradient(45deg, #1976d2, #dc004e)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        Dynamic Permissions Management
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccess(null)}
        >
          {success}
        </Alert>
      )}

      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          aria-label="dynamic permissions tabs"
        >
          <Tab label="Role-Permissions Mapping" />
          <Tab label="Roles" />
          <Tab label="Permissions" />
          <Tab label="User-Role Assignment" />
        </Tabs>
      </Box>

      {/* Role-Permissions Mapping Tab */}
      <TabPanel value={tabValue} index={0}>
        <Card sx={{ mb: 3, p: 2 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Role-Permissions Mapping
          </Typography>

          {dynamicRoles.map((role) => (
            <Accordion key={role.id} sx={{ mb: 2 }}>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box
                  sx={{ display: "flex", alignItems: "center", width: "100%" }}
                >
                  <AdminPanelSettings
                    sx={{ mr: 1, color: getCategoryColor("settings") }}
                  />
                  <Typography variant="h6">{role.role_name}</Typography>
                  <Chip
                    size="small"
                    label={`${rolePermissions[role.id]?.length || 0} permissions`}
                    sx={{ ml: 2 }}
                  />
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Typography variant="subtitle1">
                    Assigned Permissions
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<Add />}
                    onClick={() => handleOpenAddPermissionDialog(role.id)}
                    disabled={
                      getAvailablePermissionsForRole(role.id).length === 0
                    }
                  >
                    Add Permission
                  </Button>
                </Box>

                {rolePermissions[role.id] &&
                  rolePermissions[role.id].length > 0 ? (
                  <List>
                    {rolePermissions[role.id].map((permissionId) => {
                      const permission = allDynamicPermissions.find(
                        (p) => p.id === permissionId,
                      );
                      if (!permission) return null;

                      return (
                        <ListItem key={permissionId} divider>
                          <ListItemIcon>
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: 40,
                                height: 40,
                                borderRadius: "50%",
                                backgroundColor:
                                  getCategoryColor(permission.category) + "20",
                                color: getCategoryColor(permission.category),
                              }}
                            >
                              {getPermissionCategoryIcon(permission.category)}
                            </Box>
                          </ListItemIcon>
                          <ListItemText
                            primary={permission.permission_name}
                            secondary={permission.description}
                          />
                          <Chip
                            size="small"
                            label={permission.category}
                            sx={{
                              backgroundColor:
                                getCategoryColor(permission.category) + "20",
                              color: getCategoryColor(permission.category),
                              mr: 2,
                            }}
                          />
                          <ListItemSecondaryAction>
                            <IconButton
                              edge="end"
                              aria-label="delete"
                              onClick={() =>
                                handleToggleRolePermission(
                                  role.id,
                                  permissionId,
                                )
                              }
                              color="error"
                            >
                              <Delete />
                            </IconButton>
                          </ListItemSecondaryAction>
                        </ListItem>
                      );
                    })}
                  </List>
                ) : (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ fontStyle: "italic", textAlign: "center", py: 2 }}
                  >
                    No permissions assigned to this role. Click "Add Permission"
                    to assign permissions.
                  </Typography>
                )}
              </AccordionDetails>
            </Accordion>
          ))}
        </Card>
      </TabPanel>

      {/* Roles Tab */}
      <TabPanel value={tabValue} index={1}>
        <Card sx={{ mb: 3, p: 2 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="h6">Roles</Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleCreateRole}
            >
              Create Role
            </Button>
          </Box>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Role Name</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Created At</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dynamicRoles.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell>{role.role_name}</TableCell>
                    <TableCell>{role.description}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={role.is_active ? "Active" : "Inactive"}
                        color={role.is_active ? "success" : "default"}
                        icon={role.is_active ? <CheckCircle /> : <Cancel />}
                      />
                    </TableCell>
                    <TableCell>
                      {new Date(role.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <IconButton
                        color="primary"
                        onClick={() => handleEditRole(role)}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        color="error"
                        onClick={() => handleDeleteRole(role.id)}
                      >
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </TabPanel>

      {/* Permissions Tab */}
      <TabPanel value={tabValue} index={2}>
        <Card sx={{ mb: 3, p: 2 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="h6">Permissions</Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleCreatePermission}
            >
              Create Permission
            </Button>
          </Box>

          <Grid container spacing={2}>
            {allDynamicPermissions.map((permission) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={permission.id}>
                <Card variant="outlined">
                  <CardContent>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: 40,
                          height: 40,
                          borderRadius: "50%",
                          backgroundColor:
                            getCategoryColor(permission.category) + "20",
                          mr: 1.5,
                          color: getCategoryColor(permission.category),
                        }}
                      >
                        {getPermissionCategoryIcon(permission.category)}
                      </Box>
                      <Typography variant="h6" component="div">
                        {permission.permission_name}
                      </Typography>
                    </Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 1 }}
                    >
                      {permission.description}
                    </Typography>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Chip
                        size="small"
                        label={permission.category}
                        sx={{
                          backgroundColor:
                            getCategoryColor(permission.category) + "20",
                          color: getCategoryColor(permission.category),
                        }}
                      />
                      <Box>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleEditPermission(permission)}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeletePermission(permission.id)}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Card>
      </TabPanel>

      {/* User-Role Assignment Tab */}
      <TabPanel value={tabValue} index={3}>
        <Card sx={{ mb: 3, p: 2 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            User-Role Assignment
          </Typography>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Legacy Role</TableCell>
                  <TableCell>Dynamic Role</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>{user.username}</TableCell>
                    <TableCell>{user.name}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={user.role}
                        color={
                          user.role === "admin"
                            ? "secondary"
                            : user.role === "cashier"
                              ? "primary"
                              : "default"
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {userRoles[user.id] ? (
                        <Chip
                          size="small"
                          label={
                            dynamicRoles.find(
                              (r) => r.id === userRoles[user.id],
                            )?.role_name || "Unknown Role"
                          }
                          color="success"
                        />
                      ) : (
                        <Chip size="small" label="No Role" color="default" />
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleAssignRole(user)}
                      >
                        Assign Role
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </TabPanel>

      {/* Role Dialog */}
      <Dialog
        open={showRoleDialog}
        onClose={() => setShowRoleDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{editingRole ? "Edit Role" : "Create Role"}</DialogTitle>
        <DialogContent>
          <TextField
            margin="normal"
            fullWidth
            label="Role Name"
            value={roleForm.role_name}
            onChange={(e) =>
              setRoleForm({ ...roleForm, role_name: e.target.value })
            }
          />
          <TextField
            margin="normal"
            fullWidth
            label="Description"
            multiline
            rows={3}
            value={roleForm.description}
            onChange={(e) =>
              setRoleForm({ ...roleForm, description: e.target.value })
            }
          />
          <FormControlLabel
            control={
              <Switch
                checked={roleForm.is_active}
                onChange={(e) =>
                  setRoleForm({ ...roleForm, is_active: e.target.checked })
                }
              />
            }
            label="Active"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowRoleDialog(false)}>Cancel</Button>
          <Button onClick={handleSaveRole} variant="contained">
            {editingRole ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Permission Dialog */}
      <Dialog
        open={showPermissionDialog}
        onClose={() => setShowPermissionDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingPermission ? "Edit Permission" : "Create Permission"}
        </DialogTitle>
        <DialogContent>
          <TextField
            margin="normal"
            fullWidth
            label="Permission Name"
            value={permissionForm.permission_name}
            onChange={(e) =>
              setPermissionForm({
                ...permissionForm,
                permission_name: e.target.value,
              })
            }
          />
          <TextField
            margin="normal"
            fullWidth
            label="Permission Identifier"
            value={permissionForm.permission_identifier}
            onChange={(e) =>
              setPermissionForm({
                ...permissionForm,
                permission_identifier: e.target.value,
              })
            }
          />
          <TextField
            margin="normal"
            fullWidth
            label="Description"
            multiline
            rows={3}
            value={permissionForm.description}
            onChange={(e) =>
              setPermissionForm({
                ...permissionForm,
                description: e.target.value,
              })
            }
          />
          <TextField
            margin="normal"
            fullWidth
            select
            label="Category"
            value={permissionForm.category}
            onChange={(e) =>
              setPermissionForm({ ...permissionForm, category: e.target.value })
            }
            SelectProps={{
              native: true,
            }}
          >
            <option value="general">General</option>
            <option value="users">Users</option>
            <option value="pos">POS</option>
            <option value="menu">Menu</option>
            <option value="play_area">Play Area</option>
            <option value="kitchen">Kitchen</option>
            <option value="members">Members</option>
            <option value="reports">Reports</option>
            <option value="settings">Settings</option>
            <option value="permissions">Permissions</option>
          </TextField>
          <FormControlLabel
            control={
              <Switch
                checked={permissionForm.is_active}
                onChange={(e) =>
                  setPermissionForm({
                    ...permissionForm,
                    is_active: e.target.checked,
                  })
                }
              />
            }
            label="Active"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowPermissionDialog(false)}>Cancel</Button>
          <Button onClick={handleSavePermission} variant="contained">
            {editingPermission ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Permission Dialog */}
      <Dialog
        open={addPermissionDialogOpen}
        onClose={handleCloseAddPermissionDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Permission to Role</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel id="permission-select-label">Permission</InputLabel>
            <Select
              labelId="permission-select-label"
              value={selectedPermissionToAdd}
              onChange={(e) => setSelectedPermissionToAdd(e.target.value)}
              label="Permission"
            >
              {selectedRoleForPermission &&
                getAvailablePermissionsForRole(selectedRoleForPermission).map(
                  (permission) => (
                    <MenuItem key={permission.id} value={permission.id}>
                      <Box sx={{ display: "flex", alignItems: "center" }}>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 24,
                            height: 24,
                            borderRadius: "50%",
                            backgroundColor:
                              getCategoryColor(permission.category) + "20",
                            color: getCategoryColor(permission.category),
                            mr: 1,
                          }}
                        >
                          {getPermissionCategoryIcon(permission.category)}
                        </Box>
                        {permission.permission_name}
                        <Chip
                          size="small"
                          label={permission.category}
                          sx={{
                            backgroundColor:
                              getCategoryColor(permission.category) + "20",
                            color: getCategoryColor(permission.category),
                            ml: 1,
                          }}
                        />
                      </Box>
                    </MenuItem>
                  ),
                )}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAddPermissionDialog}>Cancel</Button>
          <Button
            onClick={handleConfirmAddPermission}
            variant="contained"
            disabled={!selectedPermissionToAdd}
          >
            Add Permission
          </Button>
        </DialogActions>
      </Dialog>

      {/* User-Role Assignment Dialog */}
      <Dialog
        open={showUserDialog}
        onClose={() => setShowUserDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Assign Role to User</DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            User: <strong>{selectedUser?.name}</strong> (
            {selectedUser?.username})
          </Typography>
          <TextField
            margin="normal"
            fullWidth
            select
            label="Role"
            value={selectedUserRole}
            onChange={(e) => setSelectedUserRole(e.target.value)}
            SelectProps={{
              native: true,
            }}
          >
            <option value="">No Role</option>
            {dynamicRoles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.role_name}
              </option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowUserDialog(false)}>Cancel</Button>
          <Button onClick={handleSaveUserRole} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default DynamicPermissions;
