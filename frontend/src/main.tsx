import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { AuthProvider } from "./context/AuthContext";

// Add global fetch interceptor to handle 401 Unauthorized errors
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  if (response.status === 401) {
    // Don't redirect if we're already on the login page or trying to login
    const url = typeof args[0] === 'string' ? args[0] : (args[0] instanceof Request ? args[0].url : "");
    const isLoginRequest = url.includes('/auth/login') || url.includes('/login');
    const isLoginPage = window.location.pathname.includes('/login');

    if (!isLoginRequest && !isLoginPage) {
      console.log('Unauthorized request detected, redirecting to login...');
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      // Use window.location.href for a hard redirect to ensure all app state is cleared
      window.location.href = "/login?expired=true";
    }
  }
  return response;
};


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
