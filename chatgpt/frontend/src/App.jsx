import { useState, useEffect, useRef } from "react";
// --- REQUIRED EXTERNAL LIBRARIES (MUST BE INSTALLED LOCALLY) ---
import { v4 as uuidv4 } from "uuid";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm"; 
// -----------------------------------------------------------------

const API_BASE = "http://localhost:3000/api"; // NOTE: Requires a running backend server

/**
 * Color Palette:
 * - Darkest Blue/Slate: #2b2d42 (Sidebar BG, Assistant Bubble)
 * - Medium Gray/Slate: #8d99ae (Secondary Text, Borders)
 * - Lightest Off-White: #edf2f4 (App Background)
 * - Bright Red: #ef233c (Primary Accent, User Bubble, New Chat Button)
 * - Dark Red: #d90429 (Button Hover/Active)
 * - White: #ffffff (General Text/Bubble Text)
 */

function App() {
  const [conversationId, setConversationId] = useState(() => uuidv4());
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
  const chatEndRef = useRef(null);
  // State for GFM plugin to work around environment import bug
  const [plugins, setPlugins] = useState([]);

  // Load GFM plugin after initial render to avoid compilation error in some environments
  useEffect(() => {
    // This trick ensures 'remark-gfm' is available to ReactMarkdown 
    // without causing the build tool's static analysis error.
    setPlugins([remarkGfm]);
  }, []);

  // load saved conversations on mount
  useEffect(() => {
    try {
        const saved = JSON.parse(localStorage.getItem("conversations") || "[]");
        setConversations(saved);
    } catch(e) {
        console.error("Could not load conversations from localStorage:", e);
        setConversations([]);
    }
  }, []);

  // auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // persist messages
  useEffect(() => {
    if (!messages.length) return;

    setConversations((prev) => {
      const updated = [
        { conversationId, messages },
        ...prev.filter((c) => c.conversationId !== conversationId),
      ].slice(0, 10); // keep up to 10 recent chats

      try {
        localStorage.setItem("conversations", JSON.stringify(updated));
      } catch(e) {
        console.error("Could not save conversations to localStorage:", e);
      }
      return updated;
    });
  }, [messages, conversationId]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input };
    setMessages((m) => [...m, userMsg]);
    const currentInput = input;
    setInput("");
    setLoading(true);

    try {
      // --- LIVE FETCH LOGIC RE-ENABLED ---
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: currentInput, conversationId }),
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      const reply = data.message || "Error: no response from server";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      // --- END LIVE FETCH LOGIC ---

    } catch (error) {
      console.error("API call failed:", error);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `⚠️ Server error. Could not connect to the chat API. Check if your backend server is running at ${API_BASE}.` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => e.key === "Enter" && sendMessage();

  const loadConversation = (id) => {
    const convo = conversations.find((c) => c.conversationId === id);
    if (!convo) return;
    setConversationId(id);
    setMessages(convo.messages);
  };

  const startNewConversation = () => {
    const newId = uuidv4();
    setConversationId(newId);
    setMessages([]);
  };

  const MessageBubble = ({ msg }) => {
    const isUser = msg.role === "user";
    const bubbleClasses = isUser
        ? "bg-[#ef233c] text-white rounded-tr-xl rounded-bl-xl" // Bright Red for user
        : "bg-[#2b2d42] text-white rounded-tl-xl rounded-br-xl"; // Dark Slate for assistant

    const alignmentClasses = isUser ? "self-end" : "self-start";
    
    // Custom component to handle code blocks within ReactMarkdown 
    const markdownComponents = {
        code({ inline, children, ...props }) {
            // Tailwind classes for code blocks
            const baseCodeClasses = "font-mono text-sm px-1 py-0.5 rounded";
            return !inline ? (
                <pre className="bg-gray-100 p-3 rounded-lg overflow-x-auto text-[#2b2d42]">
                    <code className={baseCodeClasses + " block"}>
                        {children}
                    </code>
                </pre>
            ) : (
                <code className={baseCodeClasses + " bg-gray-200 text-[#d90429] font-bold"} {...props}>
                    {children}
                </code>
            );
        },
    };

    return (
        <div className={`flex w-full ${alignmentClasses} mb-4`}>
            <div className={`max-w-[90%] md:max-w-[75%] p-4 shadow-lg ${bubbleClasses} text-left`}>
                <ReactMarkdown
                    children={msg.content}
                    remarkPlugins={plugins} // Use the state variable
                    components={markdownComponents}
                />
            </div>
        </div>
    );
  };

  const SidebarItem = ({ c }) => {
    const isActive = c.conversationId === conversationId;
    const itemClasses = isActive
        ? "bg-[#ef233c] text-white shadow-md" // Active: Bright Red
        : "text-[#8d99ae] hover:bg-[#3f4362] hover:text-white"; // Inactive: Medium Gray text on darker hover
        
    const titleText = c.messages
        .find((m) => m.role === "user")
        ?.content.slice(0, 25) || "Untitled Chat";

    return (
        <div
            className={`p-3 rounded-lg mb-2 cursor-pointer transition-colors duration-200 truncate font-semibold ${itemClasses}`}
            onClick={() => loadConversation(c.conversationId)}
            title={c.messages.find((m) => m.role === "user")?.content || "Conversation"}
        >
            {titleText}
        </div>
    );
  };

  return (
    <div className="flex h-screen bg-[#edf2f4] font-inter">
      
      {/* Sidebar (Hidden on small screens, shown on md and up) */}
      <div className="hidden md:flex w-64 bg-[#2b2d42] border-r border-gray-700 flex-col p-4 shadow-2xl">
        <h1 className="text-2xl font-extrabold text-[#ef233c] mb-6 border-b border-[#3f4362] pb-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 inline mr-2 align-text-top" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2M4 13h4m0 0h2m-2 0v2" />
          </svg>
          Chat AI
        </h1>
        
        {/* New Chat Button */}
        <button
          onClick={startNewConversation}
          className="mb-6 bg-[#ef233c] text-white font-bold py-3 rounded-xl shadow-xl hover:bg-[#d90429] transition-all duration-200 active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#ef233c] focus:ring-opacity-50 flex items-center justify-center text-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 inline mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Chat
        </button>
        
        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
          {conversations.map((c) => (
            <SidebarItem key={c.conversationId} c={c} />
          ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="w-full h-full max-w-4xl bg-white rounded-xl shadow-2xl flex flex-col">
          
          {/* Chat Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.length === 0 && (
                <div className="text-center text-[#8d99ae] mt-20">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4 text-[#ef233c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 4v-4z" />
                    </svg>
                    <h2 className="text-xl font-bold text-[#2b2d42]">Welcome to Chat AI</h2>
                    <p className="text-sm">Start by typing a message below or clicking "New Chat".</p>
                </div>
            )}
            {messages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} />
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input Bar */}
          <div className="p-4 border-t border-[#8d99ae] bg-[#edf2f4] flex gap-3 rounded-b-xl shadow-inner">
            <input
              type="text"
              placeholder={loading ? "Waiting for response..." : "Type your message..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              disabled={loading}
              className="flex-1 p-3 border border-[#8d99ae] rounded-xl focus:ring-2 focus:ring-[#ef233c] focus:border-transparent transition-all duration-200 disabled:bg-gray-100 disabled:text-gray-500 text-sm font-medium text-[#2b2d42]"
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="bg-[#2b2d42] text-white font-semibold py-3 px-6 rounded-xl shadow-md hover:bg-[#4f557a] transition-all duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-[#2b2d42] focus:ring-opacity-50"
            >
              {loading ? (
                <div className="flex items-center">
                    <svg className="animate-spin h-5 w-5 text-white mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Sending...
                </div>
              ) : (
                <span className="flex items-center">
                    Send
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-1 -mr-1 rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
      
      {/* Custom styles for scrollbar visibility and markdown link color */}
      <style jsx="true">{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #2b2d42; /* Sidebar color */
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #ef233c; /* Accent color */
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d90429; /* Darker accent */
        }
        
        .dark-link-color a {
            color: #ef233c; /* Ensure links are visible inside bubbles */
            text-decoration: underline;
        }
      `}</style>
    </div>
  );
}

export default App;
