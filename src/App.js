import "./styles.css";
import React, { useState, useEffect, lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import toast, { Toaster, ToastBar, useToasterStore } from "react-hot-toast";
import Navbar from "./components/Navbar";
import SplashScreen from "./components/SplashScreen";
import {
  FeedSkeleton,
  DashboardSkeleton,
  AlumniDirectorySkeleton,
  ConnectionsSkeleton,
  MessagesSkeleton,
  JobsSkeleton,
  ProfileSkeleton,
} from "./components/Skeletons";

const preloadFeed = () => import("./pages/FeedPage");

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
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const FeedPage = lazy(preloadFeed);
const SinglePostPage = lazy(() => import("./pages/SinglePostPage"));
const AlumniList = lazy(() => import("./pages/AlumniList"));
const AlumniProfile = lazy(() => import("./pages/AlumniProfile"));

// ==============================
// AXIOS CONFIG & INTERCEPTOR
// ==============================
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
axios.defaults.baseURL = API_URL;

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      delete axios.defaults.headers.common["Authorization"];
      if (window.location.pathname !== "/login") {
        window.location.href = "/login?expired=true";
      }
    }
    return Promise.reject(error);
  }
);

// ==============================
// PERSISTENT TOAST HOST (DEDUPE + AUTO-DISMISS WATCHDOG)
// ==============================
const TOAST_TTL_MS = 3500;
const MAX_VISIBLE_TOASTS = 3;

