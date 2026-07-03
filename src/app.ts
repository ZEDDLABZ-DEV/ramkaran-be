import 'module-alias/register';
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { router } from "@/routes";
import { authMiddleware } from "./middleware/Auth";
dotenv.config();

const app = express();

app.use(cors({
  origin: [
    'https://master.deqxlbj9adu60.amplifyapp.com',
    'https://master.d37vq91nl90spv.amplifyapp.com',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning'],
  // credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes

app.use(
  (authMiddleware as any).unless({
    path: [
      { url: '/v1/api/health', methods: ['GET'] },
      { url: '/v1/api/auth/login', methods: ['POST'] },
      { url: '/v1/api/auth/signup', methods: ['POST'] },
      { url: '/v1/api/auth/verify-otp', methods: ['POST'] },
      { url: '/v1/api/auth/create-password', methods: ['POST'] },
      { url: '/v1/api/auth/refresh', methods: ['POST'] },
      { url: '/v1/api/auth/logout', methods: ['POST'] },
      { url: '/v1/api/ai', methods: ['POST'] },
      { url: '/v1/api/roles-permissions/roles', methods: ['GET'] },
    ]
  })
)

app.use("/v1/api", router);


app.get("/api/health", (_, res) => {
  try {
    res.status(200).json("🚀 Backend is healthy");
  } catch (error) {
    res.status(200).json("Backend is Down");
  }
});

app.get("/", (_, res) => {
  res.status(200).json("🚀 API is running");
});

export default app;
