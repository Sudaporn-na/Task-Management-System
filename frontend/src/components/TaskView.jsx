import { useState, useEffect, useCallback, useContext } from "react";
import {
  Loader,
  PlusCircle,
  CheckCircle,
  Edit,
  Trash2,
  Eye,
  X,
  AlertTriangle,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import MessageContext from "../context/MessageContext";
import TaskForm from "./TaskForm";

// const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";


const TaskView = () => {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [filterStatus, setFilterStatus] = useState("");
  const [keyword, setKeyword] = useState("");
  const [month, setMonth] = useState("");

  const [selectedTask, setSelectedTask] = useState(null); // modal รายละเอียด
  const [confirmOpen, setConfirmOpen] = useState(false); // modal ยืนยันลบ
  const [taskPendingDelete, setTaskPendingDelete] = useState(null);

  const { showMessage } = useContext(MessageContext);

  // ✅ fetch tasks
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
      if (filterStatus) url.searchParams.append("status", filterStatus);
      if (keyword) url.searchParams.append("q", keyword);
      if (month) url.searchParams.append("month", month);

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setTasks(data);
      } else {
        showMessage(data.error || "ไม่สามารถดึงข้อมูลงานได้", "error");
      }
    } catch {
      showMessage("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้", "error");
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, keyword, month, showMessage]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // ✅ handle action
  const handleAction = async (method, url, body, successMessage) => {
    const token = localStorage.getItem("accessToken");
    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: body ? JSON.stringify(body) : null,
      });
      const data = await res.json();
      if (res.ok) {
        showMessage(successMessage, "success");
        fetchTasks();
        setIsFormOpen(false);
        setEditingTask(null);
      } else {
        showMessage(data.error || "เกิดข้อผิดพลาดในการทำรายการ", "error");
      }
    } catch {
      showMessage("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้", "error");
    }
  };

  const handleToggleStatus = (task) => {
    const newStatus = task.status === "completed" ? "pending" : "completed";
    handleAction(
      "PUT",
      `${VITE_API_BASE_URL}/api/tasks/${task.id}`,
      { status: newStatus },
      "อัปเดตสถานะสำเร็จ"
    );
  };

  // ----- ยืนยันก่อนลบ -----
  const requestDelete = (task) => {
    setTaskPendingDelete(task);
    setConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!taskPendingDelete) return;
    await handleAction(
      "DELETE",
      `${VITE_API_BASE_URL}/api/tasks/${taskPendingDelete.id}`,
      null,
      "ลบงานสำเร็จ"
    );
    setTaskPendingDelete(null);
    setConfirmOpen(false);
  };

  const cancelDelete = () => {
    setTaskPendingDelete(null);
    setConfirmOpen(false);
  };
  // -----------------------

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-3xl font-bold text-center text-gray-800">
        รายการงาน
      </h2>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <div className="flex items-center gap-2 text-gray-600">
          <span className="font-medium">สถานะ:</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          >
            <option value="">ทั้งหมด</option>
            <option value="pending">กำลังทำ</option>
            <option value="completed">เสร็จแล้ว</option>
          </select>
        </div>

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

        <div className="w-full flex justify-center mt-2">
            <button
                onClick={() => { setEditingTask(null); setIsFormOpen(true); }}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white font-medium rounded-lg shadow-sm hover:bg-indigo-600"
            >
                <PlusCircle className="w-5 h-5" />
                เพิ่มงานใหม่
            </button>
        </div>


      {isFormOpen && (
        <TaskForm
          onClose={() => setIsFormOpen(false)}
          onSave={fetchTasks}
          editingTask={editingTask}
        />
      )}

      {/* Tasks List */}
      {isLoading ? (
        <div className="flex justify-center items-center h-48">
          <Loader className="animate-spin text-indigo-500 w-8 h-8" />
        </div>
      ) : (
        <ul className="space-y-4">
          {tasks.length > 0 ? (
            tasks.map((task) => (
              <li
                key={task.id}
                className="bg-gray-100 p-4 rounded-xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
              >
                <div className="flex-1">
                  <h3
                    className={`font-bold text-lg ${
                      task.status === "completed"
                        ? "line-through text-gray-500"
                        : "text-gray-800"
                    }`}
                  >
                    {task.title}
                  </h3>
                  <p className="text-sm text-gray-600">{task.description}</p>
                  <div className="flex gap-2 text-xs text-gray-500 mt-2">
                    {task.priority && <span>Priority: {task.priority}</span>}
                    {task.due_date && (
                      <span>
                        Due: {format(parseISO(task.due_date), "dd/MM/yyyy")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedTask(task)}
                    className="p-2 rounded-full border border-indigo-500 text-indigo-500 hover:bg-indigo-50"
                    title="รายละเอียด"
                  >
                    <Eye className="w-5 h-5" />
                  </button>

                  <button
                    onClick={() => handleToggleStatus(task)}
                    className={`p-2 rounded-full ${
                      task.status === "completed"
                        ? "bg-green-500 text-white"
                        : "border border-green-500 text-green-500 hover:bg-green-50"
                    }`}
                    title="เปลี่ยนสถานะ"
                  >
                    <CheckCircle className="w-5 h-5" />
                  </button>

                  <button
                    onClick={() => {
                      setEditingTask(task);
                      setIsFormOpen(true);
                    }}
                    className="p-2 rounded-full border border-blue-500 text-blue-500 hover:bg-blue-50"
                    title="แก้ไข"
                  >
                    <Edit className="w-5 h-5" />
                  </button>

                  <button
                    onClick={() => requestDelete(task)}
                    className="p-2 rounded-full border border-rose-500 text-rose-500 hover:bg-rose-50"
                    title="ลบ"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </li>
            ))
          ) : (
            <div className="text-center text-gray-500 p-8">
              {month
                ? "ไม่มีงานในเดือนนี้"
                : keyword
                ? "ไม่พบนงานที่ตรงกับคำค้นหา"
                : "ยังไม่มีงานในรายการ"}
            </div>
          )}
        </ul>
      )}

      {/* Modal รายละเอียด */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onEdit={() => {
            setEditingTask(selectedTask);
            setIsFormOpen(true);
            setSelectedTask(null);
          }}
          onDelete={() => {
            setSelectedTask(null);
            requestDelete(selectedTask);
          }}
        />
      )}

      {/* Confirm Delete */}
      {confirmOpen && (
        <ConfirmDialog
          title="ยืนยันการลบงาน"
          message={
            <>
              ต้องการลบงาน{" "}
              <span className="font-semibold">
                “{taskPendingDelete?.title || ""}”
              </span>{" "}
              หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้
            </>
          }
          confirmText="ลบงาน"
          cancelText="ยกเลิก"
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        />
      )}
    </div>
  );
};

