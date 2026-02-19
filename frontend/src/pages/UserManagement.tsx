import { useState, useEffect } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  CircularProgress,
  Avatar,
  Switch,
  FormControlLabel,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import {
  Edit,
  Delete,
  Add,
  Person,
  AdminPanelSettings,
  CreditCard,
  Restaurant,
  Kitchen,
  Visibility,
  VisibilityOff,
  Refresh as RefreshIcon,
  Security,
} from "@mui/icons-material";
import { API_BASE_URL } from "../config/api";
import { useAuth } from "../context/AuthContext";

// Define role details with icons and colors - will be loaded dynamically
const staticRoleDetails: Record<string, { name: string; icon: React.ReactNode; color: string }> = {
  admin: {
    name: "ผู้ดูแลระบบ",
    icon: <AdminPanelSettings />,
    color: "#ff6b9d",
  },
  cashier: {
    name: "พนักงานเก็บเงิน",
    icon: <CreditCard />,
    color: "#4ecdc4",
  },
  kitchen: {
    name: "พนักงานครัว",
    icon: <Kitchen />,
    color: "#ffd93d",
  },
  staff: {
    name: "พนักงานทั่วไป",
    icon: <Person />,
    color: "#9d84b7",
  },
};

// This will be populated with dynamic roles

interface Employee {
  id: string;
  name: string;
  username: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface CreateEmployeeForm {
  name: string;
  username: string;
  password: string;
  role: string;
  confirmPassword: string;
}

const UserManagement = () => {
  const {
    user,
    dynamicRoles,
    loadDynamicRoles,
    createDynamicRole,
    isAuthenticated,
  } = useAuth();
  const [roleDetails, setRoleDetails] = useState(staticRoleDetails);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteEmployeeId, setDeleteEmployeeId] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateEmployeeForm>({
    name: "",
    username: "",
    password: "",
    role: "staff",
    confirmPassword: "",
  });

  // Load dynamic roles and update role details
  useEffect(() => {
    const loadRolesAndUpdateDetails = async () => {
      console.log("UserManagement: Loading dynamic roles...");
      console.log("UserManagement: Current user:", user);
      console.log("UserManagement: User role:", user?.role);
      console.log("UserManagement: Is authenticated:", isAuthenticated);
      await loadDynamicRoles();
    };
    loadRolesAndUpdateDetails();
  }, []); // Remove loadDynamicRoles from dependencies to prevent infinite loop

  // Update roleDetails when dynamicRoles change
  useEffect(() => {
    if (dynamicRoles.length > 0) {
      const updatedRoleDetails = { ...staticRoleDetails };

      dynamicRoles.forEach((role) => {
        updatedRoleDetails[role.id] = {
          name: role.role_name,
          icon: <Security />,
          color: "#6c5ce7",
        };
      });

      setRoleDetails(updatedRoleDetails);
    }
  }, [dynamicRoles]);

