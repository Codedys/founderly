"use client"

import { useState, useRef, useEffect } from "react"
import { motion } from "motion/react"
import { Send, Lightbulb, TrendingUp, Target, Heart, ArrowLeft } from "lucide-react"

interface ChatbotProps {
  onBack: () => void
}

interface Message {
  id: string
  text: string
  sender: "bot" | "user"
  timestamp: Date
}

const quickReplies = [
  { icon: Lightbulb, text: "Validate Idea", color: "#0055FF" },
  { icon: TrendingUp, text: "Find Resources", color: "#004DE8" },
  { icon: Target, text: "Get Pitch Help", color: "#CDE800" },
  { icon: Heart, text: "Stay Motivated", color: "#DAF601" },
]

const API_BASE_URL = "http://localhost:3000/api/coaching"

// Helper function to get or create userId
const getUserId = (): string => {
  if (typeof window === "undefined") return "founder123"
  
  let userId = localStorage.getItem("founderly_userId")
  if (!userId) {
    userId = `founder_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
    localStorage.setItem("founderly_userId", userId)
  }
  return userId
}

// Helper function to get or create sessionId
const getSessionId = (): string | null => {
  if (typeof window === "undefined") return null
  return localStorage.getItem("founderly_sessionId")
}

const setSessionId = (sessionId: string): void => {
  if (typeof window === "undefined") return
  localStorage.setItem("founderly_sessionId", sessionId)
}

export default function Chatbot({ onBack }: ChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const [sessionId, setSessionIdState] = useState<string | null>(null)
  const [userId] = useState<string>(getUserId())
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Initialize session on mount
  useEffect(() => {
    const initializeSession = async () => {
      try {
        // Check if we have an existing session
        const existingSessionId = getSessionId()
        
        if (existingSessionId) {
          // Try to load existing session
          try {
            const response = await fetch(
              `${API_BASE_URL}/sessions/${existingSessionId}/${userId}`
            )
            const data = await response.json()
            
            if (data.status === "success" && data.session) {
              // Load conversation history
              const sessionMessages: Message[] = data.session.messages?.map(
                (msg: { role: string; content: string }, index: number) => ({
                  id: `msg_${index}_${Date.now()}`,
                  text: msg.content,
                  sender: msg.role === "user" ? "user" : "bot",
                  timestamp: new Date(),
                })
              ) || []
              
              setMessages(sessionMessages)
              setSessionIdState(existingSessionId)
              setIsInitializing(false)
              return
            }
          } catch (error) {
            console.error("Failed to load existing session:", error)
            // Fall through to create new session
          }
        }

        // Create new session
        const response = await fetch(`${API_BASE_URL}/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: userId,
            sessionType: "pitch_prep",
          }),
        })

        const data = await response.json()

        if (data.status === "success" && data.session) {
          const newSessionId = data.session.sessionId
          setSessionId(newSessionId)
          setSessionIdState(newSessionId)
          
          // Add initial welcome message
          setMessages([
            {
              id: "welcome_1",
              text: "Hi, I'm your Founder Coach! Ready to get your idea investor-ready?",
              sender: "bot",
              timestamp: new Date(),
            },
          ])
        } else {
          throw new Error(data.message || "Failed to create session")
        }
      } catch (error) {
        console.error("Session initialization error:", error)
        // Show error message but still allow user to try
        setMessages([
          {
            id: "error_1",
            text: "Welcome! I'm having trouble connecting to the coaching service. Please try sending a message.",
            sender: "bot",
            timestamp: new Date(),
          },
        ])
      } finally {
        setIsInitializing(false)
      }
    }

    initializeSession()
  }, [userId])

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || !sessionId) return

    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/sessions/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionId,
          userId: userId,
          message: messageText,
        }),
      })

      const data = await response.json()

      if (data.status === "success") {
        // Add bot response
        const botMessage: Message = {
          id: `bot_${Date.now()}`,
          text: data.message,
          sender: "bot",
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, botMessage])
      } else {
        // Handle error response
        const errorMessage: Message = {
          id: `error_${Date.now()}`,
          text: data.message || "Sorry, I encountered an error. Please try again.",
          sender: "bot",
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, errorMessage])
      }
    } catch (error) {
      console.error("Error sending message:", error)
      const errorMessage: Message = {
        id: `error_${Date.now()}`,
        text: "Sorry, I'm having trouble connecting. Please check your connection and try again.",
        sender: "bot",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSend = () => {
    if (!inputValue.trim() || isLoading || !sessionId) return

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      text: inputValue,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    const messageToSend = inputValue
    setInputValue("")

    // Send message to API
    sendMessage(messageToSend)
  }

  const handleQuickReply = (text: string) => {
    if (isLoading || !sessionId) return

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      text,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue("")

    // Send quick reply as message to API
    sendMessage(text)
  }

  return (
    <motion.div
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: -300, opacity: 0 }}
      className="min-h-screen bg-[#141518] flex flex-col pb-20"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0055FF] to-[#004DE8] p-6 shadow-lg">
        <div className="flex items-center gap-4 mb-4">
          <button onClick={onBack} className="p-2 hover:bg-white/20 rounded-full transition-all">
            <ArrowLeft className="w-6 h-6 text-white" />
          </button>
          <div>
            <h2 className="text-xl font-black text-white">Founder Coach</h2>
            <p className="text-sm text-white/80">AI-powered guidance</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {isInitializing ? (
          <div className="flex justify-start">
            <div className="max-w-[80%] p-4 rounded-3xl bg-[#2A2B2F] text-white rounded-bl-md">
              <p>Connecting to your coach...</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <motion.div
                key={message.id}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: index * 0.1 }}
                className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] p-4 rounded-3xl ${
                    message.sender === "user"
                      ? "bg-[#0055FF] text-white rounded-br-md"
                      : "bg-[#2A2B2F] text-white rounded-bl-md"
                  }`}
                >
                  <p>{message.text}</p>
                </div>
              </motion.div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="max-w-[80%] p-4 rounded-3xl bg-[#2A2B2F] text-white rounded-bl-md">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                    <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick replies */}
      {!isInitializing && (
        <div className="p-4 border-t border-[#2A2B2F]">
          <p className="text-xs text-white/70 mb-3">Quick actions:</p>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {quickReplies.map((reply) => (
              <button
                key={reply.text}
                onClick={() => handleQuickReply(reply.text)}
                disabled={isLoading || !sessionId}
                className="flex items-center gap-2 px-4 py-2 bg-[#2A2B2F] text-white rounded-full whitespace-nowrap hover:bg-[#33343A] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ borderLeft: `4px solid ${reply.color}` }}
              >
                <reply.icon className="w-4 h-4" />
                <span className="text-sm">{reply.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-[#2A2B2F] bg-[#141518] mb-16">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && !isLoading && handleSend()}
            placeholder={isInitializing ? "Initializing..." : "Type your message..."}
            disabled={isLoading || isInitializing || !sessionId}
            className="flex-1 px-4 py-3 bg-[#2A2B2F] text-white placeholder:text-white/50 rounded-full outline-none focus:ring-2 focus:ring-[#0055FF] disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            onClick={handleSend}
            className="p-3 bg-[#0055FF] text-white rounded-full hover:bg-[#004DE8] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!inputValue.trim() || isLoading || isInitializing || !sessionId}
          >
            <Send className="w-6 h-6" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
