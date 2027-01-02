import type { Quote } from "./market";
import type { ClosedTrade, HoldingInput, valuePortfolio } from "./portfolio";

const TOKEN_KEY = "accessToken";

export const accessToken = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const token = accessToken.get();
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export type User = {
  id: number;
  email: string;
  name: string | null;
  totalPoints: number;
  virtualBalance: number;
};

export type Transaction = {
  id: number;
  stockSymbol: string;
  type: "BUY" | "SELL";
  quantity: number;
  price: number;
  timestamp: string;
};

export type Trade = { symbol: string; type: "BUY" | "SELL"; quantity: number; price: number; total: number };

export type Dashboard = {
  user: { id: number; email: string; name: string | null; totalPoints: number; memberSince: string };
  portfolio: Omit<ReturnType<typeof valuePortfolio>, "holdings"> & { startingBalance: number; holdingsCount: number };
  holdings: ReturnType<typeof valuePortfolio>["holdings"];
  recentTransactions: {
    id: number;
    symbol: string;
    type: "BUY" | "SELL";
    quantity: number;
    price: number;
    total: number;
    timestamp: string;
  }[];
  stats: { lessonsCompleted: number; challengesCompleted: number };
};

export type Lesson = {
  id: number;
  title: string;
  category: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  content: string;
};

/** A lesson in the list: what it is about, without its text. */
export type LessonSummary = Omit<Lesson, "content"> & { summary: string; minutes: number; completed: boolean };

export type Challenge = {
  id: number;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  goalDescription: string;
  rewardPoints: number;
  durationDays: number | null;
  userProgress: { status: string; progress: number; completedAt: string | null } | null;
};

export type QuizSummary = {
  id: number;
  title: string;
  category: string;
  passingScore: number;
  questionCount: number;
  completed: boolean;
  passed: boolean;
  lastScore?: number;
};

export type Quiz = {
  id: number;
  title: string;
  category: string;
  passingScore: number;
  questions: { id: number; prompt: string; options: { id: number; text: string }[] }[];
};

export type QuizResult = {
  score: number;
  passed: boolean;
  pointsEarned: number;
  certificateId?: string;
  review: { questionId: number; correctOptionId: number | null; explanation: string | null }[];
};

export type LeaderboardType = "portfolio" | "points" | "challenges";
export type LeaderboardRow = { rank: number; id: number; name: string; score: number };
export type Certificate = { id: number; certificateId: string; name: string; dateIssued: string };
export type SavedSip = {
  id: number;
  fundName: string;
  sipAmount: number;
  durationMonths: number;
  expectedReturn: number;
};
export type PortfolioHistory = { points: { time: number; value: number; index: number }[]; closed: ClosedTrade[] };
export type ChatMessage = { role: "user" | "assistant"; content: string };

type Session = { accessToken: string };

export const api = {
  auth: {
    signup: (email: string, password: string, name: string) =>
      request<Session>("/api/auth/signup", { email, password, name }),
    login: (email: string, password: string) => request<Session>("/api/auth/login", { email, password }),
    logout: () => request("/api/auth/logout", {}),
    me: () => request<User>("/api/auth/me"),
  },
  dashboard: () => request<Dashboard>("/api/dashboard"),
  history: () => request<PortfolioHistory>("/api/portfolio/history"),
  stocks: {
    list: () => request<{ stocks: Quote[] }>("/api/stocks/quote"),
    quote: (symbol: string) => request<Quote>(`/api/stocks/quote?symbol=${encodeURIComponent(symbol)}`),
    trade: (symbol: string, type: "BUY" | "SELL", quantity: number) =>
      request<Trade>("/api/stocks/trade", { symbol, type, quantity }),
    holdings: () => request<HoldingInput[]>("/api/stocks/holdings"),
    transactions: (limit = 50) => request<Transaction[]>(`/api/stocks/transactions?limit=${limit}`),
  },
  sip: {
    simulate: (fundName: string, sipAmount: number, durationMonths: number, expectedReturn: number) =>
      request("/api/sip/simulate", { fundName, sipAmount, durationMonths, expectedReturn }),
    list: () => request<SavedSip[]>("/api/sip"),
  },
  lessons: {
    list: (category?: string) => request<LessonSummary[]>(`/api/lessons${category ? `?category=${category}` : ""}`),
    get: (id: number) => request<Lesson>(`/api/lessons/${id}`),
    complete: (id: number) => request<{ pointsEarned: number }>(`/api/lessons/${id}/complete`, {}),
  },
  challenges: {
    list: () => request<Challenge[]>("/api/challenges"),
    start: (id: number) => request(`/api/challenges/${id}/start`, {}),
  },
  leaderboard: (type: LeaderboardType) => request<LeaderboardRow[]>(`/api/leaderboard?type=${type}`),
  quiz: {
    list: () => request<QuizSummary[]>("/api/quiz"),
    get: (id: number) => request<Quiz>(`/api/quiz?id=${id}`),
    submit: (quizId: number, answers: Record<number, number>) =>
      request<QuizResult>("/api/quiz/submit", { quizId, answers }),
  },
  certificates: () => request<Certificate[]>("/api/certificates"),
  chat: (messages: ChatMessage[]) => request<{ reply: string }>("/api/chat", { messages }),
};