const AppToastHost = () => {
  const { toasts } = useToasterStore();

  useEffect(() => {
    // Deduplicate identical active toasts and cap simultaneous toasts
    const seen = new Set();
    const visibleToasts = toasts.filter((t) => t.visible);

    visibleToasts.forEach((t, idx) => {
      const key = `${t.type}:${typeof t.message === "string" ? t.message : t.id}`;
      if (seen.has(key) || idx >= MAX_VISIBLE_TOASTS) {
        toast.dismiss(t.id);
      } else {
        seen.add(key);
      }
    });

    // Watchdog timer so no toast can remain stuck across route transitions
    const timers = visibleToasts
      .filter((t) => t.type !== "loading")
      .map((t) => {
        const ttl = typeof t.duration === "number" && t.duration > 0 ? t.duration : TOAST_TTL_MS;
        const elapsed = Date.now() - (t.createdAt || Date.now());
        const remaining = Math.max(200, ttl - elapsed + 150);
        return setTimeout(() => {
          toast.dismiss(t.id);
        }, remaining);
      });

    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [toasts]);

  return (
    <Toaster
      position="top-center"
      containerStyle={{ zIndex: 1100 }}
      toastOptions={{
        duration: TOAST_TTL_MS,
        style: {
          background: "var(--card-bg)",
          color: "var(--text-main)",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          boxShadow: "var(--shadow-md)",
        },
        success: {
          duration: TOAST_TTL_MS,
          iconTheme: {
            primary: "#059669",
            secondary: "#FFFFFF",
          },
        },
        error: {
          duration: 4000,
        },
        loading: {
          duration: 8000,
          iconTheme: {
            primary: "#059669",
            secondary: "#D1FAE5",
          },
        },
      }}
    >
      {(t) => (
        <ToastBar toast={t}>
          {({ icon, message }) => (
            <>
              {icon}
              {message}
              {t.type !== "loading" && (
                <button
                  type="button"
                  className="ca-toast-dismiss"
                  onClick={() => toast.dismiss(t.id)}
                  aria-label="Dismiss notification"
                >
                  ×
                </button>
              )}
            </>
          )}
        </ToastBar>
      )}
    </Toaster>
  );
};

// ==============================
// AUTH CONTEXT
// ==============================
const AuthContext = React.createContext();
export const useAuth = () => React.useContext(AuthContext);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

  useEffect(() => {
    const token = localStorage.getItem("token");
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
      const res = await axios.get("/api/auth/me", { timeout: 8000 });
      setUser(res.data.user);
    } catch (err) {
      localStorage.removeItem("token");
      delete axios.defaults.headers.common["Authorization"];
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    // Warm up FeedPage bundle in parallel with login request
    preloadFeed();
    const res = await axios.post("/api/auth/login", { email, password });
    localStorage.setItem("token", res.data.token);
    axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`;
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (formData) => {
    const res = await axios.post("/api/auth/register", formData);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    delete axios.defaults.headers.common["Authorization"];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      <SplashScreen active={loading} />
      {children}
    </AuthContext.Provider>
  );
};

// ==============================
// ROUTE WRAPPERS
// ==============================
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return null;
  }
  return user ? children : <Navigate to="/login" replace />;
};

const PrivateLayout = ({ children, fallback }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <Navbar />
      <div className="app-content" style={{ flex: 1 }}>
        <Suspense fallback={fallback || <PageSkeleton />}>{children}</Suspense>
      </div>
    </div>
  );
};

// ==============================
// GLOBAL LOADING SKELETON
// ==============================
export const PageSkeleton = () => {
  return <FeedSkeleton showSidebar={false} postCount={3} />;
};

// Smart routing: Shows Feed if logged in, Landing Page if not.
const IndexRoute = () => {
  const { user, loading, login } = useAuth();
  const [isGuestStarting, setIsGuestStarting] = useState(false);

  if (loading) return null;
  if (isGuestStarting) return <FeedSkeleton />;

  if (user) {
    return (
      <PrivateLayout fallback={<FeedSkeleton />}>
        <FeedPage />
      </PrivateLayout>
    );
  }

  const handleSilentGuestLogin = async () => {
    setIsGuestStarting(true);
    try {
      await login("alumninetworkplatform@gmail.com", "Guest123!");
      toast.success("Welcome to the Guest Feed!", { id: "auth-guest-success" });
    } catch (err) {
      toast.error("Could not load guest feed.", { id: "auth-guest-error" });
    } finally {
      setIsGuestStarting(false);
    }
  };

  return <LandingPage onExploreAsGuest={handleSilentGuestLogin} />;
};

// ==============================
// MAIN APP ROUTER
// ==============================
function App() {
  useEffect(() => {
    if (localStorage.getItem("theme") === "dark") {
      document.body.classList.add("dark-mode");
    }
  }, []);

  return (
    <>
      <AppToastHost />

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
              <Route
                path="/post/:id"
                element={
                  <PrivateRoute>
                    <PrivateLayout fallback={<FeedSkeleton showSidebar={false} postCount={1} />}>
                      <SinglePostPage />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute>
                    <PrivateLayout fallback={<DashboardSkeleton />}>
                      <DashboardPage />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <PrivateRoute>
                    <PrivateLayout>
                      <AdminPanel />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/alumni"
                element={
                  <PrivateRoute>
                    <PrivateLayout
                      fallback={
                        <div className="page-container">
                          <AlumniDirectorySkeleton />
                        </div>
                      }
                    >
                      <AlumniList />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/alumni/:id"
                element={
                  <PrivateRoute>
                    <PrivateLayout fallback={<ProfileSkeleton />}>
                      <AlumniProfile />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/connections"
                element={
                  <PrivateRoute>
                    <PrivateLayout fallback={<ConnectionsSkeleton />}>
                      <ConnectionsPage />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/profile/edit"
                element={
                  <PrivateRoute>
                    <PrivateLayout>
                      <EditProfile />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/messages"
                element={
                  <PrivateRoute>
                    <PrivateLayout
                      fallback={
                        <div className="page-container">
                          <div className="card" style={{ padding: 20 }}>
                            <MessagesSkeleton variant="inbox" />
                          </div>
                        </div>
                      }
                    >
                      <MessagesPage />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/jobs"
                element={
                  <PrivateRoute>
                    <PrivateLayout fallback={<JobsSkeleton />}>
                      <JobsPage />
                    </PrivateLayout>
                  </PrivateRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </Router>
    </>
  );
}
export default App;
