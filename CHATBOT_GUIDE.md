# 🤖 Chatbot Communication Flow

## Overview
This document outlines the complete flow of API endpoints a client needs to hit for chatbot communication.

**Base URL:** `http://localhost:3000/api/coaching`

---

## 🔄 Core Chatbot Flow

### Step 1: Create a Session (First Time Only)
**Endpoint:** `POST /sessions`

**Purpose:** Initialize a new coaching session for the user. Only needed once per conversation.

**Request:**
```json
{
  "userId": "founder123",
  "sessionType": "pitch_prep",  // Optional: "pitch_prep", "story_refinement", "deck_building", "qa_practice", "general"
  "pitchInfo": {                 // Optional: Initial context
    "startupName": "My Startup",
    "industry": "Tech"
  }
}
```

**Response:**
```json
{
  "status": "success",
  "session": {
    "sessionId": "c16a627a-bf04-46a0-96b0-613b7794e4ff",
    "userId": "founder123",
    "sessionType": "pitch_prep",
    "pitchInfo": { ... },
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Save the `sessionId` for all subsequent requests!**

---

### Step 2: Send User Messages (Main Chat Loop)
**Endpoint:** `POST /sessions/message`

**Purpose:** Send a message from the user and receive AI coach response. This is the main endpoint for chatbot communication.

**Request:**
```json
{
  "sessionId": "c16a627a-bf04-46a0-96b0-613b7794e4ff",
  "userId": "founder123",
  "message": "I'm building a fintech startup. Can you help me refine my pitch?"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Great! I'd love to help you refine your pitch. Let's start by understanding your startup better. What problem are you solving for your customers?",
  "sessionId": "c16a627a-bf04-46a0-96b0-613b7794e4ff"
}
```

**⚠️ Error Response (Rate Limit):**
```json
{
  "status": "error",
  "message": "Rate limit exceeded. Please wait 60 seconds before trying again.",
  "retryAfter": 60
}
```

**This endpoint handles:**
- ✅ Conversation history automatically (all messages are stored)
- ✅ Context-aware responses based on session type
- ✅ Pitch information context if available

**Repeat this endpoint for each user message!**

---

### Step 3: (Optional) Retrieve Full Conversation
**Endpoint:** `GET /sessions/:sessionId/:userId`

**Purpose:** Get the complete conversation history and session details.

**Request:**
```
GET /sessions/c16a627a-bf04-46a0-96b0-613b7794e4ff/founder123
```

**Response:**
```json
{
  "status": "success",
  "session": {
    "sessionId": "c16a627a-bf04-46a0-96b0-613b7794e4ff",
    "userId": "founder123",
    "sessionType": "pitch_prep",
    "pitchInfo": { ... },
    "messages": [
      {
        "role": "user",
        "content": "I'm building a fintech startup..."
      },
      {
        "role": "assistant",
        "content": "Great! I'd love to help..."
      }
    ],
    "status": "active",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:05:00.000Z"
  }
}
```

---

### Step 4: (Optional) Update Pitch Information
**Endpoint:** `PUT /sessions/:sessionId/:userId/pitch`

**Purpose:** Update pitch context that the AI coach can reference in future messages.

**Request:**
```json
{
  "startupName": "FinTech Solutions",
  "problem": "Small businesses struggle with payment processing",
  "solution": "We provide instant payment solutions",
  "targetMarket": "Small and medium businesses"
}
```

**Response:**
```json
{
  "status": "success",
  "session": {
    "sessionId": "c16a627a-bf04-46a0-96b0-613b7794e4ff",
    "pitchInfo": {
      "startupName": "FinTech Solutions",
      "problem": "Small businesses struggle with payment processing",
      ...
    }
  }
}
```

**Note:** This updates the context for future messages, making the AI responses more relevant.

---

## 📋 Complete Client Implementation Flow

### Initial Setup (One Time)
```
1. User logs in/identifies → Generate or get userId
2. Create session → POST /sessions
3. Store sessionId in client state/localStorage
```

### Chat Loop (Repeated for Each Message)
```
User types message
    ↓
POST /sessions/message
    ↓
Display AI response
    ↓
Repeat...
```

### Optional: Resume Previous Session
```
1. GET /sessions/user/:userId → Get all user sessions
2. Find active session or create new one
3. GET /sessions/:sessionId/:userId → Load conversation history
4. Continue chat loop
```

---

## 🎯 Minimal Chatbot Flow (Essential Endpoints Only)

For a basic chatbot, you only need **2 endpoints**:

1. **Create Session** (once): `POST /sessions`
2. **Send Message** (repeated): `POST /sessions/message`

### Example JavaScript Flow:

```javascript
// Step 1: Create session (once)
const createSession = async (userId) => {
  const response = await fetch('http://localhost:3000/api/coaching/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: userId,
      sessionType: 'pitch_prep'
    })
  });
  const data = await response.json();
  return data.session.sessionId; // Save this!
};

// Step 2: Send message (repeated for each user message)
const sendMessage = async (sessionId, userId, message) => {
  const response = await fetch('http://localhost:3000/api/coaching/sessions/message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: sessionId,
      userId: userId,
      message: message
    })
  });
  const data = await response.json();
  return data.message; // AI response
};

// Usage:
const sessionId = await createSession('founder123');
const aiResponse = await sendMessage(sessionId, 'founder123', 'Hello!');
console.log(aiResponse); // Display to user
```

---

## 📊 Session Types

The `sessionType` parameter affects the AI's coaching style:

- **`pitch_prep`** - Focus on pitch preparation and refinement
- **`story_refinement`** - Help craft compelling narratives
- **`deck_building`** - Guide pitch deck creation
- **`qa_practice`** - Practice investor Q&A
- **`general`** - General startup coaching (default)

---

## 🔍 Additional Endpoints (Optional)

### Get All User Sessions
```
GET /sessions/user/:userId?page=1&limit=10
```
Useful for showing user's conversation history.

### Practice Q&A
```
POST /sessions/:sessionId/:userId/qa
Body: { "answer": "..." } // Optional
```
For dedicated Q&A practice mode.

### Get Feedback on Specific Element
```
POST /sessions/:sessionId/:userId/feedback/:pitchElement
Body: { "content": "..." }
```
Get focused feedback on problem, solution, market, etc.

### Update Session Status
```
PUT /sessions/:sessionId/:userId/status
Body: { "status": "completed" }
```
Mark session as completed or archived.

---

## ⚠️ Error Handling

Always check the `status` field in responses:

- `status: "success"` → Proceed normally
- `status: "error"` → Show error message to user

**Common Errors:**
- Rate limit (429): Wait `retryAfter` seconds
- Invalid API key (401): Check OpenAI API key
- Session not found: Create a new session

---

## 🚀 Quick Start Example

```bash
# 1. Create session
curl -X POST http://localhost:3000/api/coaching/sessions \
  -H "Content-Type: application/json" \
  -d '{"userId":"founder123","sessionType":"pitch_prep"}'

# 2. Send first message
curl -X POST http://localhost:3000/api/coaching/sessions/message \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"YOUR_SESSION_ID","userId":"founder123","message":"Hello!"}'

# 3. Continue conversation (repeat step 2)
curl -X POST http://localhost:3000/api/coaching/sessions/message \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"YOUR_SESSION_ID","userId":"founder123","message":"Tell me more"}'
```

---

## 📝 Notes

- **Session Persistence:** All messages are automatically saved in MongoDB
- **Conversation Context:** The AI remembers the full conversation history
- **Rate Limiting:** Implement client-side delays if you hit rate limits frequently
- **Session Management:** Sessions remain active until explicitly marked as completed/archived

