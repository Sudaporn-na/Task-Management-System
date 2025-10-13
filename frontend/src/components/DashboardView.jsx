import { useState, useEffect, useCallback, useContext } from "react";
import {
  Loader,
  CheckCircle,
  RefreshCcw,
  MessageCircleMore,
  Calendar,
  User,
  X,
} from "lucide-react";
import { format, parseISO, isBefore } from "date-fns";
import MessageContext from "../context/MessageContext";

// const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";


const DashboardView = () => {
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [keyword, setKeyword] = useState("");
  const [month, setMonth] = useState("");

  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState(null);

  const { showMessage } = useContext(MessageContext);

  // โหลดโปรไฟล์
  const fetchProfile = async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    try {
      const res = await fetch(`${VITE_API_BASE_URL}/api/profile/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setProfile(data);
      else showMessage(data.error || "ไม่สามารถโหลดโปรไฟล์ได้", "error");
    } catch {
      showMessage("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้", "error");
    }
  };

  const updateProfile = async (updated) => {
    const token = localStorage.getItem("accessToken");
    try {
      const formData = new FormData();
      formData.append("full_name", updated.full_name);
      formData.append("bio", updated.bio);
      if (updated.avatar) formData.append("avatar", updated.avatar);

      const res = await fetch(`${VITE_API_BASE_URL}/api/profile/`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (res.ok) {
        showMessage("บันทึกโปรไฟล์สำเร็จ", "success");
        setProfileOpen(false);
        fetchProfile();
      } else {
        showMessage("แก้ไขโปรไฟล์ล้มเหลว", "error");
      }
    } catch {
      showMessage("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้", "error");
    }
  };

  // โหลดสถิติ
  const fetchStats = useCallback(async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    try {
      const res = await fetch(`${VITE_API_BASE_URL}/api/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setStats(data);
    } catch {
      showMessage("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้", "error");
    }
  }, [showMessage]);

  // โหลดงาน
  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setIsLoading(false);
      return;
    }
    try {
      // const url = new URL(`${VITE_API_BASE_URL}/api/tasks`);
      const url = new URL(`${VITE_API_BASE_URL || ''}/api/tasks`, window.location.origin);
      if (keyword) url.searchParams.append("q", keyword);
      if (month) url.searchParams.append("month", month);

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        const sorted = [...data].sort((a, b) => {
          if (a.status === "completed" && b.status !== "completed") return 1;
          if (a.status !== "completed" && b.status === "completed") return -1;
          if (a.priority === "high" && b.priority !== "high") return -1;
          if (a.priority !== "high" && b.priority === "high") return 1;
          if (a.due_date && b.due_date) {
            return isBefore(parseISO(a.due_date), parseISO(b.due_date)) ? -1 : 1;
          }
          return 0;
        });
        setTasks(sorted);
      }
    } catch {
      showMessage("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้", "error");
    } finally {
      setIsLoading(false);
    }
  }, [keyword, month, showMessage]);

  useEffect(() => {
    fetchStats();
    fetchTasks();
    fetchProfile();
  }, [fetchStats, fetchTasks]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">สรุปภาพรวมงาน</h2>
        <button
          onClick={() => setProfileOpen(true)}
          className="flex items-center gap-2 px-3 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
        >
          <User className="w-5 h-5" />
          โปรไฟล์
        </button>
      </div>

      {/* 🔹 Modal โปรไฟล์ */}
      {profileOpen && profile && (
        <ProfileModal
          profile={profile}
          onClose={() => setProfileOpen(false)}
          onSave={updateProfile}
        />
      )}

      {/* 🔹 สถิติ */}
      {!stats ? (
        <div className="flex justify-center items-center h-32">
          <Loader className="animate-spin text-indigo-500 w-8 h-8" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="งานทั้งหมด"
            value={stats?.total_tasks || 0}
            icon={<MessageCircleMore className="w-10 h-10 text-indigo-500" />}
          />
          <StatCard
            label="งานที่เสร็จแล้ว"
            value={stats?.completed_tasks || 0}
            icon={<CheckCircle className="w-10 h-10 text-green-500" />}
          />
          <StatCard
            label="งานที่ค้างอยู่"
            value={stats?.pending_tasks || 0}
            icon={<RefreshCcw className="w-10 h-10 text-rose-500" />}
          />
        </div>
      )}

      {/* 🔹 ฟิลเตอร์ */}
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <input
          type="text"
          placeholder="ค้นหางาน..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          className="px-3 py-2 border rounded-lg flex-1 min-w-[200px]"
        />
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-3 py-2 border rounded-lg"
        />
      </div>

      {/* 🔹 งาน */}
      <h3 className="text-2xl font-semibold text-gray-800 mt-6">
        งานตามลำดับความสำคัญ
      </h3>
      {isLoading ? (
        <div className="flex justify-center items-center h-32">
          <Loader className="animate-spin text-indigo-500 w-8 h-8" />
        </div>
      ) : tasks.length > 0 ? (
        <ul className="space-y-3">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </ul>
      ) : (
        <p className="text-center text-gray-500 p-4">
          {month
            ? "ไม่มีงานในเดือนนี้"
            : keyword
            ? "ไม่พบงานที่ตรงกับคำค้นหา"
            : "ยังไม่มีงานในระบบ"}
        </p>
      )}
    </div>
  );
};

