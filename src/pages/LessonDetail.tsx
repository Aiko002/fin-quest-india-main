import { useParams, Link, useNavigate } from "react-router-dom";
import { modules } from "@/data/modules";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Zap } from "lucide-react";
import { useUserProfile } from "@/hooks/use-user-profile";
import { awardLessonCompletion, awardQuizCompletion } from "@/lib/gamification";
import { useState } from "react";

const LessonDetail = () => {
  const { moduleId, lessonId } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useUserProfile();
  const module = modules.find((m) => m.id === moduleId);
  const lesson = module?.lessons.find((l) => l.id === lessonId);
  const [saving, setSaving] = useState(false);
  const [quizAnswerIndexes, setQuizAnswerIndexes] = useState<Record<string, number | null>>({});

  if (!module || !lesson) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-heading font-bold mb-4">Lesson not found</h1>
        <Link to="/learn">
          <Button>Back to Learning Hub</Button>
        </Link>
      </div>
    );
  }

  const handleComplete = async () => {
    if (!user) {
      navigate("/");
      return;
    }
    setSaving(true);
    try {
      await awardLessonCompletion({
        uid: user.uid,
        moduleId: module.id,
        lessonId: lesson.id,
        xpAward: lesson.xp,
      });
      // If quiz exists and all answers are correct, award quiz XP too
      if (
        lesson.quiz &&
        lesson.quiz.questions.every(
          (q) => typeof quizAnswerIndexes[q.id] === "number" && quizAnswerIndexes[q.id] === q.answerIndex,
        )
      ) {
        await awardQuizCompletion({
          uid: user.uid,
          moduleId: module.id,
          lessonId: lesson.id,
          xpAward: lesson.quiz.xp,
        });
      }
      navigate(`/learn/${module.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <Link to={`/learn/${module.id}`}>
        <Button variant="ghost" className="mb-6 gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to {module.title}
        </Button>
      </Link>

      <div className="glass-card p-8 rounded-xl mb-8">
        <h1 className="text-3xl font-heading font-bold mb-4">{lesson.title}</h1>
        <p className="text-muted-foreground mb-4">Difficulty: {lesson.difficulty} • {lesson.duration} • {lesson.xp} XP</p>
        <div className="prose prose-invert max-w-none">
          <p>
            {/* Placeholder educational content. In a full build, each lesson would include in-depth articles, images, and examples. */}
            {lesson.article ?? "This lesson provides actionable, beginner-friendly insights tailored to the Indian market. You will learn the key concepts with practical tips and red flags to watch out for."}
          </p>
        </div>
      </div>

      {lesson.quiz && (
        <div className="glass-card p-8 rounded-xl mb-8">
          <h2 className="text-xl font-heading font-bold mb-4">Quick Quiz (+{lesson.quiz.xp} XP)</h2>
          <div className="space-y-4">
            {lesson.quiz.questions.map((q) => (
              <div key={q.id} className="border border-border rounded-lg p-4">
                <div className="font-semibold mb-3">{q.prompt}</div>
                <div className="grid gap-2">
                  {q.options.map((opt, idx) => {
                    const selected = quizAnswerIndexes[q.id] === idx;
                    return (
                      <button
                        key={idx}
                        className={`text-left px-3 py-2 rounded-md border ${selected ? "bg-primary/20 border-primary text-primary" : "border-border hover:bg-muted"}`}
                        onClick={() => setQuizAnswerIndexes((prev) => ({ ...prev, [q.id]: idx }))}
                        type="button"
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-4">
        <Button onClick={handleComplete} disabled={saving} className="gap-2">
          {saving ? "Saving..." : (<><Zap className="w-4 h-4" /> Mark Complete (+{lesson.xp} XP)</>)}
        </Button>
      </div>
    </div>
  );
};

export default LessonDetail;
