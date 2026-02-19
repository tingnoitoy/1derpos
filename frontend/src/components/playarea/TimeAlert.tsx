import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Chip,
  List,
  ListItem,
  ListItemText,
  Alert,
  Switch,
  FormControlLabel,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  LinearProgress,
  Fade,
  Paper,
  useTheme,
} from "@mui/material";
import {
  AccessTime,
  NotificationsActive,
  NotificationsOff,
  Settings,
  Error,
  Refresh,
} from "@mui/icons-material";
import type { ActiveSession } from "../../services/apiService";

interface TimeAlertProps {
  sessions: ActiveSession[];
  onRefresh?: () => void;
}

interface AlertConfig {
  enabled: boolean;
}

const TimeAlert: React.FC<TimeAlertProps> = ({ sessions, onRefresh }) => {
  const theme = useTheme();
  const [alertConfig, setAlertConfig] = useState<AlertConfig>(() => ({
    enabled: localStorage.getItem("playAreaAlertsEnabled") !== "false",
  }));

  const handleToggleAlerts = (enabled: boolean) => {
    setAlertConfig({ enabled });
    localStorage.setItem("playAreaAlertsEnabled", enabled.toString());
  };

  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [expiredSessions, setExpiredSessions] = useState<ActiveSession[]>([]);

  // Check sessions
  const checkSessions = useCallback(() => {
    const now = new Date();
    const expired: ActiveSession[] = [];

    sessions.forEach((session) => {
      // Basic validation
      if (!session.check_in_time) return;

      const duration = session.package_duration_minutes || 60; // Default to 60 if missing

      const checkInTime = new Date(session.check_in_time);
      const elapsedMinutes = Math.floor(
        (now.getTime() - checkInTime.getTime()) / (1000 * 60),
      );
      const remainingMinutes = duration - elapsedMinutes;

      // If time is up (remaining <= 0)
      if (remainingMinutes <= 0) {
        expired.push(session);
      }
    });

    setExpiredSessions(expired);
  }, [sessions]);

  // Interval for real-time checking (every 5 seconds)
  useEffect(() => {
    // Run immediately when sessions update or mount
    checkSessions();

    const intervalId = setInterval(() => {
      checkSessions();
    }, 5000); // Check every 5 seconds

    return () => clearInterval(intervalId);
  }, [checkSessions]);

  // Calculate remaining time
  const calculateRemainingTime = (
    checkInTime: string,
    durationMinutes: number,
  ): number => {
    const now = new Date();
    const checkIn = new Date(checkInTime);
    const elapsedMinutes = Math.floor(
      (now.getTime() - checkIn.getTime()) / (1000 * 60),
    );
    return Math.max(0, durationMinutes - elapsedMinutes);
  };

  return (
    <Paper sx={{ p: 2, mt: 2 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2,
        }}
      >
        <Typography variant="h6" sx={{ display: "flex", alignItems: "center" }}>
          {alertConfig.enabled ? <NotificationsActive color="primary" /> : <NotificationsOff color="action" />}
          <Box component="span" sx={{ ml: 1, fontWeight: "bold" }}>
            ระบบแจ้งเตือน (เสียง AI)
          </Box>
        </Typography>

        <Box>
          <Tooltip title="รีเฟรชข้อมูล">
            <IconButton onClick={onRefresh}>
              <Refresh />
            </IconButton>
          </Tooltip>

          <Tooltip title="ตั้งค่า">
            <IconButton onClick={() => setConfigDialogOpen(true)}>
              <Settings />
            </IconButton>
          </Tooltip>

          <Switch
            checked={alertConfig.enabled}
            onChange={(e) => handleToggleAlerts(e.target.checked)}
          />
        </Box>
      </Box>

      {!alertConfig.enabled ? (
        <Alert severity="info" sx={{ borderRadius: 2 }}>ระบบแจ้งเตือนถูกปิดอยู่</Alert>
      ) : expiredSessions.length === 0 ? (
        <Alert severity="success" icon={<AccessTime />} sx={{ borderRadius: 2 }}>
          ทุกอย่างเรียบร้อย ยังไม่มีใครหมดเวลา
        </Alert>
      ) : (
        <Box>
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2, fontWeight: 'bold' }}>
            มี {expiredSessions.length} คนที่หมดเวลาแล้ว!
          </Alert>

          <List disablePadding>
            {expiredSessions.map((session) => {
              const remainingMinutes =
                session.check_in_time && session.package_duration_minutes
                  ? calculateRemainingTime(
                    session.check_in_time,
                    session.package_duration_minutes,
                  )
                  : 0;

              return (
                <Fade in key={session.id}>
                  <ListItem
                    sx={{
                      borderLeft: `4px solid ${theme.palette.error.main}`,
                      mb: 1.5,
                      borderRadius: 2,
                      bgcolor: '#fff0f0',
                      boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                    }}
                  >
                    <ListItemText
                      primary={
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Typography variant="h6" fontWeight="800" color="error">
                            {session.kid_name || "ผู้เล่น"}
                          </Typography>
                          <Chip
                            icon={<Error />}
                            label="หมดเวลา"
                            color="error"
                            variant="filled"
                            size="small"
                          />
                        </Box>
                      }
                      secondary={
                        <Box sx={{ mt: 1 }}>
                          <Typography variant="body2" sx={{ color: '#444' }}>
                            ⏰ เข้า: {new Date(session.check_in_time).toLocaleTimeString("th-TH", { hour: '2-digit', minute: '2-digit' })} น. |
                            ⏱️ แพ็กเกจ: {session.package_duration_minutes} นาที
                          </Typography>
                          <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
                            โซน: {session.area_name || `โซน ${session.area_id}`} (#{session.tracker_id})
                          </Typography>

                          <LinearProgress
                            variant="determinate"
                            value={100}
                            sx={{ mt: 1.5, height: 8, borderRadius: 4 }}
                            color="error"
                          />
                        </Box>
                      }
                    />
                  </ListItem>
                </Fade>
              );
            })}
          </List>
        </Box>
      )}

      {/* Configuration Dialog - Simplified */}
      <Dialog
        open={configDialogOpen}
        onClose={() => setConfigDialogOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold' }}>ตั้งค่าการแจ้งเตือน</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <Typography variant="body1" gutterBottom>
              ระบบจะทำการตรวจสอบเวลาทุกๆ 30 วินาที และจะแจ้งเตือนด้วยเสียงพูด AI (ภาษาไทย) เมื่อเวลาของผู้เล่นหมดลง
            </Typography>

            <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 2 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={alertConfig.enabled}
                    onChange={(e) => handleToggleAlerts(e.target.checked)}
                  />
                }
                label="เปิดใช้งานเสียงแจ้งเตือนอัตโนมัติ"
              />
            </Box>

            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
              <Button
                variant="outlined"
                startIcon={<NotificationsActive />}
                onClick={() => {
                  const utterance = new SpeechSynthesisUtterance("ทดสอบระบบเสียงแจ้งเตือนค่ะ");
                  utterance.lang = "th-TH";
                  window.speechSynthesis.speak(utterance);
                }}
                size="small"
              >
                ทดสอบเสียงพูด
              </Button>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfigDialogOpen(false)}>ปิด</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default TimeAlert;
