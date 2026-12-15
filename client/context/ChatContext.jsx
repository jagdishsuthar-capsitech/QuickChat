import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AuthContext } from "./AuthContext";
import toast from "react-hot-toast";

export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [unseenMessages, setUnseenMessages] = useState({});
  const [typingUsers, setTypingUsers] = useState({});
  const [notificationPermission, setNotificationPermission] = useState(() =>
    typeof Notification === "undefined"
      ? "unsupported"
      : Notification.permission,
  );
  const getMessagesRequestRef = useRef(0);
  const seenMessageIdsRef = useRef(new Set());
  const deleteTimersRef = useRef(new Map());

  const { socket, axios } = useContext(AuthContext);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof Notification === "undefined") {
      toast.error("Desktop notifications are not supported by this browser");
      return;
    }

    if (Notification.permission === "denied") {
      toast.error("Notifications are blocked in your browser settings");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);

      if (permission === "granted") {
        toast.success("Desktop notifications enabled");
      } else {
        toast.error("Desktop notifications were not enabled");
      }
    } catch (error) {
      console.error("Failed to request notification permission:", error);
      toast.error("Could not enable desktop notifications");
    }
  }, []);

  const clearMessageDeletionTimer = useCallback((messageId) => {
    const timer = deleteTimersRef.current.get(messageId);
    if (timer) {
      clearTimeout(timer);
      deleteTimersRef.current.delete(messageId);
    }
  }, []);

  const scheduleMessageDeletion = useCallback(
    (message) => {
      if (!message?.deleteAt) return;

      const messageId = String(message._id);
      clearMessageDeletionTimer(messageId);

      const remainingMs = new Date(message.deleteAt).getTime() - Date.now();
      if (remainingMs <= 0) {
        setMessages((prevMessages) =>
          prevMessages.filter((item) => item._id !== messageId),
        );
        return;
      }

      const timer = setTimeout(() => {
        deleteTimersRef.current.delete(messageId);
        setMessages((prevMessages) =>
          prevMessages.filter((item) => item._id !== messageId),
        );
      }, remainingMs);

      deleteTimersRef.current.set(messageId, timer);
    },
    [clearMessageDeletionTimer],
  );

  // Function to get all users for sidebar
  const getUsers = async () => {
    try {
      const { data } = await axios.get("/api/messages/users");

      if (data.success) {
        setUsers(data.users);
        setUnseenMessages(data.unseenMessages);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  // Function to get messages for selected user
  const getMessages = async (userId) => {
    const requestId = ++getMessagesRequestRef.current;
    setMessages([]);

    try {
      const { data } = await axios.get(`/api/messages/${userId}`);

      if (data.success && requestId === getMessagesRequestRef.current) {
        setMessages((previousMessages) => {
          const messagesById = new Map(
            data.messages.map((message) => [message._id, message]),
          );

          previousMessages.forEach((message) => {
            if (!messagesById.has(message._id)) {
              messagesById.set(message._id, message);
            }
          });

          return Array.from(messagesById.values()).sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
          );
        });
        data.messages.forEach(scheduleMessageDeletion);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  // Function to send message to selected user
  const sendMessage = async (messageData) => {
    try {
      const { data } = await axios.post(
        `/api/messages/send/${selectedUser._id}`,
        messageData,
      );

      if (data.success) {
        setMessages((prevMessages) => {
          const message = seenMessageIdsRef.current.has(data.newMessage._id)
            ? { ...data.newMessage, seen: true }
            : data.newMessage;

          return [...prevMessages, message];
        });
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const editMessage = async (messageId, text) => {
    try {
      const { data } = await axios.put(`/api/messages/edit/${messageId}`, {
        text,
      });

      if (data.success) {
        setMessages((prevMessages) =>
          prevMessages.map((message) =>
            message._id === messageId ? data.message : message,
          ),
        );
        scheduleMessageDeletion(data.message);
        return true;
      }

      toast.error(data.message);
    } catch (error) {
      toast.error(error.message);
    }

    return false;
  };

  const deleteMessage = async (messageId) => {
    try {
      const { data } = await axios.delete(`/api/messages/delete/${messageId}`);

      if (data.success) {
        clearMessageDeletionTimer(messageId);
        setMessages((prevMessages) =>
          prevMessages.filter((message) => message._id !== messageId),
        );
        toast.success("Message deleted");
        return true;
      }

      toast.error(data.message);
    } catch (error) {
      toast.error(error.message);
    }

    return false;
  };

  const emitTyping = useCallback(
    (isTyping) => {
      if (!socket?.connected || !selectedUser) return;

      socket.emit("typing", {
        receiverId: selectedUser._id,
        isTyping,
      });
    },
    [selectedUser, socket],
  );

  const showDesktopNotification = useCallback(
    (newMessage) => {
      if (
        notificationPermission !== "granted" ||
        (document.visibilityState === "visible" &&
          selectedUser?._id === newMessage.senderId)
      ) {
        return;
      }

      const sender = users.find(
        (user) => String(user._id) === String(newMessage.senderId),
      );
      try {
        const notification = new Notification(
          sender?.fullName || "New QuickChat message",
          {
            body: newMessage.text || "Sent an image",
            icon: sender?.profilePic || "/favicon.svg",
            badge: "/favicon.svg",
            tag: `quickchat-${newMessage.senderId}`,
            renotify: true,
          },
        );

        notification.onclick = () => {
          window.focus();
          if (sender) {
            setSelectedUser(sender);
          }
          notification.close();
        };
      } catch (error) {
        console.error("Failed to show desktop notification:", error);
      }
    },
    [notificationPermission, selectedUser, users],
  );

  // Function to subscribe to messages for selected user
  const subscribeToMessages = () => {
    if (!socket) return;

    const handleNewMessage = (newMessage) => {
      setTypingUsers((prevTypingUsers) => ({
        ...prevTypingUsers,
        [newMessage.senderId]: false,
      }));

      showDesktopNotification(newMessage);

      if (selectedUser && newMessage.senderId === selectedUser._id) {
        const seenMessage = { ...newMessage, seen: true };
        setMessages((prevMessages) => [...prevMessages, seenMessage]);
        axios
          .put(`/api/messages/mark/${newMessage._id}`)
          .then(({ data }) => {
            if (data.success) {
              scheduleMessageDeletion({
                _id: newMessage._id,
                deleteAt: data.deleteAt,
              });
            }
          })
          .catch((error) => {
            console.error("Failed to mark message as seen:", error);
          });
      } else {
        setUnseenMessages((prevUnseenMessages) => ({
          ...prevUnseenMessages,
          [newMessage.senderId]: prevUnseenMessages[newMessage.senderId]
            ? prevUnseenMessages[newMessage.senderId] + 1
            : 1,
        }));
      }
    };

    const handleMessageUpdated = (updatedMessage) => {
      if (selectedUser && updatedMessage.senderId === selectedUser._id) {
        setMessages((prevMessages) =>
          prevMessages.map((message) =>
            message._id === updatedMessage._id ? updatedMessage : message,
          ),
        );
        scheduleMessageDeletion(updatedMessage);
      }
    };

    const handleMessageDeleted = (deletedMessage) => {
      clearMessageDeletionTimer(deletedMessage._id);
      if (selectedUser && deletedMessage.senderId === selectedUser._id) {
        setMessages((prevMessages) =>
          prevMessages.filter((message) => message._id !== deletedMessage._id),
        );
      }
    };

    const handleMessageSeen = ({ _id, deleteAt }) => {
      seenMessageIdsRef.current.add(_id);
      setMessages((prevMessages) =>
        prevMessages.map((message) =>
          message._id === _id ? { ...message, seen: true } : message,
        ),
      );
      scheduleMessageDeletion({ _id, deleteAt });
    };

    const handleTyping = ({ senderId, isTyping }) => {
      setTypingUsers((prevTypingUsers) => ({
        ...prevTypingUsers,
        [senderId]: Boolean(isTyping),
      }));
    };

    const handleDisconnect = () => {
      setTypingUsers({});
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messageUpdated", handleMessageUpdated);
    socket.on("messageDeleted", handleMessageDeleted);
    socket.on("messageSeen", handleMessageSeen);
    socket.on("typing", handleTyping);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messageUpdated", handleMessageUpdated);
      socket.off("messageDeleted", handleMessageDeleted);
      socket.off("messageSeen", handleMessageSeen);
      socket.off("typing", handleTyping);
      socket.off("disconnect", handleDisconnect);
    };
  };

  useEffect(() => {
    return subscribeToMessages();
  }, [
    clearMessageDeletionTimer,
    showDesktopNotification,
    scheduleMessageDeletion,
    socket,
    selectedUser,
  ]);

  useEffect(() => {
    const timers = deleteTimersRef.current;

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = {
    messages,
    users,
    selectedUser,
    getUsers,
    getMessages,
    sendMessage,
    editMessage,
    deleteMessage,
    emitTyping,
    typingUsers,
    setSelectedUser,
    notificationPermission,
    requestNotificationPermission,
    unseenMessages,
    setUnseenMessages,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};