// Modal รายละเอียดงาน
const TaskDetailModal = ({ task, onClose, onEdit, onDelete }) => (
  <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
    <div className="bg-white p-6 rounded-2xl shadow-2xl max-w-lg w-full relative">
      <button
        onClick={onClose}
        className="absolute top-3 right-3 text-gray-500 hover:text-gray-800"
      >
        <X className="w-6 h-6" />
      </button>
      <h3 className="text-2xl font-bold text-indigo-600 mb-6 flex items-center gap-2">
        <Eye className="w-6 h-6" />
        รายละเอียดงาน
      </h3>
      <div className="space-y-3 text-gray-700">
        <p><span className="font-medium">ชื่องาน:</span> {task.title}</p>
        <p><span className="font-medium">รายละเอียด:</span> {task.description || "—"}</p>
        <p><span className="font-medium">สถานะ:</span> {task.status}</p>
        <p><span className="font-medium">ความสำคัญ:</span> {task.priority}</p>
        {task.due_date && (
          <p>
            <span className="font-medium">วันครบกำหนด:</span>{" "}
            {format(parseISO(task.due_date), "dd/MM/yyyy")}
          </p>
        )}
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button
          onClick={onEdit}
          className="px-4 py-2 border border-blue-500 text-blue-600 rounded-lg hover:bg-blue-50"
        >
          แก้ไข
        </button>
        <button
          onClick={onDelete}
          className="px-4 py-2 border border-rose-500 text-rose-600 rounded-lg hover:bg-rose-50"
        >
          ลบ
        </button>
      </div>
    </div>
  </div>
);

// Confirm Dialog
const ConfirmDialog = ({
  title,
  message,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
      <div className="flex items-center gap-3 text-rose-600 mb-3">
        <AlertTriangle className="w-6 h-6" />
        <h4 className="text-xl font-bold">{title}</h4>
      </div>
      <p className="text-gray-700 leading-6">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          {cancelText}
        </button>
        <button
          onClick={onConfirm}
          className="px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700"
        >
          {confirmText}
        </button>
      </div>
    </div>
  </div>
);

export default TaskView;
