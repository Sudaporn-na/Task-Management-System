import { useState, useContext } from "react";
import { Loader, X } from "lucide-react";
import { format, parseISO } from "date-fns";
import MessageContext from "../context/MessageContext";

// const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";


const TaskForm = ({ onClose, onSave, editingTask }) => {
  const [title, setTitle] = useState(editingTask?.title || "");
  const [description, setDescription] = useState(editingTask?.description || "");
  const [status, setStatus] = useState(editingTask?.status || "pending");
  const [priority, setPriority] = useState(editingTask?.priority || "medium");
  const [dueDate, setDueDate] = useState(
    editingTask?.due_date ? format(parseISO(editingTask.due_date), "yyyy-MM-dd") : ""
  );
  const [isLoading, setIsLoading] = useState(false);
  const { showMessage } = useContext(MessageContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    const token = localStorage.getItem("accessToken");
    const taskData = {
      title,
      description,
      status,
      priority,
      due_date: dueDate ? `${dueDate}T00:00:00Z` : null,
    };
    const method = editingTask ? "PUT" : "POST";
    const url = editingTask
      ? `${VITE_API_BASE_URL}/api/tasks/${editingTask.id}`
      : `${VITE_API_BASE_URL}/api/tasks`;

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(taskData),
      });
      const data = await res.json();
      if (res.ok) {
        showMessage("บันทึกงานสำเร็จ", "success");
        onSave();
      } else {
        showMessage(data.error || "เกิดข้อผิดพลาดในการบันทึกงาน", "error");
      }
    } catch (err) {
      showMessage("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-100 p-6 rounded-xl shadow-inner">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-gray-800">
          {editingTask ? "แก้ไขงาน" : "สร้างงานใหม่"}
        </h3>
        <button onClick={onClose} className="p-1 rounded-full text-gray-500 hover:bg-gray-200">
          <X className="w-5 h-5" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ชื่องาน" className="px-4 py-2 border rounded-lg" required />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="รายละเอียด" className="px-4 py-2 border rounded-lg" />
        <div className="grid grid-cols-2 gap-4">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-4 py-2 border rounded-lg">
            <option value="pending">กำลังทำ</option>
            <option value="in_progress">กำลังดำเนินการ</option>
            <option value="completed">เสร็จแล้ว</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="px-4 py-2 border rounded-lg">
            <option value="low">ต่ำ</option>
            <option value="medium">ปานกลาง</option>
            <option value="high">สูง</option>
          </select>
        </div>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="px-4 py-2 border rounded-lg" />
        <button type="submit" disabled={isLoading} className="bg-indigo-500 text-white px-6 py-3 rounded-lg hover:bg-indigo-600 flex justify-center items-center">
          {isLoading && <Loader className="animate-spin mr-2" />} บันทึกงาน
        </button>
      </form>
    </div>
  );
};

export default TaskForm;
