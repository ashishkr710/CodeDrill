import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, BrainCircuit, Clock3, Search } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MarkdownRenderer } from "@/components/learn/MarkdownRenderer";
import {
  curriculumService,
  type CheatSheetEntry,
  type Topic,
  type TopicSummary,
  type Track,
  type TrackSlug,
} from "@/services/curriculum.service";

function trackIcon(slug: TrackSlug) {
  return slug === "dsa" ? BrainCircuit : BookOpen;
}

function ComplexityTable({ entries }: { entries: CheatSheetEntry[] }) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<keyof CheatSheetEntry>("operation");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");

  const filteredEntries = useMemo(() => {
    const normalized = query.toLowerCase();
    return entries
      .filter((entry) =>
        Object.values(entry).some((value) =>
          value.toLowerCase().includes(normalized),
        ),
      )
      .sort((a, b) => {
        const left = a[sortKey].toLowerCase();
        const right = b[sortKey].toLowerCase();
        return (
          (left.localeCompare(right) || 0) * (direction === "asc" ? 1 : -1)
        );
      });
  }, [entries, query, sortKey, direction]);

  const updateSort = (value: string) => {
    const nextKey = value as keyof CheatSheetEntry;
    if (nextKey === sortKey)
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setSortKey(nextKey);
      setDirection("asc");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Complexity cheat sheet</CardTitle>
        <CardDescription>
          Filter and sort the key operations for this topic.
        </CardDescription>
        <div className="flex flex-col gap-3 pt-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter operations..."
              className="pl-9"
            />
          </div>
          <Select value={sortKey} onValueChange={updateSort}>
            <SelectTrigger className="sm:w-48">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="operation">Operation</SelectItem>
              <SelectItem value="averageTime">Average time</SelectItem>
              <SelectItem value="worstTime">Worst time</SelectItem>
              <SelectItem value="spaceComplexity">Space</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Operation</TableHead>
              <TableHead>Average</TableHead>
              <TableHead>Worst</TableHead>
              <TableHead>Space</TableHead>
              <TableHead>Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEntries.map((entry) => (
              <TableRow key={`${entry.operation}-${entry.averageTime}`}>
                <TableCell className="font-medium">{entry.operation}</TableCell>
                <TableCell>
                  <Badge variant="outline">{entry.averageTime}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{entry.worstTime}</Badge>
                </TableCell>
                <TableCell>{entry.spaceComplexity}</TableCell>
                <TableCell className="text-muted-foreground">
                  {entry.notes}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredEntries.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No matching operations.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function TopicContent({
  topic,
  fullPage = false,
}: {
  topic: Topic;
  fullPage?: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="outline">
            {topic.trackSlug === "dsa" ? "DSA" : "Java Collections"}
          </Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            {topic.title}
          </h1>
          <p className="mt-2 text-muted-foreground">{topic.description}</p>
        </div>
        <Badge variant="secondary" className="gap-1.5">
          <Clock3 className="h-3.5 w-3.5" />
          {topic.estimatedReadTimeMinutes} min read
        </Badge>
      </div>
      <Card>
        <CardContent className="p-6">
          <MarkdownRenderer content={topic.markdownContent} />
        </CardContent>
      </Card>
      <ComplexityTable entries={topic.cheatSheet} />
      <Button asChild>
        <Link to={`/practice?topicId=${topic._id}`}>Start Practice</Link>
      </Button>
      {fullPage && (
        <Button asChild variant="outline" className="ml-2">
          <Link to="/learn">Back to Learn</Link>
        </Button>
      )}
    </div>
  );
}

export function LearnPage() {
  const { trackSlug, topicSlug } = useParams<{
    trackSlug?: TrackSlug;
    topicSlug?: string;
  }>();
  const navigate = useNavigate();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<TrackSlug>(
    trackSlug || "java-collections",
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void curriculumService
      .listTracks()
      .then(setTracks)
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load tracks",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setSelectedTrack(trackSlug || "java-collections");
    void curriculumService
      .listTopics(trackSlug || "java-collections")
      .then(setTopics)
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load topics",
        ),
      );
  }, [trackSlug]);

  useEffect(() => {
    if (!topicSlug || !trackSlug) {
      setTopic(null);
      return;
    }
    void curriculumService
      .getTopic(trackSlug, topicSlug)
      .then(setTopic)
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load topic",
        ),
      );
  }, [topicSlug, trackSlug]);

  const openTopic = (selectedTopic: TopicSummary) => {
    if (topicSlug) navigate(`/learn/${selectedTrack}/${selectedTopic.slug}`);
    else
      void curriculumService
        .getTopic(selectedTrack, selectedTopic.slug)
        .then(setTopic)
        .catch(() => setError("Unable to load topic"));
  };

  if (topicSlug && topic) {
    return (
      <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-8">
        <div className="mx-auto max-w-5xl">
          <TopicContent topic={topic} fullPage />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground sm:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Button asChild variant="link" className="h-auto p-0">
              <Link to="/">← Home</Link>
            </Button>
            <h1 className="mt-3 text-4xl font-bold tracking-tight">
              Learn Mode
            </h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Build a strong mental model with focused study notes, complexity
              references, and a clear path through the curriculum.
            </p>
          </div>
          <Badge variant="secondary">{tracks.length} learning tracks</Badge>
        </header>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {loading ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              Loading curriculum...
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              {tracks.map((track) => {
                const Icon = trackIcon(track.slug);
                return (
                  <Card
                    key={track.slug}
                    className={
                      selectedTrack === track.slug ? "border-foreground" : ""
                    }
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary">
                          <Icon className="h-5 w-5" />
                        </div>
                        <Badge variant="outline">
                          {track.totalTopics} topics
                        </Badge>
                      </div>
                      <CardTitle className="mt-4">{track.title}</CardTitle>
                      <CardDescription>{track.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        className="w-full"
                        variant={
                          selectedTrack === track.slug ? "default" : "outline"
                        }
                        onClick={() => navigate(`/learn/${track.slug}`)}
                      >
                        Browse topics
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedTrack === "dsa" ? "DSA" : "Java Collections"} topics
                </CardTitle>
                <CardDescription>
                  Select a topic to open its study guide and complexity
                  reference.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topics.map((item) => (
                  <Button
                    key={item.slug}
                    type="button"
                    variant="ghost"
                    className="h-auto min-h-36 justify-start rounded-lg border border-border bg-card p-4 text-left hover:bg-accent"
                    onClick={() => openTopic(item)}
                  >
                    <div className="w-full">
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-medium">{item.title}</span>
                        <Clock3 className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm font-normal text-muted-foreground">
                        {item.description}
                      </p>
                      <Badge variant="secondary" className="mt-3">
                        {item.estimatedReadTimeMinutes} min
                      </Badge>
                    </div>
                  </Button>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </div>
      <Dialog
        open={topic !== null && !topicSlug}
        onOpenChange={(open) => {
          if (!open) setTopic(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{topic?.title}</DialogTitle>
            <DialogDescription>
              Study guide preview and complexity reference.
            </DialogDescription>
          </DialogHeader>
          {topic && <TopicContent topic={topic} />}
        </DialogContent>
      </Dialog>
    </main>
  );
}
