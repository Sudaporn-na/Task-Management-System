import { useState, useEffect, useCallback } from "react";
import { createRoot } from "react-dom/client";
import { Loader } from "lucide-react";
import AuthContext from "./context/AuthContext";
import MessageContext from "./context/MessageContext";
import Header from "./components/Header";
import MessageBox from "./components/MessageBox";
import AuthForm from "./components/AuthForm";
import TaskView from "./components/TaskView";
import DashboardView from "./components/DashboardView";

// const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";


function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState("login");
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [message, setMessage] = useState({ text: "", type: "" });

  const showMessage = useCallback((text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 5000);
  }, []);

  const checkAuth = useCallback(async () => {
    setIsAuthLoading(true);
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setUser(null);
      setIsAuthLoading(false);
      return;
    }
    try {
      const res = await fetch(`${VITE_API_BASE_URL}/api/tasks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(res.ok);
      if (!res.ok) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      }
    } catch {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      setUser(null);
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const handleLogin = (data) => {
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    setUser(true);
    setView("dashboard");
    showMessage("เข้าสู่ระบบสำเร็จ", "success");
  };

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    setUser(null);
    setView("login");
    showMessage("ออกจากระบบสำเร็จ", "success");
  };

  const handleRegister = () => {
    setView("login");
    showMessage("สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ", "success");
  };

  return (
    <AuthContext.Provider value={{ user, handleLogin, handleLogout, handleRegister }}>
      <MessageContext.Provider value={{ message, showMessage }}>
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
          <Header setView={setView} user={user} handleLogout={handleLogout} />
          <MessageBox />
          <div className="w-full max-w-2xl bg-white shadow-xl rounded-2xl p-6 sm:p-8 mt-4 md:mt-8 border border-gray-200">
            {isAuthLoading ? (
              <div className="flex justify-center items-center h-48">
                <Loader className="animate-spin text-indigo-500 w-8 h-8" />
              </div>
            ) : (
              <>
                {view === "login" && <AuthForm type="login" />}
                {view === "register" && <AuthForm type="register" />}
                {user && (
                  <>
                    {view === "tasks" && <TaskView />}
                    {view === "dashboard" && <DashboardView />}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </MessageContext.Provider>
    </AuthContext.Provider>
  );
}

export default App;

const root = createRoot(document.getElementById("root"));
root.render(<App />);
