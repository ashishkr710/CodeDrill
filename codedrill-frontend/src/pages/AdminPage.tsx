import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  FileJson,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuthStore } from "@/store/auth.store";

interface Question {
  _id: string;
  title: string;
  type: string;
  difficulty: string;
  trackSlug: string;
  isActive: boolean;
}

const apiBase =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

async function adminRequest(
  path: string,
  token: string,
  init?: RequestInit,
): Promise<{
  data?: unknown;
  pagination?: { total: number };
  error?: { message: string };
}> {
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
    credentials: "include",
  });
  const body = (await response.json()) as {
    data?: unknown;
    pagination?: { total: number };
    error?: { message: string };
  };
  if (!response.ok)
    throw new Error(body.error?.message || "Admin request failed");
  return body;
}

export function AdminPage() {
  const { accessToken, user } = useAuthStore();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [content, setContent] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(
    null,
  );

  const loadQuestions = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError("");
    try {
      const response = await adminRequest(
        `/admin/questions?limit=25${search ? `&search=${encodeURIComponent(search)}` : ""}`,
        accessToken,
      );
      setQuestions((response.data || []) as Question[]);
      setTotal(response.pagination?.total || 0);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load questions",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken, search]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const preview = useMemo(() => {
    if (!content.trim() || format !== "json") return null;
    try {
      const parsed: unknown = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return "invalid";
    }
  }, [content, format]);

  if (!accessToken || !user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 p-10">
        <h1 className="text-2xl font-bold">Admin access required</h1>
        <Link className="text-indigo-400" to="/">
          Return home
        </Link>
      </div>
    );
  }

  const removeQuestion = async (id: string) => {
    try {
      await adminRequest(`/admin/questions/${id}`, accessToken, {
        method: "DELETE",
      });
      await loadQuestions();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete question",
      );
    }
  };

  const confirmRemoveQuestion = async () => {
    if (!questionToDelete) return;
    await removeQuestion(questionToDelete._id);
    setQuestionToDelete(null);
  };

  const validateImport = async () => {
    setResult("");
    setError("");
    try {
      const response = await adminRequest(
        "/admin/questions/bulk-import",
        accessToken,
        {
          method: "POST",
          body: JSON.stringify({ format, content, dryRun: true }),
        },
      );
      const data = response.data as {
        valid: number;
        imported: number;
        errors: Array<{ index: number; message: string }>;
      };
      setResult(
        `${data.valid} valid record(s), ${data.errors.length} error(s). Dry run made no database changes.`,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Import validation failed",
      );
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground p-6 sm:p-10">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-indigo-400 text-sm font-semibold">
              ADMIN PORTAL
            </p>
            <h1 className="text-3xl font-bold">Question Management</h1>
            <p className="text-slate-400 mt-1">
              {total} questions in the curriculum
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => void loadQuestions()}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </header>
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-5 w-5" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Question list</CardTitle>
              <CardDescription>
                Search and review active curriculum content.
              </CardDescription>
              <Input
                aria-label="Search questions"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title..."
                className="mt-3"
              />
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Track</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Level</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {questions.map((question) => (
                      <TableRow key={question._id}>
                        <TableCell className="font-medium">
                          {question.title}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {question.trackSlug === "dsa" ? "DSA" : "Java"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {question.type}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {question.difficulty}
                        </TableCell>
                        <TableCell>
                          <Button
                            aria-label={`Delete ${question.title}`}
                            variant="ghost"
                            size="icon"
                            onClick={() => setQuestionToDelete(question)}
                          >
                            <Trash2 className="h-4 w-4 text-rose-400" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {!loading && questions.length === 0 && (
                  <p className="py-8 text-center text-slate-500">
                    No questions found.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileJson className="h-5 w-5 text-indigo-400" />
                Bulk import
              </CardTitle>
              <CardDescription>
                Paste JSON records or CSV with JSON payload columns. Every
                import starts as a dry run.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                {(["json", "csv"] as const).map((item) => (
                  <Button
                    key={item}
                    size="sm"
                    variant={format === item ? "default" : "outline"}
                    onClick={() => setFormat(item)}
                  >
                    {item.toUpperCase()}
                  </Button>
                ))}
              </div>
              <Textarea
                aria-label="Import content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={12}
                placeholder={
                  format === "json"
                    ? '[{"trackSlug":"dsa",...}]'
                    : "trackSlug,topicId,type,title,..."
                }
                className="font-mono text-xs"
              />
              {preview === "invalid" && (
                <p className="text-rose-300 text-sm">JSON syntax is invalid.</p>
              )}
              {Array.isArray(preview) && (
                <p className="text-slate-400 text-sm">
                  Preview: {preview.length} JSON record(s) detected.
                </p>
              )}
              <Button
                className="w-full"
                onClick={() => void validateImport()}
                disabled={!content.trim()}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Validate dry run
              </Button>
              {result && <p className="text-emerald-300 text-sm">{result}</p>}
            </CardContent>
          </Card>
        </div>
      </div>
      <Dialog
        open={questionToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setQuestionToDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete question?</DialogTitle>
            <DialogDescription>
              This will permanently remove “{questionToDelete?.title}” from the
              curriculum.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuestionToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void confirmRemoveQuestion()}
            >
              Delete question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
