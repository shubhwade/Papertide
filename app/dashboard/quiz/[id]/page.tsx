"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useApi } from "@/hooks/use-api";
import { api, type QuizResult } from "@/lib/api";
import { ArrowLeft, CheckCircle, XCircle, Trophy, Clock, BookOpen } from "lucide-react";

export default function QuizTakePage() {
    const params = useParams();
    const quizId = parseInt(params.id as string);

    const { data: quiz, loading } = useApi(`quiz:${quizId}`, () => api.quiz.get(quizId));
    const [selected, setSelected] = useState<Record<number, number>>({});
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState<QuizResult | null>(null);
    const submitted = result !== null;

    const handleSubmit = async () => {
        if (!quiz) return;

        setSubmitting(true);
        setError("");
        try {
            setResult(await api.quiz.submit(quiz.id, selected));
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not submit the quiz. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const categoryConfig: Record<string, { color: string; bgColor: string }> = {
        BEGINNER: { color: "text-success", bgColor: "bg-success/10" },
        INTERMEDIATE: { color: "text-foreground", bgColor: "bg-foreground/10" },
        ADVANCED: { color: "text-foreground", bgColor: "bg-foreground/10" }
    };

    if (loading) {
        return (
            <div className="space-y-8">
                <div className="h-10 w-64 bg-card rounded animate-pulse" />
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-60 bg-card rounded-xl animate-pulse" />
                    ))}
                </div>
            </div>
        );
    }

    if (!quiz) {
        return (
            <div className="text-center py-20">
                <BookOpen className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">Quiz not found</p>
                <Link href="/dashboard/quiz" className="text-foreground hover:underline mt-4 inline-block">
                    ← Back to quizzes
                </Link>
            </div>
        );
    }

    const config = categoryConfig[quiz.category] || categoryConfig.BEGINNER;
    const answeredCount = Object.keys(selected).length;
    const totalQuestions = quiz.questions.length;

    return (
        <div className="space-y-8 font-sans">
            {/* Back Button */}
            <Link
                href="/dashboard/quiz"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm">Back to Quizzes</span>
            </Link>

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <span className={`text-xs font-semibold font-mono ${config.color} ${config.bgColor} px-2 py-1 rounded`}>
                            {quiz.category}
                        </span>
                        {!submitted && (
                            <span className="flex items-center gap-1 text-muted-foreground text-sm font-mono">
                                <Clock className="w-4 h-4" />
                                ~10 min
                            </span>
                        )}
                    </div>
                    <h1 className="text-3xl font-bold text-foreground font-display tracking-tight">{quiz.title}</h1>
                </div>
                <div className="flex items-center gap-4">
                    <div className="px-4 py-2 rounded-lg bg-card border border-border/40 font-mono">
                        <span className="text-sm text-muted-foreground">
                            Pass: <span className="text-foreground font-semibold">{quiz.passingScore}/{totalQuestions}</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Result Banner */}
            {result && (
                <div className={`rounded-xl border p-6 ${result.passed
                        ? 'bg-success/10 border-success/30'
                        : 'bg-error/10 border-error/30'
                    }`}>
                    <div className="flex items-center gap-4">
                        {result.passed ? (
                          <Trophy className="w-12 h-12 text-success" />
                        ) : (
                          <XCircle className="w-12 h-12 text-error" />
                        )}
                        <div>
                            <h2 className={`text-xl font-bold font-display tracking-tight ${result.passed ? 'text-success' : 'text-error'}`}>
                                {result.passed ? 'You passed!' : 'Not quite there yet'}
                            </h2>
                            <p className="text-muted-foreground mt-1 text-sm">
                                {result.passed 
                                    ? `You got ${result.score} of ${totalQuestions} right. ${result.pointsEarned ? `You earned ${result.pointsEarned} points.` : 'You already earned the points for this quiz.'}`
                                    : `You got ${result.score} of ${totalQuestions} right and need ${quiz.passingScore}. Read the explanations below, then try again.`
                                }
                            </p>
                            {result.certificateId && (
                                <p className="text-success mt-2 font-mono text-sm">
                                    <Link href={`/certificates/${result.certificateId}`} className="underline font-sans font-semibold">View your certificate</Link>
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {error && <p role="alert" className="text-error">{error}</p>}

            {/* Questions */}
            <div className="space-y-6">
                {quiz.questions.map((q, index) => {
                    const selectedOptionId = selected[q.id];
                    const review = result?.review.find((r) => r.questionId === q.id);

                    return (
                        <div
                            key={q.id}
                            className="p-6 rounded-2xl bg-card border border-border/40"
                        >
                            <h3 className="text-lg font-semibold text-foreground font-display mb-4">
                                <span className="text-muted-foreground font-mono mr-2">Q{index + 1}.</span>
                                {q.prompt}
                            </h3>

                            <div className="space-y-3">
                                {q.options.map((opt) => {
                                    const isSelected = selectedOptionId === opt.id;
                                    const isCorrect = review?.correctOptionId === opt.id;
                                    const isWrong = submitted && isSelected && !isCorrect;

                                    return (
                                        <button
                                            key={opt.id}
                                            onClick={() => !submitted && setSelected(prev => ({ ...prev, [q.id]: opt.id }))}
                                            disabled={submitted}
                                            className={`w-full rounded border p-4 text-left transition-all flex items-center justify-between focus-visible:ring-1 focus-visible:ring-foreground/50 focus-visible:outline-none ${isCorrect
                                                    ? 'border-success/50 bg-success/10'
                                                    : isWrong
                                                        ? 'border-error/50 bg-error/10'
                                                        : isSelected
                                                            ? 'border-primary bg-primary/10'
                                                            : 'border-border/40 bg-background hover:border-border hover:bg-accent/40 active:scale-[0.995]'
                                                } ${submitted ? 'cursor-default active:scale-100' : 'cursor-pointer'}`}
                                        >
                                            <span className={`text-sm ${isCorrect ? 'text-success font-semibold' : isWrong ? 'text-error font-semibold' : 'text-foreground'}`}>
                                                {opt.text}
                                            </span>
                                            {isCorrect && <CheckCircle className="w-5 h-5 text-success" />}
                                            {isWrong && <XCircle className="w-5 h-5 text-error" />}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Explanation */}
                            {review?.explanation && (
                                <div className="mt-4 p-4 rounded bg-primary/5 border border-primary/20">
                                    <p className="text-sm text-foreground">
                                        <span className="font-semibold font-display">Explanation:</span> {review.explanation}
                                    </p>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between py-6 border-t border-border/40 sticky bottom-0 bg-background/95 backdrop-blur-sm -mx-4 px-4">
                <div className="text-muted-foreground font-mono text-sm">
                    {submitted
                        ? `Final Score: ${result?.score}/${totalQuestions}`
                        : `Answered: ${answeredCount}/${totalQuestions}`
                    }
                </div>

                {!submitted ? (
                    <button
                        onClick={handleSubmit}
                        disabled={submitting || answeredCount < totalQuestions}
                        className="btn-primary px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
                    >
                        {submitting ? 'Submitting...' : `Submit Quiz (${answeredCount}/${totalQuestions} answered)`}
                    </button>
                ) : (
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => {
                                setSelected({});
                                setResult(null);
                            }}
                            className="btn-secondary px-6 py-3"
                        >
                            Retake Quiz
                        </button>
                        <Link href="/dashboard/quiz" className="btn-primary px-6 py-3">
                                Back to Quizzes
                            </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
