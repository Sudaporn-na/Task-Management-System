import { useState, useContext } from "react";
import { Loader } from "lucide-react";
import AuthContext from "../context/AuthContext";
import MessageContext from "../context/MessageContext";

// const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

const AuthForm = ({ type }) => {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);

  const { handleLogin, handleRegister } = useContext(AuthContext);
  const { showMessage } = useContext(MessageContext);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const url = `${VITE_API_BASE_URL}/api/auth/${
        type === "login" ? "login" : "register"
      }`;

      const body =
        type === "login"
          ? { email: form.email, password: form.password }
          : { username: form.username, email: form.email, password: form.password };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        if (type === "login") {
          handleLogin(data);
        } else {
          handleRegister();
        }
      } else {
        showMessage(data.error || "❌ เกิดข้อผิดพลาดในการทำรายการ", "error");
      }
    } catch (err) {
      console.error(err);
      showMessage("🚨 ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 animate-fadeIn"
    >
      <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-4">
        {type === "login" ? "🔑 เข้าสู่ระบบ" : "📝 สมัครสมาชิก"}
      </h2>

      {type === "register" && (
        <div>
          <label className="block text-sm font-medium text-gray-600 mb-1">
            ชื่อผู้ใช้
          </label>
          <input
            type="text"
            name="username"
            value={form.username}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            placeholder="กรอกชื่อผู้ใช้"
            required
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">
          อีเมล
        </label>
        <input
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          placeholder="กรอกอีเมล"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1">
          รหัสผ่าน
        </label>
        <input
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
          placeholder="••••••••"
          required
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full px-6 py-3 font-bold text-lg rounded-lg shadow-md flex items-center justify-center transition 
          ${isLoading ? "bg-indigo-300 cursor-not-allowed" : "bg-indigo-500 hover:bg-indigo-600 text-white"}`}
      >
        {isLoading && <Loader className="animate-spin mr-2 h-5 w-5" />}
        {type === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
      </button>
    </form>
  );
};

export default AuthForm;
