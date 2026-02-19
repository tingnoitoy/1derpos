import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import QRCode from "qrcode";
import html2canvas from "html2canvas";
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
  Paper,
  Grid,
  Chip,
  Alert,
  CircularProgress,
  Divider,
  Avatar,
  IconButton,
  Tooltip,
  InputAdornment,
  MenuItem,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
} from "@mui/material";
import {
  Add,
  Timer,
  ChildCare,
  EscalatorWarning,
  QrCodeScanner,
  FormatListNumbered,
  Print,
  Download,
  CheckCircle,
  VolumeUp,
  AccessTime,
  Delete,
} from "@mui/icons-material";
import {
  getPlayAreasCapacity,
  getPlayPackages,
  getCustomers,
  getActivePlaySessions,
  getTodayQRCode,
  playCheckInWithQR,
  playCheckOut,
  getNextQRNumber,
  deletePlayAreaQrCode,
  type PlayArea as PlayAreaType,
  type PlayAreaWithCapacity,
  type PlayPackage,
  type ActiveSession,
} from "../services/apiService";
import QRCodeGenerator from "../components/playarea/QRCodeGenerator";
import CheckInScanner from "../components/playarea/CheckInScanner";
import TimeAlert from "../components/playarea/TimeAlert";
import { API_BASE_URL, API_ENDPOINTS } from "../config/api";


const QRPrintPreview = ({ qr, size = "5x3" }: { qr: any, size?: string }) => {
  const [qrUrl, setQrUrl] = useState("");
  const isLarge = size === "7.5x5";
  const [width, height] = isLarge ? ["7.5cm", "5cm"] : ["5cm", "3cm"];

  useEffect(() => {
    if (qr) {
      const generate = async () => {
        // Determine Zone Code (A for Little Kid, B for Big Kid)
        let zoneCode = "A";
        if (qr.area_name.includes("Big") || qr.area_name.includes("โต")) {
          zoneCode = "B";
        } else if (qr.area_name.includes("Little") || qr.area_name.includes("เล็ก")) {
          zoneCode = "A";
        }

        // Use the format DDMMYY from the full code if available, or current date prefix
        // Actually, the 'qr.code' might already contain the zone, but we want to be safe
        // Let's use the standard prefix logic
        const getTodayPrefix = () => {
          const today = new Date();
          const day = today.getDate().toString().padStart(2, "0");
          const month = (today.getMonth() + 1).toString().padStart(2, "0");
          const year = today.getFullYear().toString().slice(-2);
          return `${day}${month}${year}`;
        };
        const todayPrefix = getTodayPrefix();
        const numberOnly = qr.code.split("-")[0];
        const fullNumber = `${numberOnly}-${todayPrefix}${zoneCode}`;

        const qrData = {
          areaId: qr.area_id,
          areaName: qr.area_name,
          packageName: qr.package_name,
          packageDuration: qr.package_duration,
          number: fullNumber,
          timestamp: new Date().toISOString(),
        };

        try {
          const url = await QRCode.toDataURL(JSON.stringify(qrData), {
            errorCorrectionLevel: "H",
            width: 300,
            margin: 0,
            color: {
              dark: "#000000",
              light: "#FFFFFF",
            },
          });
          setQrUrl(url);
        } catch (err) {
          console.error("Error generating QR for print preview:", err);
        }
      };
      generate();
    }
  }, [qr]);

  if (!qr || !qrUrl) return null;

  return (
    <Box
      sx={{
        width: width,
        height: height,
        display: "flex",
        backgroundColor: "white",
        alignItems: "center",
        justifyContent: "flex-start",
        p: 0,
        pl: isLarge ? "0.5cm" : "0.3cm",
        boxSizing: "border-box",
        border: "none",
        margin: "0 auto",
        "@media print": {
          width: width,
          height: height,
        }
      }}
    >
      <Box sx={{ width: isLarge ? "4.2cm" : "2.4cm", height: isLarge ? "4.2cm" : "2.4cm", flexShrink: 0 }}>
        <img
          src={qrUrl}
          alt="QR Code"
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            objectFit: "contain",
          }}
        />
      </Box>
      <Box sx={{ ml: "0.15cm", flexGrow: 1, textAlign: "left", overflow: "hidden" }}>
        <Typography
          sx={{
            fontWeight: 800,
            color: "black",
            fontSize: isLarge ? "28pt" : "18pt",
            lineHeight: 1,
            mb: isLarge ? "0.15cm" : "0.05cm",
            fontFamily: "monospace"
          }}
        >
          {qr.code.split("-")[0]}
        </Typography>
        <Typography
          sx={{
            fontWeight: 700,
            color: "black",
            fontSize: isLarge ? "14pt" : "9pt",
            mb: isLarge ? "0.15cm" : "0.05cm",
            lineHeight: 1,
            overflow: "hidden",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            textOverflow: "ellipsis"
          }}
        >
          {qr.area_name || "Zone"}
        </Typography>
        <Typography
          sx={{
            color: "#333",
            fontWeight: 600,
            fontSize: isLarge ? "12pt" : "7.5pt",
            mb: isLarge ? "0.1cm" : "0.02cm"
          }}
        >
          เวลา: {qr.duration_minutes || 60} น.
        </Typography>
        <Typography
          sx={{
            color: "#555",
            fontWeight: 500,
            fontSize: isLarge ? "11pt" : "7pt",
            mt: 0
          }}
        >
          {new Date().toLocaleDateString("th-TH", { day: '2-digit', month: '2-digit', year: '2-digit' })} {new Date().toLocaleTimeString("th-TH", { hour: '2-digit', minute: '2-digit' })}
        </Typography>
      </Box>
    </Box>
  );
};

