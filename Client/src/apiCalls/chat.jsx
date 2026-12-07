import { axiosInstance } from "./index";

export const sendChat = async (conversationId, text) => {
  // long timeout: one answer can take several model calls
  const response = await axiosInstance.post(
    "/chat",
    { conversationId, message: text },
    { timeout: 90000 }
  );
  return response.data;
};

export const getConversations = async () => {
  const response = await axiosInstance.get("/chat/conversations");
  return response.data;
};

export const getConversationMessages = async (id) => {
  const response = await axiosInstance.get(`/chat/conversations/${id}/messages`);
  return response.data;
};