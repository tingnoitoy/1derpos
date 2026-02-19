import React, { useState, useEffect, useRef } from "react";
import {
  Button,
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  ToggleButton,
  ToggleButtonGroup,
  Alert,
  CircularProgress,
  Paper,
  MenuItem,
  InputAdornment,
  TextField,
} from "@mui/material";
import { Camera, AccessTime } from "@mui/icons-material";
import jsQR from "jsqr";
import { playCheckInWithQR } from "../../services/apiService";

interface CheckInScannerProps {
  open: boolean;
  onClose: () => void;
  onCheckIn: (data: {
    areaId: string;
    packageId: string;
    customerName: string;
    customerPhone: string;
    code: string;
    duration_minutes?: number;
    checkin_time?: string;
  }) => void;
  areas: Array<{
    id: string;
    name: string;
  }>;
  packages: Array<{
    id: string;
    name: string;
    duration_minutes?: number | null;
  }>;
  existingQRCodes: Array<{
    id: string;
    code: string;
    area_name: string;
    package_name: string;
    customer_name?: string;
    customer_phone?: string;
    created_at: string;
  }>;
}

export default function CheckInScanner({
  open,
  onClose,
  onCheckIn,
  areas,
  packages,
}: CheckInScannerProps) {
  const [inputMode, setInputMode] = useState<"scan">("scan");
  const [qrData, setQrData] = useState<string>("");
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [checkInTimeSelection, setCheckInTimeSelection] = useState("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scanningIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      setVideoStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      // Start scanning for QR codes
      scanningIntervalRef.current = setInterval(scanQRCode, 500);
    } catch (err) {
      console.error("Camera access error:", err);
      setError("ไม่สามารถเข้าถึงกล้องได้ กรุณาใช้โหมดอื่น");
    }
  };

  const stopCamera = () => {
    if (scanningIntervalRef.current) {
      clearInterval(scanningIntervalRef.current);
      scanningIntervalRef.current = null;
    }
    if (videoStream) {
      videoStream.getTracks().forEach((track) => track.stop());
      setVideoStream(null);
    }
  };

  const scanQRCode = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (!context) return;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image data
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);

    // Use jsQR to decode QR code
    const code = jsQR(imageData.data, imageData.width, imageData.height);

    if (code) {
      setQrData(code.data);
      stopCamera(); // Stop scanning once a code is found
    }
  };

  const handleQRDataSubmit = async (dataToUse?: string) => {
    const rawData = dataToUse || qrData;
    if (!rawData) {
      setError("ไม่พบ QR Code");
      return;
    }

    let codeToUse = rawData;

    // Check if it's JSON
    try {
      const parsed = JSON.parse(rawData);
      if (parsed.number) {
        codeToUse = parsed.number;
      }
    } catch {
      // Not JSON, use as is
    }

    try {
      setLoading(true);

      // Merge HH:mm with today's date
      let checkInTimeIso = "";
      if (checkInTimeSelection) {
        const [hours, minutes] = checkInTimeSelection.split(":");
        const d = new Date();
        d.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        checkInTimeIso = d.toISOString();
      }

      // Use the QR code for check-in
      await playCheckInWithQR({
        qr_code: codeToUse,
        checkin_time: checkInTimeIso,
      });

      alert(`✅ Check-in สำเร็จ!\nหมายเลข: ${codeToUse}`);

      // Call the parent component's onCheckIn to refresh data
      onCheckIn({
        areaId: "", // Backend handles this
        packageId: "", // Backend handles this
        customerName: "",
        customerPhone: "",
        code: codeToUse,
        checkin_time: checkInTimeIso,
      });

      handleClose();
    } catch (err: unknown) {
      console.error("Check-in failed:", err);
      const errorMessage =
        err instanceof Error ? err.message : "ไม่สามารถ Check-in ได้";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    stopCamera();
    onClose();
    setQrData("");
    setError("");
    setLoading(false);
  };

  // Start camera when dialog opens
  useEffect(() => {
    if (open) {
      startCamera();

      // Set default check-in time to now
      const now = new Date();
      const formattedTime = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      setCheckInTimeSelection(formattedTime);

    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>สแกน QR Code เพื่อเช็คอิน</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {loading && (
            <Box sx={{ display: "flex", justifyContent: "center", my: 2 }}>
              <CircularProgress />
            </Box>
          )}

          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <Typography variant="body1" gutterBottom>
              จัด QR Code ให้อยู่ในกรอบเพื่อทำการสแกน
            </Typography>

            <Paper
              variant="outlined"
              sx={{
                position: "relative",
                width: "100%",
                maxWidth: 400,
                height: 300,
                overflow: "hidden",
                mb: 2,
                borderRadius: "1rem",
              }}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
              <canvas ref={canvasRef} style={{ display: "none" }} />
              <Box
                sx={{
                  position: "absolute",
                  top: "20%",
                  left: "20%",
                  right: "20%",
                  bottom: "20%",
                  border: "2px solid #ff6b9d",
                  borderRadius: "1rem",
                  pointerEvents: "none",
                  boxShadow: "0 0 0 1000px rgba(0,0,0,0.5)",
                }}
              />
            </Paper>

            {qrData && (
              <Box sx={{ width: "100%", mb: 2 }}>
                <Alert severity="success" sx={{ mb: 2 }}>สแกนพบ: {qrData.length > 20 ? "QR Data" : qrData}</Alert>

                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>
                  เวลาเช็คอิน:
                </Typography>
                <TextField
                  fullWidth
                  type="time"
                  value={checkInTimeSelection}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCheckInTimeSelection(e.target.value)}
                  variant="outlined"
                  sx={{ mb: 2 }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <AccessTime />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Button
                  variant="contained"
                  fullWidth
                  sx={{
                    mt: 2,
                    background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)"
                  }}
                  onClick={() => handleQRDataSubmit()}
                  disabled={loading}
                >
                  {loading ? "กำลังดำเนินการ..." : "ยืนยัน Check-in"}
                </Button>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={handleClose} color="inherit">ยกเลิก</Button>
      </DialogActions>
    </Dialog>
  );
}
