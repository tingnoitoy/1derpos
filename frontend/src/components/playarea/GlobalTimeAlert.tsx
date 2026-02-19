import React, { useState, useEffect, useCallback } from "react";
import { getTodayQRCode } from "../../services/apiService";

const GlobalTimeAlert: React.FC = () => {
    // Track announced sessions to prevent repeated alerts
    const [announcedSessions, setAnnouncedSessions] = useState<Record<string, boolean>>({});
    const [speechQueue, setSpeechQueue] = useState<string[]>([]);
    const [isSpeaking, setIsSpeaking] = useState(false);

    // Add message to queue
    const addToQueue = useCallback((text: string) => {
        setSpeechQueue((prev) => [...prev, text]);
    }, []);

    // Process queue
    useEffect(() => {
        if (speechQueue.length > 0 && !isSpeaking) {
            const message = speechQueue[0];
            setIsSpeaking(true);

            if (!window.speechSynthesis) {
                setIsSpeaking(false);
                setSpeechQueue((prev) => prev.slice(1));
                return;
            }

            setTimeout(() => {
                const utterance = new SpeechSynthesisUtterance(message);
                utterance.lang = "th-TH";
                utterance.rate = 0.45; // Slow and clear
                utterance.pitch = 1.0;

                const voices = window.speechSynthesis.getVoices();
                const thaiVoice = voices.find((v) => v.lang.includes("th"));
                if (thaiVoice) {
                    utterance.voice = thaiVoice;
                }

                utterance.onend = () => {
                    setTimeout(() => {
                        setIsSpeaking(false);
                        setSpeechQueue((prev) => prev.slice(1));
                    }, 1000);
                };

                utterance.onerror = (e) => {
                    console.error("Speech error:", e);
                    setIsSpeaking(false);
                    setSpeechQueue((prev) => prev.slice(1));
                };

                console.log("🔊 Global Audio Notification:", message);
                window.speechSynthesis.speak(utterance);
            }, 500);
        }
    }, [speechQueue, isSpeaking]);

    const checkSessions = useCallback(async () => {
        // Check if alerts are enabled in localStorage
        const alertsEnabled = localStorage.getItem("playAreaAlertsEnabled") !== "false";
        if (!alertsEnabled) return;

        const token = localStorage.getItem("token");
        if (!token) return;

        try {
            // Fetch only active/new QR codes
            const resp: any = await getTodayQRCode(false);
            if (!resp.data || !Array.isArray(resp.data)) return;

            const now = new Date();
            let hasNewAnnouncement = false;
            const newAnnounced = { ...announcedSessions };

            resp.data.forEach((zone: any) => {
                zone.qr_codes.forEach((qr: any) => {
                    // Only announce sessions that are checked in and not checked out
                    if (qr.checkin_time && !qr.checkout_time) {
                        const duration = qr.package_duration || qr.duration_minutes || 60;
                        const checkInTime = new Date(qr.checkin_time);
                        const elapsedMinutes = Math.floor(
                            (now.getTime() - checkInTime.getTime()) / (1000 * 60)
                        );
                        const remainingMinutes = duration - elapsedMinutes;

                        // If time is up and not yet announced
                        if (remainingMinutes <= 0 && !announcedSessions[qr.id]) {
                            const areaName = zone.area_name || "";
                            const code = qr.code || "";
                            const codeNumber = code.split("-")[0].split("").join(" ");
                            const message = `${areaName} หมายเลข ${codeNumber} หมดเวลาแล้วค่ะ`;

                            addToQueue(message);
                            newAnnounced[qr.id] = true;
                            hasNewAnnouncement = true;
                        }
                    }
                });
            });

            if (hasNewAnnouncement) {
                setAnnouncedSessions(newAnnounced);
            }
        } catch (error) {
            console.error("Failed to check sessions globally:", error);
        }
    }, [announcedSessions, addToQueue]);

    // Initial check and interval
    useEffect(() => {
        // Initial delay to let voices load
        const timer = setTimeout(() => {
            checkSessions();
        }, 2000);

        const interval = setInterval(checkSessions, 10000); // Check every 10 seconds
        return () => {
            clearInterval(interval);
            clearTimeout(timer);
        };
    }, [checkSessions]);

    // Ensure voices are loaded
    useEffect(() => {
        const handleVoicesChanged = () => {
            window.speechSynthesis.getVoices();
        };
        window.speechSynthesis.addEventListener("voiceschanged", handleVoicesChanged);
        window.speechSynthesis.getVoices();
        return () => {
            window.speechSynthesis.removeEventListener("voiceschanged", handleVoicesChanged);
        };
    }, []);

    return null; // Invisible component
};

export default GlobalTimeAlert;