  const fetchEmployees = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/auth/employees`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setEmployees(data.employees || []);
      } else {
        throw new Error("Failed to fetch employees");
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
      setError("ไม่สามารถดึงข้อมูลพนักงานได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  // Fetch employees on mount
  useEffect(() => {
    fetchEmployees();
  }, []);

  const resetForm = () => {
    setFormData({
      name: "",
      username: "",
      password: "",
      role: "staff",
      confirmPassword: "",
    });
    setShowPassword(false);
    setShowConfirmPassword(false);
    setEditMode(false);
    setSelectedEmployee(null);
  };

  const handleOpenDialog = (employee?: Employee) => {
    if (employee) {
      setEditMode(true);
      setSelectedEmployee(employee);
      setFormData({
        name: employee.name,
        username: employee.username,
        password: "",
        role: employee.role,
        confirmPassword: "",
      });
    } else {
      resetForm();
    }
    setDialogOpen(true);
    setError("");
    setSuccess("");
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    resetForm();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleChange = (e: SelectChangeEvent<string>) => {
    setFormData((prev) => ({ ...prev, role: e.target.value }));
  };

  const validateForm = () => {
    console.log("Validating form:", formData);
    if (!formData.name) {
      setError("กรุณากรอกชื่อพนักงาน");
      return false;
    }
    if (!formData.username) {
      setError("กรุณากรอกชื่อผู้ใช้");
      return false;
    }
    if (!editMode && !formData.password) {
      setError("กรุณากรอกรหัสผ่าน");
      return false;
    }
    if (formData.password && formData.password.length < 6) {
      setError("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return false;
    }
    if (formData.password && formData.password !== formData.confirmPassword) {
      console.log("Password mismatch detected!");
      console.log("Password:", JSON.stringify(formData.password));
      console.log("Confirm Password:", JSON.stringify(formData.confirmPassword));
      console.log("Password length:", formData.password.length);
      console.log("Confirm length:", formData.confirmPassword.length);
      console.log("Are equal:", formData.password === formData.confirmPassword);
      setError("รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน");
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");
      const endpoint = editMode
        ? `${API_BASE_URL}/auth/employees/${selectedEmployee?.id}`
        : `${API_BASE_URL}/auth/employees`;

      const method = editMode ? "PATCH" : "POST";
      const payload = editMode
        ? {
          name: formData.name,
          username: formData.username,
          role: formData.role,
          ...(formData.password && { password: formData.password }), // Only include password if it's changed
        }
        : {
          name: formData.name,
          username: formData.username,
          password: formData.password,
          role: formData.role === "create-new-role" ? "staff" : formData.role, // Use default role for new users
        };

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setSuccess(
          editMode
            ? "อัปเดตข้อมูลพนักงานเรียบร้อยแล้ว"
            : "เพิ่มพนักงานเรียบร้อยแล้ว",
        );
        handleCloseDialog();
        fetchEmployees();

        // If creating a new user and not using create-new-role, we should assign them a dynamic role
        if (!editMode && formData.role !== "create-new-role") {
          try {
            // Get user ID from response or refetch employees to get it
            await new Promise((resolve) => setTimeout(resolve, 500)); // Wait a bit for DB to update
            const updatedEmployeesResponse = await fetch(
              `${API_BASE_URL}/auth/employees`,
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
              },
            );

            if (!updatedEmployeesResponse.ok) {
              throw new Error("Failed to fetch updated employees");
            }

            const updatedEmployees = await updatedEmployeesResponse.json();

            const newEmployee = updatedEmployees.employees.find(
              (emp: Employee) => emp.username === formData.username,
            );
            if (newEmployee) {
              // Assign the selected role to the user
              await fetch(`${API_BASE_URL}/auth/user-dynamic-roles/assign`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
                body: JSON.stringify({
                  user_id: newEmployee.id,
                  role_id: formData.role,
                }),
              });

              setSuccess((prev) => prev + " และมอบหมายบทบาทเรียบร้อยแล้ว");
            }
          } catch (roleAssignError) {
            console.error("Error assigning dynamic role:", roleAssignError);
            setError(
              "เพิ่มพนักงานสำเร็จแต่มอบหมายบทบาทไม่สำเร็จ กรุณาทำด้วยตนเอง",
            );
          }
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to save employee");
      }
    } catch (error) {
      console.error("Error saving employee:", error);
      setError(
        error instanceof Error
          ? error.message
          : "ไม่สามารถบันทึกข้อมูลพนักงานได้ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDialogOpen = (id: string) => {
    setDeleteEmployeeId(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteDialogClose = () => {
    setDeleteDialogOpen(false);
    setDeleteEmployeeId(null);
  };

  const handleDeleteEmployee = async () => {
    if (!deleteEmployeeId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/auth/employees/${deleteEmployeeId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        setSuccess("ลบพนักงานเรียบร้อยแล้ว");
        handleDeleteDialogClose();
        fetchEmployees();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete employee");
      }
    } catch (error) {
      console.error("Error deleting employee:", error);
      setError(
        error instanceof Error
          ? error.message
          : "ไม่สามารถลบข้อมูลพนักงานได้ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleEmployeeStatus = async (id: string, isActive: boolean) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/auth/employees/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: isActive }),
      });

      if (response.ok) {
        setSuccess(`แก้ไขสถานะพนักงานเรียบร้อยแล้ว`);
        fetchEmployees();
      } else {
        const errorData = await response.json();
        throw new Error(
          errorData.message || "Failed to update employee status",
        );
      }
    } catch (error) {
      console.error("Error updating employee status:", error);
      setError(
        error instanceof Error
          ? error.message
          : "ไม่สามารถแก้ไขสถานะพนักงานได้ กรุณาลองใหม่อีกครั้ง",
      );
    }
  };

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
      <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box>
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
            จัดการพนักงาน
          </Typography>
          <Typography variant="subtitle1" sx={{ color: "#636e72" }}>
            เพิ่ม แก้ไข และจัดการข้อมูลพนักงานในระบบ
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => handleOpenDialog()}
          sx={{
            py: 1.2,
            px: 3,
            borderRadius: "1rem",
            background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
            "&:hover": {
              background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
            },
          }}
        >
          เพิ่มพนักงานใหม่
        </Button>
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

      <Card
        sx={{
          borderRadius: "1rem",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        }}
      >
        <CardContent sx={{ p: 0 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: "#f8f9fa" }}>
                  <TableCell sx={{ fontWeight: 600 }}>พนักงาน</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>ชื่อผู้ใช้</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>บทบาท</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>สถานะ</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>สร้างเมื่อ</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>จัดการ</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {employees.length > 0 ? (
                  employees.map((employee) => (
                    <TableRow key={employee.id} hover>
                      <TableCell>
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 2 }}
                        >
                          <Avatar
                            sx={{
                              backgroundColor:
                                roleDetails[
                                  employee.role as keyof typeof roleDetails
                                ]?.color || "#9d84b7",
                              width: 40,
                              height: 40,
                            }}
                          >
                            {roleDetails[
                              employee.role as keyof typeof roleDetails
                            ]?.icon || <Person />}
                          </Avatar>
                          <Box>
                            <Typography
                              variant="body1"
                              sx={{ fontWeight: 500 }}
                            >
                              {employee.name}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>{employee.username}</TableCell>
                      <TableCell>
                        <Chip
                          label={
                            roleDetails[
                              employee.role as keyof typeof roleDetails
                            ]?.name || employee.role
                          }
                          size="small"
                          sx={{
                            backgroundColor: `${roleDetails[
                              employee.role as keyof typeof roleDetails
                            ]?.color || "#9d84b7"
                              }20`,
                            color: `${roleDetails[
                              employee.role as keyof typeof roleDetails
                            ]?.color || "#9d84b7"
                              }`,
                            fontWeight: 500,
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={employee.is_active}
                              onChange={(e) =>
                                toggleEmployeeStatus(
                                  employee.id,
                                  e.target.checked,
                                )
                              }
                              disabled={employee.id === user?.id} // Can't deactivate yourself
                            />
                          }
                          label={employee.is_active ? "ใช้งาน" : "ปิดใช้งาน"}
                        />
                      </TableCell>
                      <TableCell>
                        {new Date(employee.created_at).toLocaleDateString(
                          "th-TH",
                        )}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: "flex" }}>
                          <IconButton
                            size="small"
                            onClick={() => handleOpenDialog(employee)}
                            sx={{ mr: 1 }}
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDeleteDialogOpen(employee.id)}
                            disabled={employee.id === user?.id} // Can't delete yourself
                          >
                            <Delete />
                          </IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        ไม่มีข้อมูลพนักงานในระบบ
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Add/Edit Employee Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editMode ? "แก้ไขข้อมูลพนักงาน" : "เพิ่มพนักงานใหม่"}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                name="name"
                label="ชื่อพนักงาน"
                fullWidth
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                name="username"
                label="ชื่อผู้ใช้"
                fullWidth
                value={formData.username}
                onChange={handleInputChange}
                required
                disabled={editMode} // Don't allow changing username in edit mode
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth required>
                <InputLabel>บทบาท</InputLabel>
                <Select
                  name="role"
                  value={formData.role}
                  onChange={handleRoleChange}
                  label="บทบาท"
                >
                  {/* First show static role options */}
                  {Object.entries(staticRoleDetails).map(([key, details]) => (
                    <MenuItem key={key} value={key}>
                      <Box
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                      >
                        <Box sx={{ color: details.color }}>{details.icon}</Box>
                        {details.name}
                      </Box>
                    </MenuItem>
                  ))}

                  {/* Add divider as a disabled MenuItem */}
                  {dynamicRoles.length > 0 && (
                    <MenuItem disabled>
                      <Divider sx={{ width: "100%", my: 1 }} />
                    </MenuItem>
                  )}

                  {/* Add label as a disabled MenuItem */}
                  {dynamicRoles.length > 0 && (
                    <MenuItem disabled>
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: "bold",
                          color: "#636e72",
                        }}
                      >
                        บทบาทแบบไดนามิก
                      </Typography>
                    </MenuItem>
                  )}

                  {/* Then show dynamic roles */}
                  {dynamicRoles.map((role) => (
                    <MenuItem key={role.id} value={role.id}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <Box sx={{ color: "#6c5ce7" }}>
                          <Security />
                        </Box>
                        {role.role_name}
                      </Box>
                    </MenuItem>
                  ))}

                  {/* Add option to create new role */}
                  <Divider />
                  <MenuItem value="create-new-role">
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Add />
                      สร้างบทบาทใหม่
                    </Box>
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                name="password"
                label={
                  editMode ? "รหัสผ่านใหม่ (ถ้าต้องการเปลี่ยน)" : "รหัสผ่าน"
                }
                type={showPassword ? "text" : "password"}
                fullWidth
                value={formData.password}
                onChange={handleInputChange}
                required={!editMode}
                InputProps={{
                  endAdornment: (
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  ),
                }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                name="confirmPassword"
                label="ยืนยันรหัสผ่าน"
                type={showConfirmPassword ? "text" : "password"}
                fullWidth
                value={formData.confirmPassword}
                onChange={handleInputChange}
                required={!editMode}
                InputProps={{
                  endAdornment: (
                    <IconButton
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  ),
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={handleCloseDialog}>ยกเลิก</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={saving}
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #ff5a8d 0%, #8d74a7 100%)",
              },
            }}
          >
            {saving ? (
              <CircularProgress size={20} />
            ) : editMode ? (
              "แก้ไข"
            ) : (
              "เพิ่ม"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={handleDeleteDialogClose}>
        <DialogTitle>ยืนยันการลบพนักงาน</DialogTitle>
        <DialogContent>
          <Typography>
            คุณต้องการลบพนักงานนี้ใช่หรือไม่?
            การดำเนินการนี้ไม่สามารถย้อนกลับได้
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={handleDeleteDialogClose}>ยกเลิก</Button>
          <Button
            onClick={handleDeleteEmployee}
            variant="contained"
            color="error"
            disabled={saving}
          >
            {saving ? <CircularProgress size={20} /> : "ลบ"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default UserManagement;