const PlayArea = () => {
  const [areas, setAreas] = useState<PlayAreaWithCapacity[]>([]);
  const [packages, setPackages] = useState<PlayPackage[]>([]);

  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // QR Code management state - grouped by area
  const [todayQRCodesByZone, setTodayQRCodesByZone] = useState<{
    area_id: string;
    area_name: string;
    area_type: string;
    qr_codes: any[];
  }[]>([]);

  // Dialog states
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkOutOpen, setCheckOutOpen] = useState(false);

  // Check-in confirmation state
  const [checkInConfirmOpen, setCheckInConfirmOpen] = useState(false);
  const [selectedQRForCheckIn, setSelectedQRForCheckIn] = useState<any>(null);
  const [checkInDuration, setCheckInDuration] = useState(60);
  const [checkInTimeSelection, setCheckInTimeSelection] = useState("");

  // Check-in form
  // const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
  //   null,
  // );

  const [selectedPackage, setSelectedPackage] = useState<PlayPackage | null>(
    null,
  );
  const [selectedArea, setSelectedArea] = useState<PlayAreaType | null>(null);

  const [submitting, setSubmitting] = useState(false);

  // Manual QR code input state
  const [manualCustomer, setManualCustomer] = useState({ name: "", phone: "" });

  // Check-out form
  const [selectedSession, setSelectedSession] = useState<ActiveSession | null>(
    null,
  );
  const [checkOutLoading, setCheckOutLoading] = useState(false);

  // QR Code Generator state
  const [qrCodeOpen, setQrCodeOpen] = useState(false);
  const [selectedAreaForQR, setSelectedAreaForQR] = useState<PlayAreaType | null>(
    null,
  );
  const [qrCode, setQrCode] = useState("");


  // Helper function to format price
  const formatPrice = (price: string | number): string => {
    return Number(price).toFixed(2);
  };

  // CheckInScanner state
  const [scannerOpen, setScannerOpen] = useState(false);

  // Print Existing QR state
  const printRef = useRef<HTMLDivElement>(null);
  const [printingQR, setPrintingQR] = useState<any>(null);
  const [stickerSize, setStickerSize] = useState(() => localStorage.getItem("stickerSize") || "5x3");

  useEffect(() => {
    if (!localStorage.getItem("stickerSize")) {
      localStorage.setItem("stickerSize", "5x3");
    }
  }, []);

  const handlePrintExistingQR = useCallback(async (qr: any) => {
    try {
      setPrintingQR(qr);
      // Wait for the hidden QR content to render
      setTimeout(async () => {
        if (printRef.current) {
          const canvas = await html2canvas(printRef.current, {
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
        }
        setPrintingQR(null);
      }, 500);
    } catch (error) {
      console.error("Error printing QR:", error);
      alert("ไม่สามารถพิมพ์ QR Code ได้");
      setPrintingQR(null);
    }
  }, [stickerSize]);

  const handleDownloadExistingQR = useCallback(async (qr: any) => {
    try {
      setPrintingQR(qr);
      // Wait for the hidden QR content to render
      setTimeout(async () => {
        if (printRef.current) {
          const canvas = await html2canvas(printRef.current, {
            backgroundColor: "#ffffff",
            scale: 4, // High quality for printing
          });
          const dataUrl = canvas.toDataURL("image/png");
          const link = document.createElement("a");
          link.href = dataUrl;
          link.download = `QR-${qr.code}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
        setPrintingQR(null);
      }, 300);
    } catch (error) {
      console.error("Error downloading QR:", error);
      alert("ไม่สามารถดาวน์โหลด QR Code ได้");
      setPrintingQR(null);
    }
  }, [stickerSize]);



  // Fetch today's QR codes grouped by area
  const fetchTodayQRCodes = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.error("No authentication token found");
        return;
      }

      // Fetch QR codes grouped by area from API
      // Filter out completed QRs as requested
      const resp: any = await getTodayQRCode(false);
      console.log("Today QR codes response:", resp);

      // API now returns grouped data
      if (resp.data && Array.isArray(resp.data)) {
        setTodayQRCodesByZone(resp.data);
      }
    } catch (error) {
      console.error("Error fetching today's QR codes:", error);
    }
  }, []);

  // Listen for QR code creation events
  useEffect(() => {
    const handleRefreshTodayQRCodes = () => {
      fetchTodayQRCodes();
    };

    window.addEventListener(
      "refresh-today-qrcodes",
      handleRefreshTodayQRCodes as EventListener,
    );

    return () => {
      window.removeEventListener(
        "refresh-today-qrcodes",
        handleRefreshTodayQRCodes as EventListener,
      );
    };
  }, [fetchTodayQRCodes]);

  // Countdown timer state
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second for countdown
  useEffect(() => {
    fetchData();
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);



  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [areasData, packagesData, , sessionsData] = await Promise.all([
        getPlayAreasCapacity(),
        getPlayPackages(),
        getCustomers(),
        getActivePlaySessions(),
      ]);

      // Process areas data to ensure numeric types
      const processedAreasData = areasData.map((area) => ({
        ...area,
        capacity: Number(area.capacity) || 0,
        current_count: Number(area.current_count) || 0,
        available_slots:
          area.available_slots !== undefined
            ? Number(area.available_slots) || 0
            : undefined,
        occupancy_percentage:
          area.occupancy_percentage !== undefined
            ? Number(area.occupancy_percentage) || 0
            : undefined,
      }));

      setAreas(processedAreasData);
      setPackages(packagesData.filter((p: PlayPackage) => p.is_active));
      setActiveSessions(sessionsData);
      await fetchTodayQRCodes();
    } catch (err) {
      console.error("Failed to load data:", err);
      setError("ไม่สามารถโหลดข้อมูลได้");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCheckIn = () => {
    handleOpenScanner();
  };

  const handleOpenCheckInConfirm = (qr: any) => {
    setSelectedQRForCheckIn(qr);
    setCheckInDuration(qr.duration_minutes || 60);

    // Set default check-in time to now
    const now = new Date();
    const formattedTime = now.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    setCheckInTimeSelection(formattedTime);

    setCheckInConfirmOpen(true);
  };

  const handleConfirmCheckIn = async () => {
    if (!selectedQRForCheckIn) return;

    try {
      setSubmitting(true);
      setError("");

      // Merge HH:mm with today's date
      let checkInTimeIso = "";
      if (checkInTimeSelection) {
        const [hours, minutes] = checkInTimeSelection.split(":");
        const d = new Date();
        d.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        checkInTimeIso = d.toISOString();
      }

      await playCheckInWithQR({
        qr_code: selectedQRForCheckIn.code,
        checkin_time: checkInTimeIso,
      });

      alert(`✅ Check-in สำเร็จ!\nหมายเลข: ${selectedQRForCheckIn.code}`);

      await fetchData();
      setCheckInConfirmOpen(false);
      setSelectedQRForCheckIn(null);
    } catch (err: unknown) {
      console.error("Check-in failed:", err);
      setError(err instanceof Error ? err.message : "ไม่สามารถ Check-in ได้");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckIn = async () => {

    // Validation - require QR code and area
    if (!manualCustomer.name || manualCustomer.name.trim() === "") {
      alert("กรุณากรอกหมายเลข QR Code");
      return;
    }

    if (!selectedArea) {
      alert("กรุณาเลือกโซน");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      // Use the QR-based check-in API
      console.log("🔍 Checking in with QR:", {
        qr_code: manualCustomer.name,
      });

      await playCheckInWithQR({
        qr_code: manualCustomer.name,
      });

      console.log("✅ Check-in successful (QR)");

      alert(
        `✅ Check-in สำเร็จ!\n` +
        `หมายเลข: ${manualCustomer.name}\n` +
        `โซน: ${selectedArea?.name || ""}\n`,
      );

      // Refresh data
      await fetchData();
      setCheckInOpen(false);
    } catch (err: unknown) {
      console.error("Check-in failed:", err);
      const errorMessage =
        err instanceof Error ? err.message : "ไม่สามารถ Check-in ได้";
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenCheckOut = (session: ActiveSession) => {
    setSelectedSession(session);
    setCheckOutOpen(true);
  };

  const handleCheckOut = async () => {
    if (!selectedSession) return;

    try {
      setCheckOutLoading(true);
      setError("");

      console.log("Attempting check-out for session:", selectedSession.id);
      await playCheckOut(selectedSession.id);

      alert("✅ Check-out สำเร็จ!");

      // Refresh data
      await fetchData();
      setCheckOutOpen(false);
    } catch (err: unknown) {
      console.error("Check-out failed:", err);
      const errorMessage =
        err instanceof Error ? err.message : "ไม่สามารถ Check-out ได้";
      setError(errorMessage);
    } finally {
      setCheckOutLoading(false);
      setCheckOutOpen(false);
    }
  };

  const handleTestAudio = (code: string, areaName: string) => {
    if ('speechSynthesis' in window) {
      // Create message for TTS
      const codeNumber = code.split('-')[0].split('').join(' ');
      const message = `${areaName} หมายเลข ${codeNumber} หมดเวลาแล้วค่ะ`;
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.lang = 'th-TH'; // Thai language
      utterance.rate = 0.4; // Slower for clarity
      utterance.pitch = 1.0; // Normal pitch

      // Try to find a Thai voice
      const voices = window.speechSynthesis.getVoices();
      const thaiVoice = voices.find(v => v.lang.includes('th'));
      if (thaiVoice) {
        utterance.voice = thaiVoice;
      }

      window.speechSynthesis.cancel(); // Cancel previous speech
      window.speechSynthesis.speak(utterance);
    } else {
      alert("Browser does not support text-to-speech");
    }
  };

  // QR Code Generator handlers
  const handleOpenQRCodeGenerator = async (area: PlayAreaType) => {
    console.log("🔍 Opening QR Code Generator for:", {
      areaName: area.name,
      areaId: area.id,
      currentState: {
        qrCodeOpen,
        selectedAreaForQR: selectedAreaForQR?.name,
      },
    });

    setSelectedAreaForQR(area);

    // Fetch next available QR code number
    try {
      const data = await getNextQRNumber(area.id);

      if (data.success && data.suggestedCode) {
        setQrCode(data.suggestedCode);
      }
    } catch (error) {
      console.error("Failed to get next QR number:", error);
      // Continue anyway, user can enter manually
    }

    setQrCodeOpen(true);
  };

  const handleCloseQRCodeGenerator = () => {
    console.log("🔍 Closing QR Code Generator");
    setQrCodeOpen(false);
    setSelectedAreaForQR(null);
  };

  const handleSaveQRCode = async (data: {
    code: string;
    areaId: string;
    areaName: string;
  }) => {
    try {
      console.log("📥 QR Code saved callback received:", data);
      // QR Code already saved by QRCodeGenerator component, just refresh

      // รีเฟรชข้อมูล QR Code ที่มีอยู่
      await fetchTodayQRCodes();
    } catch (error) {
      console.error("❌ Error saving QR Code:", error);
      alert(
        `❌ บันทึก QR Code ไม่สำเร็จ: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  // CheckInScanner handlers
  const handleOpenScanner = () => {
    fetchTodayQRCodes();
    setScannerOpen(true);
  };

  const handleCloseScanner = () => {
    setScannerOpen(false);
  };

  const handleScannerCheckIn = async (data: {
    areaId: string;
    packageId: string;
    customerName: string;
    customerPhone: string;
    code?: string;
    checkin_time?: string;
  }) => {
    try {
      setSubmitting(true);
      setError("");

      // Use the new QR-based check-in API
      console.log("🔍 Checking in with QR:", {
        qr_code: data.code || "",
        customer_name: data.customerName || "",
        customer_phone: data.customerPhone || "",
        checkin_time: data.checkin_time,
      });

      await playCheckInWithQR({
        qr_code: data.code || "",
        customer_name: data.customerName || "",
        customer_phone: data.customerPhone || "",
        checkin_time: data.checkin_time,
      });

      console.log("✅ Check-in successful (QR)");

      alert(
        `✅ Check-in สำเร็จ!\n` +
        `หมายเลข: ${data.code || "N/A"}\n` +
        `โซน: ${areas.find((a) => a.id === data.areaId)?.name || ""}\n`,
      );

      // Refresh data
      await fetchData();
      await fetchTodayQRCodes();
      handleCloseScanner();
    } catch (err: unknown) {
      console.error("Check-in failed:", err);
      const errorMessage =
        err instanceof Error ? err.message : "ไม่สามารถ Check-in ได้";
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQR = async (qr: any) => {
    if (!window.confirm(`คุณต้องการลบ QR Code หมายเลข ${qr.code} ใช่หรือไม่?`)) {
      return;
    }

    try {
      setLoading(true);
      await deletePlayAreaQrCode(qr.id);

      // Manually remove from local state to feel faster
      setTodayQRCodesByZone(prev =>
        prev.map(zone => ({
          ...zone,
          qr_codes: zone.qr_codes.filter(q => q.id !== qr.id)
        }))
      );

      alert("✅ ลบ QR Code เรียบร้อยแล้ว");

      // Then refresh from server to be sure
      await fetchTodayQRCodes();
    } catch (error) {
      console.error("Error deleting QR Code:", error);
      alert(`❌ ลบ QR Code ไม่สำเร็จ: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setLoading(false);
    }
  };

  const getAreaIcon = (areaType: string) => {
    return areaType === "small_kids" ? <ChildCare /> : <EscalatorWarning />;
  };

  const getAreaColor = (areaType: string) => {
    return areaType === "small_kids" ? "#ffd93d" : "#74b9ff";
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "full":
        return "#e74c3c";
      case "busy":
        return "#f39c12";
      default:
        return "#2ecc71";
    }
  };

  const formatDuration = (checkInTime: string) => {
    const now = new Date();
    const checkIn = new Date(checkInTime);
    const diff = Math.floor((now.getTime() - checkIn.getTime()) / 60000);
    return diff;
  };

  // Convert QR data to ActiveSession list for TimeAlert consistency
  const activeSessionsFromQR = useMemo(() => {
    const sessions: ActiveSession[] = [];
    todayQRCodesByZone.forEach(zone => {
      zone.qr_codes.forEach(qr => {
        // Only include active sessions (checked in, not checked out)
        if (qr.checkin_time && !qr.checkout_time) {
          sessions.push({
            id: qr.id,
            tracker_id: qr.code,
            kid_name: `น้อง ${qr.code}`,
            parent_name: "-",
            check_in_time: qr.checkin_time,
            package_name: qr.package_name || "",
            package_duration_minutes: qr.package_duration || qr.duration_minutes || 60,
            area_name: zone.area_name,
            area_id: zone.area_id || "",
            area_type: zone.area_type
          });
        }
      });
    });
    console.log("🔔 TimeAlert Active Sessions:", sessions);
    return sessions;
  }, [todayQRCodesByZone]);

  return (
    <Box
      sx={{
        py: 3,
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f5f7fa 0%, #e4edf5 100%)",
      }}
    >
      <Container maxWidth="xl">
        <Box
          sx={{
            display: "flex",
            justifyContent: { xs: "flex-start", md: "space-between" },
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
              🎪 Play Area
            </Typography>
            <Typography variant="body1" sx={{ color: "#636e72" }}>
              จัดการพื้นที่เล่นและติดตามเด็ก
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center" }}>
            <FormControl component="fieldset">
              <FormLabel component="legend" sx={{ fontSize: "0.8rem", fontWeight: 700 }}>ขนาดสติ๊กเกอร์</FormLabel>
              <RadioGroup
                row
                name="sticker-size"
                value={stickerSize}
                onChange={(e) => {
                  const newSize = e.target.value;
                  setStickerSize(newSize);
                  localStorage.setItem("stickerSize", newSize);
                }}
              >
                <FormControlLabel
                  value="5x3"
                  control={<Radio size="small" />}
                  label="5x3 cm"
                  slotProps={{ typography: { variant: 'body2', fontWeight: 600 } }}
                />
                <FormControlLabel
                  value="7.5x5"
                  control={<Radio size="small" />}
                  label="7.5x5 cm"
                  slotProps={{ typography: { variant: 'body2', fontWeight: 600 } }}
                />
              </RadioGroup>
            </FormControl>

            <Button
              variant="outlined"
              size="large"
              startIcon={<QrCodeScanner />}
              onClick={handleOpenScanner}
              sx={{
                px: 4,
                py: 1.5,
                fontSize: "1.1rem",
                fontWeight: 600,
                borderRadius: "1rem",
                borderColor: "#ff6b9d",
                color: "#ff6b9d",
                "&:hover": {
                  background: "rgba(255, 107, 157, 0.1)",
                  borderColor: "#ff5a8d",
                },
              }}
            >
              แสกน/กรอกหมายเลข
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<FormatListNumbered />}
              onClick={() => fetchTodayQRCodes()}
              sx={{
                px: 4,
                py: 1.5,
                fontSize: "1.1rem",
                fontWeight: 600,
                borderRadius: "1rem",
                borderColor: "#4ecdc4",
                color: "#4ecdc4",
                "&:hover": {
                  background: "rgba(78, 205, 196, 0.1)",
                  borderColor: "#3db8b0",
                },
              }}
            >
              รีเฟรช QR ({todayQRCodesByZone.reduce((sum, z) => sum + z.qr_codes.length, 0)})
            </Button>
          </Box>
        </Box>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3, borderRadius: "1rem" }}
            onClose={() => setError("")}
          >
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <CircularProgress size={60} />
            <Typography variant="h6" sx={{ color: "#636e72", mt: 2 }}>
              กำลังโหลดข้อมูล...
            </Typography>
          </Box>
        ) : (
          <>
            {/* Loop through all areas */}
            {areas.map((area) => {
              const zoneQRs = todayQRCodesByZone.find(z => z.area_id === area.id);

              return (
                <Paper
                  key={area.id}
                  elevation={0}
                  sx={{
                    p: 3,
                    borderRadius: "1.5rem",
                    background: "white",
                    boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
                    mb: 4,
                  }}
                >
                  <Card
                    className="card-kiddo"
                    sx={{
                      background: `linear-gradient(135deg, ${getAreaColor(
                        area.area_type,
                      )}20 0%, ${getAreaColor(area.area_type)}40 100%)`,
                      border: `2px solid ${getAreaColor(area.area_type)}`,
                    }}
                  >
                    <CardContent>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 2,
                          mb: 2,
                        }}
                      >
                        <Avatar
                          sx={{
                            width: 56,
                            height: 56,
                            background: getAreaColor(area.area_type),
                          }}
                        >
                          {getAreaIcon(area.area_type)}
                        </Avatar>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="h5" sx={{ fontWeight: 700 }}>
                            {area.name}
                          </Typography>
                          <Typography variant="body2" sx={{ color: "#636e72" }}>
                            {area.description}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                          }}
                        >
                          <Chip
                            label={area.status === "full" ? "เต็ม" : "ว่าง"}
                            sx={{
                              background: getStatusColor(area.status),
                              color: "white",
                              fontWeight: 600,
                            }}
                          />
                          <Button
                            variant="contained"
                            size="small"
                            onClick={() => handleOpenQRCodeGenerator(area)}
                            sx={{
                              background:
                                "linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)",
                              "&:hover": {
                                background:
                                  "linear-gradient(135deg, #5ea9ff 0%, #0770c7 100%)",
                              },
                            }}
                          >
                            สร้าง QR Code
                          </Button>
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2, borderStyle: "dashed" }} />

                      {/* Display QR codes for this zone */}
                      <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700 }}>
                        🎫 QR Codes วันนี้ ({zoneQRs?.qr_codes.length || 0})
                      </Typography>


                      <Grid container spacing={2}>
                        {todayQRCodesByZone.find(z => z.area_id === area.id)?.qr_codes.map((qr) => (
                          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={qr.id}>
                            <Card
                              variant="outlined"
                              sx={{
                                borderRadius: "1rem",
                                background: qr.checkin_time ? "white" : "white",
                                borderLeft: qr.checkin_time ? "4px solid #4caf50" : "4px solid #e0e0e0",
                              }}
                            >
                              <CardContent sx={{ p: 2 }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1 }}>
                                  <Box>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                      <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1 }}>
                                        #{qr.code.split("-")[0]}
                                      </Typography>
                                      <Chip
                                        size="small"
                                        label={qr.checkout_time ? "Completed" : (qr.checkin_time ? "Active" : "New")}
                                        color={qr.checkout_time ? "default" : (qr.checkin_time ? "success" : "default")}
                                        sx={{ fontWeight: 600, height: 20, fontSize: "0.75rem" }}
                                      />
                                    </Box>
                                    <Typography variant="caption" sx={{ color: "#636e72" }}>
                                      {new Date(qr.created_at).toLocaleTimeString("th-TH", { hour: '2-digit', minute: '2-digit' })}
                                    </Typography>
                                    {qr.checkin_time && (
                                      <Box sx={{ mt: 1, mb: 1, p: 1, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                                        {(() => {
                                          const checkIn = new Date(qr.checkin_time);
                                          const duration = qr.package_duration || 60; // Default 60 mins
                                          const expireTime = new Date(checkIn.getTime() + duration * 60000);
                                          const now = new Date();
                                          const remaining = Math.ceil((expireTime.getTime() - now.getTime()) / 60000);
                                          const isExpired = remaining <= 0;

                                          return (
                                            <>
                                              <Typography variant="caption" sx={{ display: 'block', color: "#4caf50", fontWeight: 700 }}>
                                                เข้า: {checkIn.toLocaleTimeString("th-TH", { hour: '2-digit', minute: '2-digit' })} น.
                                              </Typography>
                                              <Typography variant="caption" sx={{ display: 'block', color: "#e74c3c", fontWeight: 700 }}>
                                                ออก: {expireTime.toLocaleTimeString("th-TH", { hour: '2-digit', minute: '2-digit' })} น.
                                              </Typography>
                                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                                                <Timer sx={{ fontSize: 14, color: isExpired ? '#e74c3c' : '#f39c12' }} />
                                                <Typography
                                                  variant="caption"
                                                  sx={{
                                                    fontWeight: 800,
                                                    color: isExpired ? '#e74c3c' : '#f39c12'
                                                  }}
                                                >
                                                  {isExpired ? "หมดเวลา" : `เหลือ ${remaining} นาที`}
                                                </Typography>
                                              </Box>
                                            </>
                                          );
                                        })()}
                                      </Box>
                                    )}
                                  </Box>
                                  <Box sx={{ display: "flex", gap: 0.5 }}>
                                    <Tooltip title="ปริ้น">
                                      <IconButton
                                        size="small"
                                        onClick={() => handlePrintExistingQR(qr)}
                                        sx={{
                                          border: "1px solid #e0e0e0",
                                          color: "#636e72",
                                          padding: 0.5
                                        }}
                                      >
                                        <Print sx={{ fontSize: 16 }} />
                                      </IconButton>
                                    </Tooltip>

                                    <Tooltip title="ดาวน์โหลด">
                                      <IconButton
                                        size="small"
                                        onClick={() => handleDownloadExistingQR(qr)}
                                        sx={{
                                          border: "1px solid #e0e0e0",
                                          color: "#636e72",
                                          padding: 0.5
                                        }}
                                      >
                                        <Download sx={{ fontSize: 16 }} />
                                      </IconButton>
                                    </Tooltip>

                                    <Tooltip title="เสียงหมดเวลา">
                                      <IconButton
                                        size="small"
                                        onClick={() => handleTestAudio(qr.code, area.name)}
                                        sx={{
                                          border: "1px solid #e0e0e0",
                                          color: "#636e72",
                                          padding: 0.5
                                        }}
                                      >
                                        <VolumeUp sx={{ fontSize: 16 }} />
                                      </IconButton>
                                    </Tooltip>

                                    <Tooltip title="ลบ" arrow>
                                      <span>
                                        <IconButton
                                          size="small"
                                          onClick={() => handleDeleteQR(qr)}
                                          disabled={!!qr.checkin_time}
                                          sx={{
                                            border: "1px solid #ffcdd2",
                                            color: "#e57373",
                                            padding: 0.5,
                                            display: qr.checkin_time ? "none" : "flex",
                                            ml: 0.5,
                                            "&:hover": {
                                              backgroundColor: "#ffebee",
                                              borderColor: "#ef9a9a"
                                            }
                                          }}
                                        >
                                          <Delete sx={{ fontSize: 16 }} />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                  </Box>
                                </Box>

                                {!qr.checkout_time ? (
                                  <Box sx={{ mt: 1 }}>
                                    {!qr.checkin_time ? (
                                      <Button
                                        fullWidth
                                        size="small"
                                        variant="contained"
                                        color="primary"
                                        startIcon={<CheckCircle />}
                                        onClick={() => handleOpenCheckInConfirm(qr)}
                                        sx={{
                                          background: "linear-gradient(135deg, #0cebeb 0%, #20e3b2 100%)",
                                          color: "white",
                                          fontWeight: "bold",
                                        }}
                                      >
                                        Check-in
                                      </Button>
                                    ) : (
                                      <Button
                                        fullWidth
                                        size="small"
                                        color="error"
                                        variant="contained"
                                        onClick={() => handleOpenCheckOut({
                                          id: qr.id,
                                          kid_name: qr.code,
                                          tracker_id: qr.code,
                                          check_in_time: qr.checkin_time,
                                          // other props needed for active session interface
                                        } as any)}
                                        sx={{ borderRadius: "0.5rem" }}
                                      >
                                        Check-out
                                      </Button>
                                    )}
                                  </Box>
                                ) : (
                                  <Typography variant="caption" sx={{ display: 'block', mt: 2, textAlign: 'center', color: '#636e72' }}>
                                    ออก: {new Date(qr.checkout_time).toLocaleTimeString("th-TH", { hour: '2-digit', minute: '2-digit' })}
                                  </Typography>
                                )}
                              </CardContent>
                            </Card>
                          </Grid>
                        ))}
                        {(!todayQRCodesByZone.find(z => z.area_id === area.id)?.qr_codes.length) && (
                          <Grid size={{ xs: 12 }}>
                            <Box sx={{ py: 4, textAlign: "center", background: "#f8f9fa", borderRadius: "1rem" }}>
                              <Typography variant="body2" sx={{ color: "#b2bec3" }}>
                                ยังไม่มีการสร้าง QR Code ในโซนนี้สำหรับวันนี้
                              </Typography>
                              <Button
                                size="small"
                                startIcon={<Add />}
                                onClick={() => handleOpenQRCodeGenerator(area)}
                                sx={{ mt: 1 }}
                              >
                                กดเพื่อสร้าง QR แรก
                              </Button>
                            </Box>
                          </Grid>
                        )}
                      </Grid>
                    </CardContent>
                  </Card>
                </Paper>
              );
            })}
          </>
        )}
        <TimeAlert sessions={activeSessionsFromQR} onRefresh={fetchData} />
      </Container>

      {/* QR Code Generator Dialog */}
      <QRCodeGenerator
        open={qrCodeOpen}
        onClose={handleCloseQRCodeGenerator}
        areaId={selectedAreaForQR?.id || ""}
        areaName={selectedAreaForQR?.name || ""}
        onSave={handleSaveQRCode}
        packages={packages.filter(
          (p) => p.area_type === selectedAreaForQR?.area_type
        )}
        initialNumber={qrCode}
        stickerSize={stickerSize}
      />

      <CheckInScanner
        open={scannerOpen}
        onClose={handleCloseScanner}
        onCheckIn={handleScannerCheckIn}
        areas={areas}
        packages={packages}
        existingQRCodes={[]}
      />



      {/* Check-out Dialog */}
      <Dialog
        open={checkOutOpen}
        onClose={() => !checkOutLoading && setCheckOutOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: "1.5rem" } }}
      >
        <DialogTitle
          sx={{
            background: "linear-gradient(135deg, #4caf50 0%, #45a049 100%)",
            color: "white",
            fontWeight: 700,
          }}
        >
          ✅ Check-out
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {selectedSession && (
            <Box>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  mb: 2,
                  background: "#f8f9fa",
                  borderRadius: "1rem",
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                  {selectedSession.kid_name}
                </Typography>
                <Typography variant="body2" sx={{ color: "#636e72", mb: 2 }}>
                  👤 {selectedSession.parent_name}
                </Typography>
                <Divider sx={{ my: 2 }} />
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Tracker ID:</strong> {selectedSession.tracker_id}
                </Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Package:</strong> {selectedSession.package_name}
                </Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Check-in:</strong>{" "}
                  {new Date(selectedSession.check_in_time).toLocaleString(
                    "th-TH",
                  )}
                </Typography>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>เล่นมาแล้ว:</strong>{" "}
                  {formatDuration(selectedSession.check_in_time)} นาที
                </Typography>
              </Paper>
              <Alert severity="warning" sx={{ borderRadius: "1rem" }}>
                กด "ยืนยัน" เพื่อ Check-out เด็กออกจากพื้นที่เล่น
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setCheckOutOpen(false)}
            disabled={checkOutLoading}
          >
            ยกเลิก
          </Button>
          <Button
            onClick={handleCheckOut}
            variant="contained"
            disabled={checkOutLoading}
            sx={{
              background: "linear-gradient(135deg, #4caf50 0%, #45a049 100%)",
              "&:hover": {
                background: "linear-gradient(135deg, #45a049 0%, #3d8b40 100%)",
              },
            }}
          >
            {checkOutLoading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              "ยืนยัน Check-out"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Check-in Confirmation Dialog */}
      <Dialog
        open={checkInConfirmOpen}
        onClose={() => !submitting && setCheckInConfirmOpen(false)}
        maxWidth="xs"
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
          🎟️ ยืนยัน Check-in
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {selectedQRForCheckIn && (
            <Box>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  mb: 3,
                  background: "#f8f9fa",
                  borderRadius: "1rem",
                  textAlign: "center"
                }}
              >
                <Typography variant="h4" sx={{ fontWeight: 800, color: "#2d3436", mb: 1 }}>
                  #{selectedQRForCheckIn.code.split("-")[0]}
                </Typography>
                <Typography variant="body1" sx={{ color: "#636e72" }}>
                  โซน: {selectedQRForCheckIn.area_name}
                </Typography>
              </Paper>

              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700 }}>
                เวลาเช็คอิน:
              </Typography>
              <TextField
                fullWidth
                type="time"
                value={checkInTimeSelection}
                onChange={(e) => setCheckInTimeSelection(e.target.value)}
                variant="outlined"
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

              <Alert severity="info" sx={{ mt: 3, borderRadius: "1rem" }}>
                ตรวจสอบความถูกต้องก่อนกด "ยืนยัน Check-in"
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setCheckInConfirmOpen(false)}
            disabled={submitting}
          >
            ยกเลิก
          </Button>
          <Button
            onClick={handleConfirmCheckIn}
            variant="contained"
            disabled={submitting}
            sx={{
              background: "linear-gradient(135deg, #0cebeb 0%, #20e3b2 100%)",
              color: "white",
              fontWeight: "bold",
              "&:hover": {
                background: "linear-gradient(135deg, #0bd9d9 0%, #1dc99e 100%)",
              },
            }}
          >
            {submitting ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              "ยืนยัน Check-in"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Hidden container for printing */}
      <div style={{ position: "absolute", left: "-9999px", top: "-9999px" }}>
        <div ref={printRef}>
          {printingQR && <QRPrintPreview qr={printingQR} size={stickerSize} />}
        </div>
      </div>
    </Box >
  );
};

export default PlayArea;
