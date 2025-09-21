import { CircleUser, SquarePen, UserPlus, LogOut, CheckCircle, LayoutDashboard } from "lucide-react";

const Header = ({ setView, user, handleLogout }) => (
  <nav className="w-full max-w-2xl bg-white shadow-lg rounded-2xl p-4 flex justify-between items-center border border-gray-200">
    <h1 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2">
      <SquarePen className="text-indigo-500" />
      <span className="hidden sm:inline">Task Management</span>
    </h1>
    <div className="flex items-center gap-2 sm:gap-4">
      {user ? (
        <>
          <button onClick={() => setView("dashboard")} className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base font-medium rounded-lg text-white bg-indigo-500 hover:bg-indigo-600 transition-colors">
            <LayoutDashboard className="w-4 h-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
          <button onClick={() => setView("tasks")} className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base font-medium rounded-lg text-indigo-500 border border-indigo-500 hover:bg-indigo-50 transition-colors">
            <CheckCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Tasks</span>
          </button>
          <button onClick={handleLogout} className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base font-medium rounded-lg text-white bg-rose-500 hover:bg-rose-600 transition-colors">
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </>
      ) : (
        <>
          <button onClick={() => setView("login")} className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base font-medium rounded-lg text-white bg-green-500 hover:bg-green-600 transition-colors">
            <CircleUser className="w-4 h-4" />
            <span>Login</span>
          </button>
          <button onClick={() => setView("register")} className="flex items-center gap-1 sm:gap-2 px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base font-medium rounded-lg text-indigo-500 border border-indigo-500 hover:bg-indigo-50 transition-colors">
            <UserPlus className="w-4 h-4" />
            <span>Register</span>
          </button>
        </>
      )}
    </div>
  </nav>
);

export default Header;
