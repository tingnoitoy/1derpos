import React from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Snackbar, Button, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

function ReloadPrompt() {
    const {
        offlineReady: [offlineReady, setOfflineReady],
        needRefresh: [needRefresh, setNeedRefresh],
        updateServiceWorker,
    } = useRegisterSW({
        onRegistered(r: ServiceWorkerRegistration | undefined) {
            console.log("SW Registered: " + r);
        },
        onRegisterError(error: any) {
            console.log("SW registration error", error);
        },
    });

    const close = () => {
        setOfflineReady(false);
        setNeedRefresh(false);
    };

    return (
        <>
            <Snackbar
                open={offlineReady}
                message="แอปพลิเคชันพร้อมใช้งานแบบออฟไลน์แล้ว"
                action={
                    <IconButton
                        size="small"
                        aria-label="close"
                        color="inherit"
                        onClick={close}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                }
            />
            <Snackbar
                open={needRefresh}
                message="มีเวอร์ชันใหม่พร้อมใช้งาน"
                action={
                    <>
                        <Button
                            color="primary"
                            size="small"
                            onClick={() => updateServiceWorker(true)}
                        >
                            อัปเดต
                        </Button>
                        <IconButton
                            size="small"
                            aria-label="close"
                            color="inherit"
                            onClick={close}
                        >
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </>
                }
            />
        </>
    );
}

export default ReloadPrompt;
