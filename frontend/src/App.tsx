import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import { CssBaseline } from "@mui/material";
import theme from "./theme/theme";
import Navigation from "./components/Navigation";
import Home from "./pages/Home";
import POS from "./pages/POS";
import PlayArea from "./pages/PlayArea";
import Menu from "./pages/Menu";
import Bookings from "./pages/Bookings";
import Inventory from "./pages/Inventory";
import Reports from "./pages/Reports";
import Orders from "./pages/Orders";
import Kitchen from "./pages/Kitchen";
import Members from "./pages/Members";
import Permissions from "./pages/Permissions";
import DynamicPermissions from "./pages/DynamicPermissionsFull/index.tsx";
import UserManagement from "./pages/UserManagement";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import ReloadPrompt from "./components/ReloadPrompt";
import GlobalTimeAlert from "./components/playarea/GlobalTimeAlert";
import "./App.css";

function AppContent() {
  const location = useLocation();
  const isLoginPage = location.pathname === "/login";
  const isPOSPage = location.pathname === "/pos";

  return (
    <>
      <GlobalTimeAlert />
      {!isLoginPage && !isPOSPage && <Navigation />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute requiredPage="home">
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pos"
          element={
            <ProtectedRoute requiredPage="pos">
              <POS />
            </ProtectedRoute>
          }
        />
        <Route
          path="/play-area"
          element={
            <ProtectedRoute requiredPage="play-area">
              <PlayArea />
            </ProtectedRoute>
          }
        />
        <Route
          path="/menu"
          element={
            <ProtectedRoute requiredPage="menu">
              <Menu />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bookings"
          element={
            <ProtectedRoute requiredPage="bookings">
              <Bookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute requiredPage="inventory">
              <Inventory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute requiredPage="reports">
              <Reports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute requiredPage="orders">
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kitchen"
          element={
            <ProtectedRoute requiredPage="kitchen">
              <Kitchen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/members"
          element={
            <ProtectedRoute requiredPage="members">
              <Members />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute requiredPage="profile">
              <Home />
            </ProtectedRoute>
          }
        />
        {/* Old static permissions route removed - using dynamic permissions instead */}
        <Route
          path="/dynamic-permissions"
          element={
            <ProtectedRoute requiredPage="permissions">
              <DynamicPermissions />
            </ProtectedRoute>
          }
        />
        <Route
          path="/user-management"
          element={
            <ProtectedRoute requiredPage="user-management">
              <UserManagement />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ReloadPrompt />
      <Router>
        <AppContent />
      </Router>
    </ThemeProvider>
  );
}

export default App;
