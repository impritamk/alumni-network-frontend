import "./styles.css";
import React, { useState, useEffect, lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import AppShell from "./components/AppShell";
import {
  DEMO_USER,
  ensureSeedData,
  getLocalUser,
  isDemoSession,
  setDemoSession,
  updateLocalUser,
} from "./services/dataService";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const VerifyOtp = lazy(() => import("./pages/VerifyOtp"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const LandingPage = lazy(() => import("./pages/LandingPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const JobsPage = lazy(() => import("./pages/JobsPage"));
const ConnectionsPage = lazy(() => import("./pages/ConnectionsPage"));
const MessagesPage = lazy(() => import("./pages/MessagesPage"));
const EventsPage = lazy(() => import("./pages/EventsPage"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const FeedPage = lazy(() => import("./pages/FeedPage"));
const SinglePostPage = lazy(() => import("./pages/SinglePostPage"));
const AlumniList = lazy(() => import("./pages/AlumniList"));
const AlumniProfile = lazy(() => import("./pages/AlumniProfile"));

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
axios.defaults.baseURL = API_URL;

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401 && !isDemoSession()) {
      localStorage.removeItem("token");
      delete axios.defaults.headers.common["Authorization"];
      if (window.location.pathname !== "/login") {
        window.location.href = "/login?expired=true";
      }
    }
    return Promise.reject(error);
  }
);

const AuthContext = React.createContext();
export const useAuth = () => React.useContext(AuthContext);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ensureSeedData();
    const token = localStorage.getItem("token");
    if (token === "demo-local-token" || isDemoSession()) {
      setUser(getLocalUser());
      setLoading(false);
      return;
    }
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUser = async () => {
    try {
      const res = await axios.get("/api/auth/me", { timeout: 3500 });
      setUser(res.data.user);
    } catch (err) {
      if (!err.response) {
        // Backend offline — gracefully fall back to local session if token existed
        setDemoSession(true);
        setUser(getLocalUser());
      } else {
        localStorage.removeItem("token");
        delete axios.defaults.headers.common["Authorization"];
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const isGuest = email === "alumninetworkplatform@gmail.com";
    try {
      const res = await axios.post("/api/auth/login", { email, password }, { timeout: 3500 });
      setDemoSession(false);
      localStorage.setItem("token", res.data.token);
      axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`;
      setUser(res.data.user);
      return res.data.user;
    } catch (err) {
      // Seamless local demo session fallback when backend isn't running or guest login is used
      if (!err.response || isGuest) {
        const namePart = (email || "rahul").split("@")[0].split(".")[0];
        const cleanName = namePart ? namePart.charAt(0).toUpperCase() + namePart.slice(1) : "Rahul";
        const demoProfile = isGuest
          ? DEMO_USER
          : {
              ...DEMO_USER,
              email,
              first_name: cleanName,
              last_name: "Alumni",
            };
        setDemoSession(true, demoProfile);
        setUser(demoProfile);
        return demoProfile;
      }
      throw err;
    }
  };

  const loginAsDemo = () => {
    setDemoSession(true, DEMO_USER);
    setUser(getLocalUser());
    return getLocalUser();
  };

  const register = async (formData) => {
    try {
      const res = await axios.post("/api/auth/register", formData, { timeout: 3500 });
      return res.data;
    } catch (err) {
      if (!err.response) {
        const localNewUser = {
          ...DEMO_USER,
          id: `user-${Date.now()}`,
          email: formData.email,
          first_name: formData.firstName || "Student",
          last_name: formData.lastName || "CEC",
          college_name: formData.collegeName || "Chaibasa Engineering College",
          passout_year: formData.passoutYear || 2026,
        };
        setDemoSession(true, localNewUser);
        setUser(localNewUser);
        return { message: "Account created in local workspace mode", offlineDemo: true };
      }
      throw err;
    }
  };

  const updateUser = (updates) => {
    const updated = updateLocalUser(updates);
    setUser((prev) => ({ ...(prev || {}), ...updated }));
    return updated;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setDemoSession(false);
    delete axios.defaults.headers.common["Authorization"];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, loginAsDemo, register, updateUser, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageSkeleton />;
  return user ? children : <Navigate to="/login" replace />;
};

const PrivateLayout = ({ children, wideMode = false }) => {
  return <AppShell wideMode={wideMode}>{children}</AppShell>;
};

export const PageSkeleton = () => {
  return (
    <div style={{ maxWidth: 680, margin: "24px auto", padding: "0 16px" }}>
      <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div className="skeleton" style={{ width: "36%", height: 22 }} />
        <div className="skeleton" style={{ width: 96, height: 32, borderRadius: 8 }} />
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div className="skeleton" style={{ width: 40, height: 40, borderRadius: "50%" }} />
            <div style={{ flex: 1 }}>
              <div className="skeleton" style={{ width: "42%", height: 14, marginBottom: 6 }} />
              <div className="skeleton" style={{ width: "26%", height: 10 }} />
            </div>
          </div>
          <div className="skeleton" style={{ width: "92%", height: 12 }} />
          <div className="skeleton" style={{ width: "74%", height: 12 }} />
        </div>
      ))}
    </div>
  );
};

const IndexRoute = () => {
  const { user, loading, loginAsDemo } = useAuth();
  if (loading) return <PageSkeleton />;
  if (user) {
    return (
      <PrivateLayout>
        <FeedPage />
      </PrivateLayout>
    );
  }
  const handleExplore = () => {
    loginAsDemo();
    toast.success("Welcome to ConnectAlumni Interactive Workspace!");
  };
  return <LandingPage onExploreAsGuest={handleExplore} />;
};

function App() {
  useEffect(() => {
    if (localStorage.getItem("theme") === "dark") {
      document.body.classList.add("dark-mode");
    }
  }, []);

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2800,
          style: {
            background: "var(--card-bg)",
            color: "var(--text-main)",
            border: "1px solid var(--border-color)",
            fontSize: "13.5px",
            fontWeight: 500,
          },
        }}
      />
      <Router>
        <AuthProvider>
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-otp" element={<VerifyOtp />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              <Route path="/" element={<IndexRoute />} />
              <Route path="/post/:id" element={<PrivateRoute><PrivateLayout><SinglePostPage /></PrivateLayout></PrivateRoute>} />
              <Route path="/dashboard" element={<PrivateRoute><PrivateLayout><DashboardPage /></PrivateLayout></PrivateRoute>} />
              <Route path="/admin" element={<PrivateRoute><PrivateLayout wideMode><AdminPanel /></PrivateLayout></PrivateRoute>} />
              <Route path="/alumni" element={<PrivateRoute><PrivateLayout><AlumniList /></PrivateLayout></PrivateRoute>} />
              <Route path="/alumni/:id" element={<PrivateRoute><PrivateLayout><AlumniProfile /></PrivateLayout></PrivateRoute>} />
              <Route path="/connections" element={<PrivateRoute><PrivateLayout><ConnectionsPage /></PrivateLayout></PrivateRoute>} />
              <Route path="/messages" element={<PrivateRoute><PrivateLayout wideMode><MessagesPage /></PrivateLayout></PrivateRoute>} />
              <Route path="/jobs" element={<PrivateRoute><PrivateLayout><JobsPage /></PrivateLayout></PrivateRoute>} />
              <Route path="/events" element={<PrivateRoute><PrivateLayout><EventsPage /></PrivateLayout></PrivateRoute>} />
              <Route path="/profile/edit" element={<PrivateRoute><PrivateLayout><EditProfile /></PrivateLayout></PrivateRoute>} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </Router>
    </>
  );
}

export default App;
