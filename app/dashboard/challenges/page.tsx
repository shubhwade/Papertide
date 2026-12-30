"use client";

import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { api, type Challenge } from "@/lib/api";
import Link from "next/link";
import { Trophy, Target, Zap, CheckCircle2, Play, Star, ArrowRight, type LucideIcon } from "lucide-react";

export default function ChallengesPage() {
  const { data: challenges = [], error, loading, reload } = useApi("challenges", api.challenges.list);
  const [starting, setStarting] = useState<number | null>(null);
  const toast = useToast();

  const handleStartChallenge = async (challenge: Challenge) => {
    setStarting(challenge.id);
    try {
      await api.challenges.start(challenge.id);
      toast.success(`Joined ${challenge.title}`, challenge.goalDescription);
      reload();
    } catch (err) {
      toast.error("Could not join this challenge", err instanceof Error ? err.message : undefined);
    } finally {
      setStarting(null);
    }
  };

  const difficultyConfig: Record<string, {
    icon: LucideIcon;
    color: string;
    bgColor: string;
    borderColor: string;
    label: string;
  }> = {
    EASY: {
      icon: Zap,
      color: "text-success",
      bgColor: "bg-success/10",
      borderColor: "border-success/30",
      label: "Easy"
    },
    MEDIUM: {
      icon: Target,
      color: "text-foreground",
      bgColor: "bg-foreground/10",
      borderColor: "border-foreground/30",
      label: "Medium"
    },
    HARD: {
      icon: Trophy,
      color: "text-foreground",
      bgColor: "bg-foreground/10",
      borderColor: "border-foreground/30",
      label: "Hard"
    }
  };

  const getActionLink = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes("first trade") || t.includes("portfolio") || t.includes("consistent") || t.includes("investor") || t.includes("profit")) {
      return "/dashboard/stocks";
    } else if (t.includes("knowledge") || t.includes("seeker") || t.includes("lesson")) {
      return "/dashboard/lessons";
    } else if (t.includes("quiz") || t.includes("master")) {
      return "/dashboard/quiz";
    }
    return "/dashboard/stocks";
  };

  const getProgress = (challenge: Challenge) => challenge.userProgress?.progress ?? 0;

  const isCompleted = (challenge: Challenge) => challenge.userProgress?.status === "COMPLETED";

  const isStarted = (challenge: Challenge) => {
    return challenge.userProgress !== null && challenge.userProgress !== undefined;
  };

  const groupedChallenges = {
    EASY: challenges.filter(c => c.difficulty === "EASY"),
    MEDIUM: challenges.filter(c => c.difficulty === "MEDIUM"),
    HARD: challenges.filter(c => c.difficulty === "HARD")
  };

  if (loading) {
    return (
      <div className="space-y-8 font-sans">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-10 w-48 bg-card border border-border/40 rounded animate-pulse" />
            <div className="h-5 w-64 bg-card border border-border/40 rounded mt-2 animate-pulse" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-card border border-border/40 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-foreground font-display tracking-tight">Challenges</h1>
          <p className="text-muted-foreground mt-2">Complete goals to earn points and level up your skills</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-card border border-border/40">
          <Star className="w-5 h-5 text-foreground" />
          <span className="text-foreground text-sm font-semibold font-mono">
            {challenges.filter(c => isCompleted(c)).length}/{challenges.length} Completed
          </span>
        </div>
      </div>

      {/* Challenge Categories */}
      {(["EASY", "MEDIUM", "HARD"] as const).map((difficulty) => {
        const categoryChallenges = groupedChallenges[difficulty];
        if (categoryChallenges.length === 0) return null;

        const config = difficultyConfig[difficulty];
        const Icon = config.icon;

        return (
          <section key={difficulty} className="space-y-4">
            {/* Section Header */}
            <div className="flex items-center gap-3 py-2">
              <Icon className={`w-6 h-6 ${config.color}`} />
              <h2 className={`text-xl font-bold font-display tracking-tight ${config.color}`}>{config.label} Challenges</h2>
              <span className="text-muted-foreground text-sm font-mono">
                • {categoryChallenges.filter(c => isCompleted(c)).length}/{categoryChallenges.length} done
              </span>
            </div>

            {/* Challenge Cards Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {categoryChallenges.map((challenge) => {
                const progress = getProgress(challenge);
                const completed = isCompleted(challenge);
                const started = isStarted(challenge);

                return (
                  <div
                    key={challenge.id}
                    className={`group p-6 rounded-xl border transition-all ${completed
                      ? 'bg-success/5 border-success/30'
                      : started
                        ? `${config.bgColor} ${config.borderColor}`
                        : 'bg-card border-border/40 hover:border-border'
                      }`}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-5 h-5 ${config.color}`} />
                        {completed && (
                          <span className="flex items-center gap-1 text-xs font-semibold font-mono text-success bg-success/20 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </span>
                        )}
                      </div>
                      <span className={`text-xs font-bold font-mono ${config.color}`}>
                        +{challenge.rewardPoints} pts
                      </span>
                    </div>

                    {/* Title & Description */}
                    <h3 className="text-lg font-semibold text-foreground font-display mb-2">{challenge.title}</h3>
                    <p className="text-muted-foreground text-sm mb-4">{challenge.goalDescription}</p>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1 font-mono">
                        <span>Progress</span>
                        <span>{Math.floor(progress)}%</span>
                      </div>
                      <div className="h-2 rounded bg-background border border-border/40 overflow-hidden">
                        <div
                          className={`h-full rounded transition-all duration-500 ${completed ? 'bg-success' : config.color.replace('text-', 'bg-')
                            }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between">
                      <div />

                      {!started && !completed && (
                        <button
                          onClick={() => handleStartChallenge(challenge)}
                          disabled={starting === challenge.id}
                          className="btn-primary flex items-center gap-1 px-3 py-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Play className="w-3 h-3" />
                          {starting === challenge.id ? 'Starting...' : 'Join Challenge'}
                        </button>
                      )}

                      {started && !completed && (
                        <Link
                          href={getActionLink(challenge.title)}
                          className="btn-secondary flex items-center gap-1 px-3 py-1.5 text-xs text-foreground"
                        >
                          Continue
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}

                      {completed && (
                        <span className="flex items-center gap-1 text-xs text-success font-mono font-semibold">
                          <Trophy className="w-3 h-3" />
                          +{challenge.rewardPoints} earned
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Empty State */}
      {error && <p role="alert" className="text-error">{error}</p>}
      {challenges.length === 0 && !error && (
        <div className="text-center py-20 rounded-2xl bg-card border border-border/40">
          <Trophy className="w-16 h-16 mx-auto text-muted-foreground/20 mb-4" />
          <h3 className="text-xl font-semibold font-display text-muted-foreground mb-2">No challenges available</h3>
          <p className="text-muted-foreground">Check back soon for exciting challenges!</p>
        </div>
      )}
    </div>
  );
}
