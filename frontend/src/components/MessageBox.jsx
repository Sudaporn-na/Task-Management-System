import { useContext } from "react";
import MessageContext from "../context/MessageContext";

const MessageBox = () => {
  const { message } = useContext(MessageContext);

  const getMessageClass = (type) => {
    switch (type) {
      case "success":
        return "bg-green-500 text-white";
      case "error":
        return "bg-red-500 text-white";
      case "info":
        return "bg-blue-500 text-white";
      default:
        return "hidden";
    }
  };

  return (
    <div
      className={`fixed top-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300 ${getMessageClass(
        message.type
      )} ${message.text ? "opacity-100" : "opacity-0"}`}
    >
      {message.text}
    </div>
  );
};

export default MessageBox;
