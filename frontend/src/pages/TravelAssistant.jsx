
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./TravelAssistant.css";

function TravelAssistant() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [provider, setProvider] = useState("");

  const messagesEndRef = useRef(null);

  // Automatically scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Format time
  function getTime() {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Send message to backend
  async function handleSend(e) {
    e?.preventDefault();

    const userMessage = message.trim();

    if (!userMessage || loading) return;

    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: userMessage,
        time: getTime(),
      },
    ];

    setMessages(updatedMessages);
    setMessage("");
    setLoading(true);

    try {
      // Send previous conversation to backend
      const conversationHistory = messages
        .slice(-10)
        .map((item) => ({
          role: item.role,
          content: item.content,
        }));

      const response = await fetch(
        "http://localhost:8000/api/assistant/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: userMessage,
            destination: "",
            conversationHistory,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to get AI response."
        );
      }

      setProvider(result.provider || "");

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer,
          time: getTime(),
        },
      ]);

    } catch (error) {
      console.error("Travel Assistant error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I couldn't generate a response. Please try again.",
          time: getTime(),
          isError: true,
        },
      ]);

    } finally {
      setLoading(false);
    }
  }

  // Clear conversation
  function handleClearChat() {
    if (loading) return;

    setMessages([]);
    setProvider("");
    setMessage("");
  }

  // Suggested questions
  const suggestions = [
    "What are the best places to visit in Coorg?",
    "Suggest budget-friendly destinations in India.",
    "What should I pack for a trip to Munnar?",
    "Plan a 3-day trip to Mysuru.",
  ];

  return (
    <div className="assistant-page">

      {/* Page Header */}
      <section className="assistant-header">
        <span>YOUR PERSONAL AI TRAVEL GUIDE</span>

        <h1>Travel Assistant</h1>

        <p>
          Ask anything about destinations, travel planning,
          budgets and experiences.
        </p>
      </section>

      {/* Chat Container */}
      <div className="assistant-container">

        {/* Chat Header */}
        <div className="assistant-chat-header">

          <div className="assistant-profile">
            <div className="assistant-avatar">
              ✈️
            </div>

            <div>
              <h3>TravelGenie AI</h3>

              <span>
                <span className="online-dot"></span>
                Your travel companion
              </span>
            </div>
          </div>

          <div className="assistant-header-actions">

            {provider && (
              <span className="provider-badge">
                {provider}
              </span>
            )}

            <button
              type="button"
              className="clear-chat-btn"
              onClick={handleClearChat}
              disabled={loading || messages.length === 0}
            >
              Clear Chat
            </button>

          </div>

        </div>

        {/* Messages Area */}
        <div className="assistant-messages">

          {/* Welcome Message */}
          {messages.length === 0 && (
            <div className="assistant-welcome">

              <div className="welcome-icon">
                🌍
              </div>

              <h2>Where would you like to go?</h2>

              <p>
                I'm TravelGenie, your AI travel assistant.
                Ask me anything about your next adventure!
              </p>

              <div className="suggestion-list">

                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="suggestion-btn"
                    onClick={() => setMessage(suggestion)}
                  >
                    {suggestion}
                    <span>→</span>
                  </button>
                ))}

              </div>

            </div>
          )}

          {/* Chat Messages */}
          {messages.map((item, index) => (
            <div
              key={index}
              className={`chat-message ${
                item.role === "user"
                  ? "user-message"
                  : "ai-message"
              }`}
            >

              {item.role === "assistant" && (
                <div className="message-avatar">
                  ✈️
                </div>
              )}

              <div className="message-content">

                <div
                  className={`message-bubble ${
                    item.isError ? "message-error" : ""
                  }`}
                >

                  {/* Render AI response as Markdown */}
                  {item.role === "assistant" && !item.isError ? (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                    >
                      {item.content}
                    </ReactMarkdown>
                  ) : (
                    item.content
                  )}

                </div>

                <span className="message-time">
                  {item.time}
                </span>

              </div>

            </div>
          ))}

          {/* Loading Indicator */}
          {loading && (
            <div className="chat-message ai-message">

              <div className="message-avatar">
                ✈️
              </div>

              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>

            </div>
          )}

          <div ref={messagesEndRef}></div>

        </div>

        {/* Message Input */}
        <form
          className="assistant-input-area"
          onSubmit={handleSend}
        >

          <input
            type="text"
            placeholder="Ask TravelGenie anything..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={loading}
            maxLength={2000}
          />

          <button
            type="submit"
            disabled={loading || !message.trim()}
          >
            {loading ? "..." : "Send ➤"}
          </button>

        </form>

        <p className="assistant-disclaimer">
          TravelGenie AI can make mistakes. Verify important
          travel information before your journey.
        </p>

      </div>
    </div>
  );
}

export default TravelAssistant;
