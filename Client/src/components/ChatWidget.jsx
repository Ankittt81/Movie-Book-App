import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { Button, Drawer, FloatButton, Input, Select, message } from "antd";
import { MessageOutlined, PlusOutlined, SendOutlined } from "@ant-design/icons";
import { getConversationMessages, getConversations, sendChat } from "../apiCalls/chat";

const SUGGESTIONS = [
  "Which Hindi movies are playing in Noida tomorrow?",
  "Any horror movie this weekend?",
  "Show my bookings",
];

const ChatWidget = () => {
  const { user } = useSelector((state) => state.user);
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]); // { role: "user" | "assistant" | "error", content }
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [conversations, setConversations] = useState([]);
  const endRef = useRef(null);

  // a different user (or logout) starts with a clean widget
  useEffect(() => {
    setOpen(false);
    setConversationId(null);
    setMessages([]);
    setConversations([]);
    setInput("");
  }, [user?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, open]);

  const loadConversations = async () => {
    try {
      const response = await getConversations();
      setConversations(response.data);
    } catch {
      // the list of past chats is optional
    }
  };

  useEffect(() => {
    if (open && user) loadConversations();
  }, [open]);

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    setMessages((prev) => [...prev, { role: "user", content }]);
    setInput("");
    setSending(true);
    try {
      const response = await sendChat(conversationId, content);
      setConversationId(response.data.conversationId);
      setMessages((prev) => [...prev, { role: "assistant", content: response.data.answer }]);
    } catch (err) {
      message.error(err.message);
      setMessages((prev) => [...prev, { role: "error", content: err.message }]);
    } finally {
      setSending(false);
    }
  };

  const openConversation = async (id) => {
    try {
      const response = await getConversationMessages(id);
      setConversationId(id);
      setMessages(response.data);
    } catch (err) {
      message.error(err.message);
    }
  };

  const newChat = () => {
    setConversationId(null);
    setMessages([]);
    setInput("");
  };

  // hooks are above this line on purpose
  if (!user || ["/login", "/register"].includes(location.pathname)) {
    return null;
  }

  return (
    <>
      <FloatButton
        type="primary"
        icon={<MessageOutlined />}
        tooltip="Ask the movie assistant"
        onClick={() => setOpen(true)}
      />
      <Drawer
        title="Movie assistant"
        open={open}
        onClose={() => setOpen(false)}
        width={420}
        extra={
          <Button icon={<PlusOutlined />} onClick={newChat} disabled={sending}>
            New chat
          </Button>
        }
      >
        <div className="chat-box">
          {conversations.length > 0 && (
            <Select
              placeholder="Past chats"
              value={conversationId}
              onChange={openConversation}
              disabled={sending}
              options={conversations.map((c) => ({ value: c.id, label: c.title }))}
            />
          )}

          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="chat-suggestions">
                <p>Ask about shows, seats or your bookings. Try:</p>
                {SUGGESTIONS.map((s) => (
                  <Button key={s} block onClick={() => send(s)} disabled={sending}>
                    {s}
                  </Button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble ${m.role}`}>
                {m.content}
              </div>
            ))}
            {sending && <div className="chat-bubble assistant">Thinking...</div>}
            <div ref={endRef} />
          </div>

          <div className="chat-input">
            <Input.TextArea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              autoSize={{ minRows: 1, maxRows: 4 }}
              maxLength={500}
              placeholder="Type your question"
              disabled={sending}
            />
            <Button type="primary" icon={<SendOutlined />} onClick={() => send()} loading={sending} />
          </div>
        </div>
      </Drawer>
    </>
  );
};

export default ChatWidget;