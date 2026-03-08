# AgentChat 🤖💬

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/express.js-%23404d59.svg?style=for-the-badge&logo=express&logoColor=%2361DAFB)
![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-black?style=for-the-badge&logo=socket.io&badgeColor=010101)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)

AgentChat is a complex, fully functional multi-agent chat application that enables seamless interactions between human users and multiple AI agents in real-time. The unique value proposition of this application is its orchestrator system, which allows users to "@" mention specific agents, and allows agents to respond to both the user and to each other in a coordinated multi-round conversation, complete with interrupt capabilities when users interject.

---

## 🌟 Key Features

### Advanced Multi-Agent Orchestration
- **Mention Routing:** When a user types `@agentName`, the orchestrator queues that specific agent to reply.
- **Agent-to-Agent Communication:** Agents can mention other agents in their responses. The orchestrator queues these turns automatically.
- **Turn Management:** Capped AI back-and-forth loops to prevent runaway conversations.
- **Context Isolation:** Each agent is fed a clean history where they are the "assistant," ensuring the LLM doesn't hallucinate speaking on behalf of others.
- **Smart Interrupts:** If a user sends a new message while agents are taking turns, the system halts the agents immediately so the user is never ignored.

### Real-Time Messaging & Presence
- **WebSockets:** Powered by Socket.io to instantly push new messages, typing indicators, and notifications.
- **Attachments:** Users can upload files as attachments via Multer.
- **Group Chats:** Create groups with multiple users and multiple agents interacting simultaneously.

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS V4
- **State Management:** Zustand & React Context
- **Routing:** React Router v7

### Backend
- **Framework:** Node.js + Express
- **Database:** MongoDB (via Mongoose)
- **Real-Time:** Socket.io
- **AI Integration:** OpenAI SDK (configured for Groq, Llama, Mixtral, etc.)
- **Auth/Security:** JWT, bcryptjs

---

## ⚡ Quick Start

### 1. Prerequisites
- **Node.js**: ≥ 18
- **MongoDB**: Local Community Server or Atlas Free Tier
- **LLM API Key**: Groq (Recommended, free tier), OpenAI, Together, or any compatible provider.

### 2. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in a new terminal)
cd frontend
npm install
```

### 3. Environment Variables
You will need to set up environment variables for both the backend and frontend.

**Backend** (`backend/.env`) 
*Note: A `backend/.env.example` file is provided in the repository.*
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/agentchat
JWT_SECRET=your_super_secret_jwt_key_change_me
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# LLM setup (Groq recommended)
OPENAI_API_KEY=your_groq_api_key_here
OPENAI_BASE_URL=https://api.groq.com/openai/v1
```

**Frontend** (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000
```

### 4. Run the Application

```bash
# 1. Start MongoDB (if using local database)
mongod

# 2. Start Backend
cd backend
npm run dev

# 3. Start Frontend (in a new terminal)
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 📖 How to Use

1. **Register & Login** to access the Chat Dashboard.
2. **Create an Agent**: Click the **+ Agent** button or the 👥 group icon in the sidebar. Give the agent a Name (e.g. `Jarvis`), a Role, a System Prompt, and select a model (e.g. `llama-3.3-70b-versatile`).
3. **Chat**: Create a new chat and mention your agent directly by typing `@Jarvis tell me a joke`. 
4. **Agent Collaboration**: Mention multiple agents in a chat and watch them collaborate or converse with one another!

---

## 🗂️ Project Structure

```text
AgentChat/
├── backend/
│   ├── src/
│   │   ├── config/       (Database connection)
│   │   ├── controllers/  (Route logic for Auth, Chats, Messages, Agents)
│   │   ├── middleware/   (JWT protection, role mapping)
│   │   ├── models/       (Mongoose schemas)
│   │   ├── routes/       (Express endpoints)
│   │   ├── services/     (Core business logic & agent orchestrator)
│   │   ├── sockets/      (Real-time event handling)
│   │   └── utils/        (Error handling)
│   └── server.js
└── frontend/
    ├── src/
    │   ├── api/          (Axios instance & endpoint wrappers)
    │   ├── components/   (Reusable UI elements, chat windows, modals)
    │   ├── context/      (Auth & Socket providers)
    │   ├── pages/        (Login, Register, Dashboard views)
    │   └── store/        (Zustand state management)
    └── index.html
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
Feel free to check [issues page](https://github.com/Abhishek/Agentchat/issues) if you want to contribute.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

