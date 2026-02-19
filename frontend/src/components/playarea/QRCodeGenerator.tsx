import React, { useState, useRef, useCallback } from "react";
import QRCode from "qrcode";
import html2canvas from "html2canvas";
import {
  Button,
  Box,
  Typography,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Paper,
  CircularProgress,
  Alert,
  Stack,
  Grid,
  InputAdornment,
  MenuItem,
} from "@mui/material";
import { FormatListNumbered, Download, Print, AccessTime } from "@mui/icons-material";
import { createPlayAreaQrCode } from "../../services/apiService";
import type { PlayPackage } from "../../services/apiService";

interface QRCodeGeneratorProps {
  open: boolean;
  onClose: () => void;
  areaId: string;
  areaName: string;
  onSave?: (data: { code: string; areaId: string; areaName: string }) => void;
  packages: PlayPackage[];
  initialNumber?: string;
  stickerSize?: string;
}

const QRCodeGenerator: React.FC<QRCodeGeneratorProps> = ({
  open,
  onClose,
  areaId,
  areaName,
  onSave,
  packages,
  initialNumber,
  stickerSize = "5x3",
}) => {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");
  const [number, setNumber] = useState<string>(initialNumber || "001");
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [qrSize, setQrSize] = useState<number>(200);
  const [numberSize, setNumberSize] = useState<number>(24);
  const [loading, setLoading] = useState<boolean>(false);
  const [usedNumbers, setUsedNumbers] = useState<Set<string>>(() => {
    // Load used numbers from localStorage with today's date
    const today = new Date().toLocaleDateString("en-GB").replace(/\//g, "");
    const stored = localStorage.getItem(`used_qr_numbers_${today}_${areaId}`);
    if (stored) {
      try {
        return new Set(JSON.parse(stored));
      } catch {
        return new Set<string>();
      }
    }
    return new Set<string>();
  });
  const [numberError, setNumberError] = useState<string>("");

  const getNextAvailableNumber = (): string => {
    if (usedNumbers.size === 0) return "001";

    const numbers = Array.from(usedNumbers)
      .map(n => parseInt(n))
      .filter(n => !isNaN(n))
      .sort((a, b) => a - b);

    const maxNumber = numbers.length > 0 ? numbers[numbers.length - 1] : 0;
    const nextNumber = maxNumber + 1;

    if (nextNumber > 999) return "001";
    return nextNumber.toString().padStart(3, "0");
  };

  const getTodayPrefix = () => {
    const today = new Date();
    const day = today.getDate().toString().padStart(2, "0");
    const month = (today.getMonth() + 1).toString().padStart(2, "0");
    const year = today.getFullYear().toString().slice(-2);
    return `${day}${month}${year}`;
  };

  const generateQRCode = useCallback(async () => {
    try {
      setLoading(true);
      // Get today's date prefix
      const todayPrefix = getTodayPrefix();

      // Determine Zone Code (A for Little Kid, B for Big Kid)
      let zoneCode = "A";
      if (areaName.includes("Big") || areaName.includes("โต")) {
        zoneCode = "B";
      } else if (areaName.includes("Little") || areaName.includes("เล็ก")) {
        zoneCode = "A";
      }

      // Format: NNN-DDMMYYZ (e.g., 001-261125A)
      const fullNumber = `${number}-${todayPrefix}${zoneCode}`;

      // Create data that includes area info, package, date prefix, and unique number
      const qrData = {
        areaId,
        areaName,
        packageName: `${durationMinutes} นาที`,
        packageDuration: durationMinutes,
        number: fullNumber,
        timestamp: new Date().toISOString(),
      };

      // Generate QR code
      const url = await QRCode.toDataURL(JSON.stringify(qrData), {
        errorCorrectionLevel: "H",
        width: qrSize,
        margin: 0,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      });

      setQrCodeDataUrl(url);
    } catch (error) {
      console.error("Error generating QR code:", error);
      alert("เกิดข้อผิดพลาดในการสร้าง QR code");
    } finally {
      setLoading(false);
    }
  }, [
    areaId,
    areaName,
    number,
    durationMinutes,
    qrSize,
    usedNumbers,
  ]);

  // Regenerate QR when duration or other factors change
  React.useEffect(() => {
    if (open) {
      generateQRCode();
    }
  }, [open, number, durationMinutes, generateQRCode]);

  const clearUsedNumbers = () => {
    setUsedNumbers(new Set());
    // Clear today's used numbers
    const today = new Date().toLocaleDateString("en-GB").replace(/\//g, "");
    localStorage.removeItem(`used_qr_numbers_${today}_${areaId}`);
  };

  const handleNumberChange = (value: string) => {
    // Validate input to be 001-999
    const num = parseInt(value);
    if (!isNaN(num) && num >= 1 && num <= 999) {
      const paddedNum = num.toString().padStart(3, "0");
      setNumber(paddedNum);
      if (usedNumbers.has(paddedNum)) {
        setNumberError("หมายเลขนี้ถูกใช้แล้ว");
      } else {
        setNumberError("");
      }
    } else if (value === "") {
      setNumber("");
      setNumberError("");
    }
  };

  const downloadQRCode = async () => {
    if (!qrCodeRef.current || !qrCodeDataUrl) return;

    try {
      setLoading(true);
      const canvas = await html2canvas(qrCodeRef.current, {
        backgroundColor: "#ffffff",
        scale: 4, // High quality for printing
      });
      const dataUrl = canvas.toDataURL("image/png");

      // Create a link element to download the image
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `QR-${areaName}-${number}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error downloading QR code:", error);
      alert("เกิดข้อผิดพลาดในการดาวน์โหลด QR code");
    } finally {
      setLoading(false);
    }
  };

  const printQRCode = async () => {
    if (!qrCodeRef.current || !qrCodeDataUrl) return;

    try {
      setLoading(true);
      const canvas = await html2canvas(qrCodeRef.current, {
        backgroundColor: "#ffffff",
        scale: 4, // High quality for printing
      });
      const dataUrl = canvas.toDataURL("image/png");
      const base64Data = dataUrl.split(",")[1];

      // Send to local print server (matching POS style)
      const printServerUrl = `http://onederlandpos.local:5555/print_sticker`;
      const response = await fetch(printServerUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          img: base64Data,
          size: stickerSize
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to send print command to local server");
      }

      alert("✅ สั่งพิมพ์เรียบร้อยแล้ว");
    } catch (error) {
      console.error("Error printing QR code:", error);
      alert("เกิดข้อผิดพลาดในการพิมพ์: " + (error instanceof Error ? error.message : "ไม่สามารถเชื่อมต่อกับเครื่องพิมพ์ได้"));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!qrCodeDataUrl || !!numberError) return;

    try {
      setLoading(true);
      const todayPrefix = getTodayPrefix();

      // Determine Zone Code (A for Little Kid, B for Big Kid)
      let zoneCode = "A";
      if (areaName.includes("Big") || areaName.includes("โต")) {
        zoneCode = "B";
      } else if (areaName.includes("Little") || areaName.includes("เล็ก")) {
        zoneCode = "A";
      }

      // New Format: NNN-DDMMYYZ (e.g., 001-261125A)
      const fullNumber = `${number}-${todayPrefix}${zoneCode}`;

      console.log("🔍 QR Code Generator - Starting save:", {
        fullNumber,
        areaId,
        areaName,
        durationMinutes,
      });

      // Save to DB via API
      console.log("📡 Calling API to create QR code...");
      await createPlayAreaQrCode(fullNumber, areaId, {
        duration_minutes: durationMinutes,
      });
      console.log("✅ QR Code creation successful!");

      // Mark this number as used locally
      const newUsedNumbers = new Set([...usedNumbers, number]);
      setUsedNumbers(newUsedNumbers);

      // Save to localStorage with today's date
      const today = new Date().toLocaleDateString("en-GB").replace(/\//g, "");
      localStorage.setItem(
        `used_qr_numbers_${today}_${areaId}`,
        JSON.stringify([...newUsedNumbers]),
      );

      if (onSave) {
        onSave({
          code: fullNumber,
          areaId,
          areaName,
        });

        // Dispatch event to refresh today's QR codes in parent component
        window.dispatchEvent(
          new CustomEvent("refresh-today-qrcodes", {
            detail: { areaId, code: fullNumber },
          }),
        );
      }

      // Auto-increment to next available number and close
      setNumber(getNextAvailableNumber());
      onClose();
    } catch (error) {
      console.error("Error saving QR Code:", error);
      alert(
        `เกิดข้อผิดพลาดในการบันทึก QR code: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      setLoading(false);
    }
  };

  const qrCodeRef = useRef<HTMLDivElement>(null);

  // Generate default number when dialog opens
  React.useEffect(() => {
    if (open) {
      // If initialNumber is provided (from backend), use it
      if (initialNumber) {
        setNumber(initialNumber);
      } else {
        // Otherwise generate next available from local storage
        const nextNum = getNextAvailableNumber();
        setNumber(nextNum);
      }
      setNumberError(""); // Reset error on open
      setDurationMinutes(60); // Reset duration to 1 hour
    }
  }, [open, initialNumber]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{
          background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
          color: "white",
          fontWeight: 700,
        }}
      >
        สร้าง QR Code สำหรับ: {areaName}
      </DialogTitle>
      <DialogContent sx={{ background: "#f8f9fa", p: 3 }}>
        <Grid container spacing={3} sx={{ mt: 1 }}>
          {/* Left Panel: Controls */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={3}>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: "1rem" }}>
                <Typography variant="h6" gutterBottom>
                  กำหนดเวลาเล่น
                </Typography>
                <TextField
                  fullWidth
                  select
                  label="เวลาเล่น"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  variant="outlined"
                  helperText="เลือกเวลาเล่นที่ต้องการ"
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <AccessTime />
                        </InputAdornment>
                      ),
                    },
                  }}
                >
                  {[1, 2, 3, 4, 5].map((hour) => (
                    <MenuItem key={hour} value={hour * 60}>
                      {hour} ชั่วโมง
                    </MenuItem>
                  ))}
                </TextField>
              </Paper>

              <Paper variant="outlined" sx={{ p: 3, borderRadius: "1rem" }}>
                <Typography variant="h6" gutterBottom>
                  เลือกหมายเลข QR Code
                </Typography>
                <TextField
                  label="หมายเลข (001-999)"
                  value={number}
                  onChange={(e) => handleNumberChange(e.target.value)}
                  variant="outlined"
                  fullWidth
                  inputProps={{ maxLength: 3 }}
                  sx={{ mb: 2 }}
                  error={!!numberError}
                  helperText={numberError || "เลข 3 หลักที่จะแสดงบน QR code"}
                />
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="outlined"
                    onClick={() => setNumber(getNextAvailableNumber())}
                    startIcon={<FormatListNumbered />}
                  >
                    หมายเลขถัดไป
                  </Button>
                  <Button
                    variant="outlined"
                    color="warning"
                    onClick={clearUsedNumbers}
                  >
                    ล้างทั้งหมด
                  </Button>
                </Stack>
              </Paper>


            </Stack>
          </Grid>

          {/* Right Panel: Preview */}
          <Grid size={{ xs: 12, md: 7 }} sx={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
            <Paper
              ref={qrCodeRef}
              sx={{
                p: 0,
                pl: stickerSize === "7.5x5" ? "0.5cm" : "0.3cm",
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "flex-start",
                backgroundColor: "white",
                borderRadius: "4px",
                width: stickerSize === "7.5x5" ? "7.5cm" : "5cm",
                height: stickerSize === "7.5x5" ? "5cm" : "3cm",
                margin: "0 auto",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                boxSizing: "border-box",
                overflow: "hidden",
                border: "none",
                // Print specific styles
                "@media print": {
                  width: stickerSize === "7.5x5" ? "7.5cm" : "5cm",
                  height: stickerSize === "7.5x5" ? "5cm" : "3cm",
                }
              }}
            >
              {loading && <CircularProgress />}
              {!loading && qrCodeDataUrl && (
                <>
                  <Box sx={{ width: stickerSize === "7.5x5" ? "4.2cm" : "2.4cm", height: stickerSize === "7.5x5" ? "4.2cm" : "2.4cm", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, p: "0.1cm" }}>
                    <img
                      src={qrCodeDataUrl}
                      alt="QR Code"
                      style={{
                        width: "100%",
                        height: "100%",
                        display: "block",
                        objectFit: "contain",
                      }}
                    />
                  </Box>
                  <Box sx={{ ml: "0.15cm", flexGrow: 1, textAlign: "left", overflow: "hidden", pr: "0.2cm" }}>
                    <Typography
                      sx={{
                        fontWeight: "bold",
                        color: "black",
                        fontSize: stickerSize === "7.5x5" ? "28pt" : "18pt",
                        mb: "0.05cm",
                        lineHeight: 1,
                        fontFamily: "monospace"
                      }}
                    >
                      {number}
                    </Typography>
                    <Typography
                      sx={{
                        fontWeight: stickerSize === "7.5x5" ? 700 : 800,
                        color: "black",
                        mb: "0.05cm",
                        lineHeight: 1.1,
                        fontSize: stickerSize === "7.5x5" ? "14pt" : "9pt",
                        overflow: "hidden",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        textOverflow: "ellipsis"
                      }}
                    >
                      {areaName}
                    </Typography>
                    <Typography sx={{ color: "#333", fontWeight: 600, mb: "0.02cm", fontSize: stickerSize === "7.5x5" ? "12pt" : "7.5pt" }}>
                      เวลา: {durationMinutes} น.
                    </Typography>
                    <Typography sx={{ color: "#555", fontWeight: 500, fontSize: stickerSize === "7.5x5" ? "11pt" : "7pt" }}>
                      {new Date().toLocaleDateString("th-TH")} {new Date().toLocaleTimeString("th-TH", { hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                  </Box>
                </>
              )}
            </Paper>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ p: 2, background: "#f8f9fa" }}>
        <Button onClick={onClose} color="inherit">
          ยกเลิก
        </Button>
        <Button
          onClick={printQRCode}
          color="info"
          startIcon={<Print />}
          disabled={loading || !qrCodeDataUrl}
        >
          พิมพ์สติ๊กเกอร์
        </Button>
        <Button
          onClick={downloadQRCode}
          color="inherit"
          startIcon={<Download />}
          disabled={loading || !qrCodeDataUrl}
        >
          ดาวน์โหลด
        </Button>
        {onSave && (
          <Button
            onClick={handleSave}
            disabled={
              loading || !qrCodeDataUrl || !!numberError
            }
            variant="contained"
            sx={{
              background: "linear-gradient(135deg, #ff6b9d 0%, #9d84b7 100%)",
            }}
          >
            บันทึกและปิด
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default QRCodeGenerator;