// 🔹 Modal โปรไฟล์
const ProfileModal = ({ profile, onClose, onSave }) => {
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(
    profile.avatar_url
      ? `${VITE_API_BASE_URL}${profile.avatar_url}`
      : "https://via.placeholder.com/100"
  );

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatar(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ full_name: fullName, bio, avatar });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-2xl shadow-2xl max-w-md w-full relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-gray-800"
        >
          <X className="w-6 h-6" />
        </button>
        <h3 className="text-2xl font-bold text-indigo-600 mb-6 flex items-center gap-2">
          <User className="w-6 h-6" />
          โปรไฟล์ผู้ใช้
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <img
              src={preview}
              alt="avatar"
              className="w-24 h-24 rounded-full border object-cover"
            />
            <input type="file" accept="image/*" onChange={handleFileChange} />
          </div>

          {/* Username / Email */}
          <div>
            <label className="block text-sm font-medium mb-1">Username</label>
            <input
              type="text"
              value={profile.username}
              disabled
              className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="text"
              value={profile.email}
              disabled
              className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-500"
            />
          </div>

          {/* Full name & Bio */}
          <div>
            <label className="block text-sm font-medium mb-1">ชื่อ-นามสกุล</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
              rows="3"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
          >
            บันทึก
          </button>
        </form>
      </div>
    </div>
  );
};

// 🔹 งาน (Item)
const TaskItem = ({ task }) => (
  <li
    className={`p-4 rounded-xl border shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between ${
      task.priority === "high"
        ? "bg-red-100 border-red-300"
        : "bg-white border-gray-200"
    }`}
  >
    <div>
      <h4
        className={`font-bold text-lg ${
          task.status === "completed"
            ? "line-through text-gray-500"
            : "text-gray-800"
        }`}
      >
        {task.title}
      </h4>
      <p className="text-sm text-gray-600">{task.description}</p>
      <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
        {task.priority && (
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
              task.priority === "high"
                ? "bg-red-500 text-white"
                : "bg-gray-200"
            }`}
          >
            {task.priority}
          </span>
        )}
        {task.due_date && (
          <span className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            {format(parseISO(task.due_date), "dd/MM/yyyy")}
          </span>
        )}
      </div>
    </div>
    <span
      className={`mt-2 sm:mt-0 px-3 py-1 rounded-full text-xs font-semibold ${
        task.status === "completed"
          ? "bg-green-100 text-green-700"
          : "bg-yellow-100 text-yellow-700"
      }`}
    >
      {task.status}
    </span>
  </li>
);

// 🔹 Card สถิติ
const StatCard = ({ label, value, icon }) => (
  <div className="bg-gray-100 p-6 rounded-xl shadow-sm flex flex-col items-center text-center gap-4">
    {icon}
    <span className="text-5xl font-extrabold text-gray-800">{value}</span>
    <span className="text-gray-600 font-medium">{label}</span>
  </div>
);

export default DashboardView;
