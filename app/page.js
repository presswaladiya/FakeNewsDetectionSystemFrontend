"use client";

import { useMemo, useState } from "react";
import axios from "axios";

const API_URL = "http://127.0.0.1:5000";

const samples = [
  {
    title: "Market update",
    text: "Reuters reports that stocks closed higher on Friday as investors awaited inflation data and central bank commentary.",
  },
  {
    title: "Policy brief",
    text: "The government said it will introduce new rules next month after cabinet approval and public consultation.",
  },
  {
    title: "Science note",
    text: "NASA announced a new mission to study Earth climate patterns using satellite data and atmospheric measurements.",
  },
];

const modelOptions = [
  { key: "recommended", name: "Recommended Model", short: "REC" },
  { key: "logistic", name: "Logistic Regression", short: "LR" },
  { key: "naive_bayes", name: "Naive Bayes", short: "NB" },
  { key: "sgd", name: "SGD Classifier", short: "SGD" },
];

const navItems = [
  { key: "analyze", label: "Analyze", kicker: "Prediction", number: "01" },
  { key: "compare", label: "Compare", kicker: "Models", number: "02" },
  { key: "translate", label: "Translate", kicker: "Language", number: "03" },
  { key: "analysis", label: "News Analysis", kicker: "Insights", number: "04" },
  { key: "history", label: "History", kicker: "Session", number: "05" },
];

function getVotingSummary(results) {
  const realVotes = results.filter((item) => item.prediction === "REAL NEWS").length;
  const fakeVotes = results.filter((item) => item.prediction === "FAKE NEWS").length;
  const totalModels = results.length;
  const winningVotes = Math.max(realVotes, fakeVotes);

  return {
    verdict: realVotes >= fakeVotes ? "REAL NEWS" : "FAKE NEWS",
    real_votes: realVotes,
    fake_votes: fakeVotes,
    total_models: totalModels,
    agreement: totalModels ? Number(((winningVotes / totalModels) * 100).toFixed(2)) : 0,
  };
}

export default function Home() {
  const [activePage, setActivePage] = useState("analyze");
  const [news, setNews] = useState("");
  const [translationInput, setTranslationInput] = useState("");
  const [translationResult, setTranslationResult] = useState(null);
  const [translating, setTranslating] = useState(false);
  const [result, setResult] = useState("");
  const [confidence, setConfidence] = useState(null);
  const [modelName, setModelName] = useState("");
  const [selectedModel, setSelectedModel] = useState("recommended");
  const [comparison, setComparison] = useState([]);
  const [voting, setVoting] = useState(null);
  const [trust, setTrust] = useState(null);
  const [quality, setQuality] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const wordCount = useMemo(() => {
    return news.trim() ? news.trim().split(/\s+/).length : 0;
  }, [news]);

  const isReal = result === "REAL NEWS";
  const confidenceValue = typeof confidence === "number" ? confidence : 0;
  const selectedModelLabel =
    modelOptions.find((model) => model.key === selectedModel)?.short || "REC";

  const currentPage = navItems.find((item) => item.key === activePage);
  const realVotes = comparison.filter((item) => item.prediction === "REAL NEWS").length;
  const fakeVotes = comparison.filter((item) => item.prediction === "FAKE NEWS").length;

  const detectNews = async () => {
    if (!news.trim()) {
      setError("Please paste a news article or headline first.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await axios.post(`${API_URL}/predict`, {
        news,
        model: selectedModel,
      });

      const nextResult = response.data.prediction;
      const nextConfidence = response.data.confidence;
      const nextModelName = response.data.model_name;

      setResult(nextResult);
      setConfidence(nextConfidence);
      setModelName(nextModelName);
      setWarning(response.data.warning || "");
      setTrust(response.data.trust || null);
      setQuality(response.data.quality || null);
      setExplanation(response.data.explanation || null);
      setAnalysis(response.data.analysis || null);
      setVoting(null);

      setHistory((items) =>
        [
          {
            id: Date.now(),
            text: news,
            prediction: nextResult,
            confidence: nextConfidence,
            model: nextModelName,
            words: wordCount,
          },
          ...items,
        ].slice(0, 6),
      );
    } catch (apiError) {
      console.error(apiError);
      setError("API is not responding. Start the Flask backend and try again.");
    } finally {
      setLoading(false);
    }
  };

  const compareModels = async () => {
    if (!news.trim()) {
      setError("Please paste a news article or headline first.");
      return;
    }

    try {
      setComparing(true);
      setError("");

      const response = await axios.post(`${API_URL}/compare`, { news });
      const nextComparison = (response.data.results || []).filter(
        (item) => !["best", "random_forest"].includes(item.model),
      );

      const nextVoting = getVotingSummary(nextComparison);

      setComparison(nextComparison);
      setWarning(response.data.warning || "");
      setVoting(nextVoting);
      setTrust(response.data.trust || null);
      setQuality(response.data.quality || null);
      setExplanation(response.data.explanation || null);
      setAnalysis(response.data.analysis || null);

      setResult(nextVoting.verdict);
      setConfidence(nextVoting.agreement);
      setModelName(
        `Voting Verdict (${Math.max(
          nextVoting.real_votes,
          nextVoting.fake_votes,
        )} of ${nextVoting.total_models} models)`,
      );
    } catch (apiError) {
      console.error(apiError);
      setError("Could not compare models. Make sure the Flask backend is running.");
    } finally {
      setComparing(false);
    }
  };

  const translateNews = async () => {
    if (!translationInput.trim()) {
      setError("Please enter text to translate first.");
      return;
    }

    try {
      setTranslating(true);
      setError("");

      const response = await axios.post(`${API_URL}/translate`, {
        text: translationInput,
      });

      setTranslationResult(response.data);
    } catch (apiError) {
      console.error(apiError);
      setError(
        apiError.response?.data?.error ||
          "Translation failed. Make sure the backend is running.",
      );
    } finally {
      setTranslating(false);
    }
  };

  const useTranslatedText = () => {
    if (translationResult?.translated_text) {
      setNews(translationResult.translated_text);
      setActivePage("analyze");
    }
  };

  const clearWorkspace = () => {
    setNews("");
    setTranslationInput("");
    setTranslationResult(null);
    setResult("");
    setConfidence(null);
    setModelName("");
    setComparison([]);
    setVoting(null);
    setTrust(null);
    setQuality(null);
    setExplanation(null);
    setAnalysis(null);
    setWarning("");
    setError("");
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f5f7ff] text-slate-950">
      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl sm:h-96 sm:w-96" />
      <div className="pointer-events-none absolute right-0 top-32 h-72 w-72 rounded-full bg-indigo-700/20 blur-3xl sm:h-96 sm:w-96" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl sm:h-96 sm:w-96" />

      <div className="relative mx-auto grid max-w-[1500px] gap-5 px-3 py-4 sm:px-5 sm:py-6 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_370px]">
        <section className="min-w-0">
          <header className="rounded-[1.5rem] border border-white/70 bg-white/75 p-4 shadow-[0_30px_80px_rgba(30,64,175,0.12)] backdrop-blur-2xl sm:rounded-[2rem] sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-blue-700 sm:px-4 sm:text-xs">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-blue-700" />
                  <span className="truncate">Dashboard</span>
                </div>

                <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl md:text-5xl xl:text-6xl">
                  Misinformation Detection System
                </h1>

                {/* <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">
                  Royal blue professional interface for detection, comparison,
                  translation, and credibility analysis.
                </p> */}
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:min-w-[360px]">
                <Metric label="Checks" value={history.length} />
                <Metric label="Words" value={wordCount} />
                <Metric label="Model" value={selectedModelLabel} />
              </div>
            </div>
          </header>

          <div className="mt-5 rounded-[1.5rem] border border-white/70 bg-white/65 p-3 shadow-[0_30px_80px_rgba(30,64,175,0.10)] backdrop-blur-2xl sm:mt-7 sm:rounded-[2rem] sm:p-5">
            <div className="mb-5 rounded-[1.25rem] bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-950 p-4 text-white shadow-xl shadow-blue-900/20 sm:rounded-[1.5rem] sm:p-6 lg:flex lg:items-end lg:justify-between lg:gap-5">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-100 sm:text-xs">
                  {currentPage?.kicker}
                </p>
                <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                  {currentPage?.label}
                </h2>
              </div>
              {/* <p className="mt-3 max-w-xl text-xs leading-6 text-blue-100 sm:text-sm lg:mt-0">
                On desktop navigation stays right side. On mobile it becomes top menu for perfect responsive layout.
              </p> */}
            </div>

            {error && (
              <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                {error}
              </div>
            )}

            {activePage === "analyze" && (
              <AnalyzePage
                news={news}
                setNews={setNews}
                selectedModel={selectedModel}
                setSelectedModel={setSelectedModel}
                detectNews={detectNews}
                compareModels={compareModels}
                clearWorkspace={clearWorkspace}
                loading={loading}
                comparing={comparing}
                wordCount={wordCount}
                samples={samples}
                result={result}
                confidenceValue={confidenceValue}
                modelName={modelName}
                isReal={isReal}
                trust={trust}
                warning={warning}
              />
            )}

            {activePage === "compare" && (
              <ComparePage
                comparison={comparison}
                voting={voting}
                realVotes={realVotes}
                fakeVotes={fakeVotes}
                compareModels={compareModels}
                comparing={comparing}
              />
            )}

            {activePage === "translate" && (
              <TranslatePage
                translationInput={translationInput}
                setTranslationInput={setTranslationInput}
                translationResult={translationResult}
                translateNews={translateNews}
                useTranslatedText={useTranslatedText}
                translating={translating}
              />
            )}

            {activePage === "analysis" && (
              <InsightsPage analysis={analysis} quality={quality} explanation={explanation} />
            )}

            {activePage === "history" && <HistoryPage history={history} />}
          </div>
        </section>

        <RightNavigation
          activePage={activePage}
          setActivePage={setActivePage}
          navItems={navItems}
          selectedModelLabel={selectedModelLabel}
          wordCount={wordCount}
          historyCount={history.length}
        />
      </div>
    </main>
  );
}

function RightNavigation({
  activePage,
  setActivePage,
  navItems,
  selectedModelLabel,
  wordCount,
  historyCount,
}) {
  return (
    <aside className="order-first xl:order-none xl:sticky xl:top-4 xl:self-start">
      <div className="rounded-[1.5rem] border border-white/70 bg-white/80 p-3 shadow-[0_20px_60px_rgba(30,64,175,0.14)] backdrop-blur-2xl sm:rounded-[2rem] sm:p-4">
        {/* Mobile / Tablet Header */}
        <div className="mb-3 flex items-center justify-between xl:hidden">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-700">
              Navigation
            </p>
            <h3 className="text-lg font-black text-slate-950">
              Fake News Detection 
            </h3>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-700 text-sm font-black text-white">
            AI
          </div>
        </div>

        {/* Desktop Small Premium Header */}
        <div className="mb-4 hidden rounded-[1.4rem] bg-gradient-to-br from-blue-800 via-indigo-800 to-slate-950 p-4 text-white shadow-xl shadow-blue-900/20 xl:block">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-sm font-black backdrop-blur">
              AI
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-200">
                Control Center
              </p>
              <h3 className="text-lg font-black">Fake News Detection</h3>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActivePage(item.key)}
              className={`flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition ${
                activePage === item.key
                  ? "border-blue-200 bg-blue-700 text-white shadow-lg shadow-blue-200"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-900"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                  activePage === item.key
                    ? "bg-white text-blue-700"
                    : "bg-blue-50 text-blue-700"
                }`}
              >
                {item.number}
              </span>

              <span className="min-w-0">
                <span className="block truncate text-xs font-black sm:text-sm">
                  {item.label}
                </span>
                <span
                  className={`mt-1 hidden text-[10px] font-bold uppercase tracking-[0.12em] sm:block ${
                    activePage === item.key ? "text-blue-100" : "text-slate-400"
                  }`}
                >
                  {item.kicker}
                </span>
              </span>
            </button>
          ))}
        </nav>

        {/* Stats */}
        <div className="mt-3 grid grid-cols-3 gap-2 xl:grid-cols-1">
          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-3">
            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-blue-700">
              Model
            </p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <p className="truncate text-2xl font-black text-slate-950">
                {selectedModelLabel}
              </p>
              <p className="rounded-full bg-white px-2 py-1 text-[9px] font-black text-blue-700">
                ACTIVE
              </p>
            </div>
          </div>

          <MiniStat label="Words" value={wordCount} />
          <MiniStat label="Checks" value={historyCount} />
        </div>
      </div>
    </aside>
  );
}

function AnalyzePage({
  news,
  setNews,
  selectedModel,
  setSelectedModel,
  detectNews,
  compareModels,
  clearWorkspace,
  loading,
  comparing,
  wordCount,
  samples,
  result,
  confidenceValue,
  modelName,
  isReal,
  trust,
  warning,
}) {
  return (
    <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-5">
        <Panel>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <SectionTitle
              eyebrow="Detection Workspace"
              title="Analyze News Content"
              text="Paste your news article, choose a model, and run detection."
            />

            <div className="flex flex-wrap gap-2 sm:gap-3">
              <Button variant="secondary" onClick={clearWorkspace}>
                Clear
              </Button>
              <Button onClick={detectNews} disabled={loading}>
                {loading ? "Analyzing..." : "Run Detection"}
              </Button>
            
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)]">
            <div className="rounded-[1.3rem] border border-blue-100 bg-blue-50/70 p-4 sm:rounded-[1.7rem] sm:p-5">
              <label
                htmlFor="model"
                className="block text-[10px] font-black uppercase tracking-[0.18em] text-blue-700 sm:text-xs"
              >
                Detection Model
              </label>

              <select
                id="model"
                value={selectedModel}
                onChange={(event) => setSelectedModel(event.target.value)}
                className="mt-3 w-full rounded-2xl border border-blue-100 bg-white px-3 py-3 text-sm font-bold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              >
                {modelOptions.map((model) => (
                  <option key={model.key} value={model.key}>
                    {model.name}
                  </option>
                ))}
              </select>

              <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-3xl font-black text-blue-800 sm:text-4xl">
                  {wordCount}
                </p>
                <p className="mt-1 text-[10px] font-black uppercase tracking-[0.15em] text-slate-500 sm:text-xs">
                  Words Entered
                </p>
              </div>

              {/* <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50 p-4">
                <p className="text-sm font-black text-amber-900">Pro Tip</p>
                <p className="mt-1 text-xs leading-5 text-amber-700">
                  Use 30+ words for better prediction quality.
                </p>
              </div> */}
            </div>

            <textarea
              className="min-h-72 w-full resize-none rounded-[1.3rem] border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:min-h-96 sm:rounded-[1.7rem] sm:p-5"
              placeholder="Paste news article here..."
              value={news}
              onChange={(event) => setNews(event.target.value)}
            />
          </div>
        </Panel>

        {/* <Panel>
          <SectionTitle
            eyebrow="Fast Testing"
            title="Quick Samples"
            text="Use these ready samples to test the interface and backend quickly."
          />

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {samples.map((sample) => (
              <button
                key={sample.title}
                type="button"
                onClick={() => setNews(sample.text)}
                className="rounded-[1.3rem] border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100 sm:rounded-[1.7rem] sm:p-5"
              >
                <span className="text-sm font-black text-slate-950">
                  {sample.title}
                </span>
                <span className="mt-3 block text-xs leading-6 text-slate-500">
                  {sample.text}
                </span>
                <span className="mt-4 inline-flex text-xs font-black uppercase tracking-[0.14em] text-blue-700">
                  Load Sample →
                </span>
              </button>
            ))}
          </div>
        </Panel> */}
      </div>

      <VerdictCard
        result={result}
        confidenceValue={confidenceValue}
        modelName={modelName}
        isReal={isReal}
        trust={trust}
        warning={warning}
      />
    </div>
  );
}

function ComparePage({
  comparison,
  voting,
  realVotes,
  fakeVotes,
  compareModels,
  comparing,
}) {
  return (
    <div className="space-y-5">
      <Panel>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <SectionTitle
            eyebrow="Model Battle"
            title="Compare All Models"
            text="Run all visible models and check agreement percentage."
          />

          <div className="flex flex-wrap gap-2 sm:gap-3">
            <StatusPill label="Real Votes" value={realVotes} tone="green" />
            <StatusPill label="Fake Votes" value={fakeVotes} tone="rose" />
            <Button onClick={compareModels} disabled={comparing}>
              {comparing ? "Comparing..." : "Run Comparison"}
            </Button>
          </div>
        </div>

        {voting && (
          <div className="mt-5 rounded-[1.3rem] bg-gradient-to-r from-blue-800 to-indigo-900 p-5 text-white shadow-xl shadow-blue-900/20 sm:rounded-[1.7rem] sm:p-6">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-200 sm:text-xs">
              Voting Verdict
            </p>
            <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <h3 className="text-3xl font-black sm:text-4xl">{voting.verdict}</h3>
              <p className="rounded-2xl bg-white/15 px-4 py-3 text-xs font-bold text-blue-100 backdrop-blur sm:text-sm">
                {Math.max(voting.real_votes, voting.fake_votes)} of{" "}
                {voting.total_models} models agree ({voting.agreement}%)
              </p>
            </div>
          </div>
        )}
      </Panel>

      <Panel>
        <div className="overflow-x-auto rounded-[1.3rem] border border-slate-200 bg-white sm:rounded-[1.7rem]">
          <div className="min-w-[620px]">
            <div className="grid grid-cols-[1.2fr_1fr_0.8fr] bg-blue-50 px-5 py-4 text-xs font-black uppercase tracking-[0.14em] text-blue-800">
              <span>Model</span>
              <span>Prediction</span>
              <span className="text-right">Confidence</span>
            </div>

            {comparison.length === 0 ? (
              <EmptyState text="Run comparison to see model results here." />
            ) : (
              comparison.map((item) => (
                <div
                  key={item.model}
                  className="grid grid-cols-[1.2fr_1fr_0.8fr] items-center border-t border-slate-100 px-5 py-4 text-sm transition hover:bg-blue-50/40"
                >
                  <span className="font-bold text-slate-900">{item.model_name}</span>
                  <span
                    className={`font-black ${
                      item.prediction === "REAL NEWS"
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {item.prediction}
                  </span>
                  <span className="text-right font-bold text-slate-700">
                    {item.confidence ?? "N/A"}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
}

function TranslatePage({
  translationInput,
  setTranslationInput,
  translationResult,
  translateNews,
  useTranslatedText,
  translating,
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel>
        <SectionTitle
          eyebrow="Language Tools"
          title="Translate News"
          text="Paste non-English news and convert it into English for analysis."
        />

        <textarea
          className="mt-5 min-h-72 w-full resize-none rounded-[1.3rem] border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:min-h-96 sm:rounded-[1.7rem] sm:p-5"
          placeholder="Paste Hindi, Marathi, Gujarati, or any non-English news here..."
          value={translationInput}
          onChange={(event) => setTranslationInput(event.target.value)}
        />

        <div className="mt-5 flex flex-wrap gap-2 sm:gap-3">
          <Button onClick={translateNews} disabled={translating}>
            {translating ? "Translating..." : "Translate"}
          </Button>
          <Button
            variant="secondary"
            onClick={useTranslatedText}
            disabled={!translationResult?.translated_text}
          >
            Use In Analyzer
          </Button>
        </div>
      </Panel>

      <Panel>
        <SectionTitle
          eyebrow="Translated Output"
          title="English Result"
          text="Your translated news will appear here."
        />

        {translationResult ? (
          <div className="mt-5 rounded-[1.3rem] border border-blue-100 bg-blue-50 p-5 sm:rounded-[1.7rem] sm:p-6">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-blue-700 sm:text-xs">
              Detected Language: {translationResult.detected_language}
            </p>
            <p className="mt-5 break-words text-sm leading-7 text-slate-700">
              {translationResult.translated_text}
            </p>
          </div>
        ) : (
          <EmptyState text="No translation yet." />
        )}
      </Panel>
    </div>
  );
}

function InsightsPage({ analysis, quality, explanation }) {
  return (
    <div className="space-y-5">
      <Panel>
        <SectionTitle
          eyebrow="Deep Intelligence"
          title="News Analysis"
          text="Review category, sentiment, clickbait, readability, source signals, and summary."
        />

        {analysis ? (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <AnalysisTile
                label="Category"
                value={analysis.category.category}
                detail={
                  analysis.category.matched_keywords.length
                    ? analysis.category.matched_keywords.join(", ")
                    : "General article language"
                }
              />
              <AnalysisTile
                label="Sentiment"
                value={analysis.sentiment.label}
                detail={`${analysis.sentiment.positive_words} positive / ${analysis.sentiment.negative_words} negative signals`}
              />
              <AnalysisTile
                label="Clickbait"
                value={`${analysis.clickbait.level} (${analysis.clickbait.score})`}
                detail={
                  analysis.clickbait.matched_words.length
                    ? analysis.clickbait.matched_words.join(", ")
                    : "No strong clickbait words"
                }
              />
              <AnalysisTile
                label="Readability"
                value={analysis.readability.level}
                detail={`${analysis.readability.score} score, ${analysis.readability.sentences} sentences`}
              />
            </div>

            <div className="mt-5 grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
              <InfoBox title="Source Signals">
                {analysis.source_signals.length > 0 ? (
                  <ChipList words={analysis.source_signals} />
                ) : (
                  <p className="text-sm text-slate-500">
                    No clear source signals found.
                  </p>
                )}
              </InfoBox>

              <InfoBox title="Summary">
                <p className="break-words text-sm leading-7 text-slate-600">
                  {analysis.summary || "Summary unavailable for this text."}
                </p>
              </InfoBox>
            </div>
          </>
        ) : (
          <EmptyState text="Run detection or comparison to generate news analysis." />
        )}
      </Panel>

      {/* <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <SectionTitle
            eyebrow="Quality Score"
            title="Article Quality"
            text="Writing and source checks."
          />

          {quality ? (
            <div className="mt-5 space-y-3">
              {quality.checks.map((check) => (
                <QualityCheck key={check.label} check={check} />
              ))}
            </div>
          ) : (
            <EmptyState text="No quality data yet." />
          )}
        </Panel>

        <Panel>
          <SectionTitle
            eyebrow="Explainable AI"
            title="Why This Result?"
            text="Keyword-level explanation for the prediction."
          />

          {explanation ? (
            <>
              <KeywordGroup
                label="Credibility signals"
                words={explanation.credibility_signals || []}
              />
              <KeywordGroup
                label="Risk signals"
                words={explanation.risk_signals || []}
              />
              <KeywordGroup
                label="Important terms"
                words={explanation.important_terms || []}
              />
            </>
          ) : (
            <EmptyState text="No explanation data yet." />
          )}
        </Panel>
      </div> */}
    </div>
  );
}

function HistoryPage({ history }) {
  return (
    <Panel>
      <SectionTitle
        eyebrow="Session Memory"
        title="Recent Checks"
        text="Predictions from this browser session."
      />

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {history.length === 0 ? (
          <EmptyState text="No checks yet." />
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              className="rounded-[1.3rem] border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100 sm:rounded-[1.7rem] sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] sm:text-xs ${
                    item.prediction === "REAL NEWS"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {item.prediction}
                </span>
                <span className="text-xs font-black text-slate-700">
                  {item.confidence}%
                </span>
              </div>

              <p className="mt-3 text-xs font-semibold text-slate-500">
                {item.model}
              </p>

              <p className="mt-3 line-clamp-3 break-words text-sm leading-7 text-slate-600">
                {item.text}
              </p>

              <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                {item.words} words
              </p>
            </div>
          ))
        )}
      </div>
    </Panel>
  );
}

function VerdictCard({
  result,
  confidenceValue,
  modelName,
  isReal,
  trust,
  warning,
}) {
  return (
    <div className="space-y-5 2xl:sticky 2xl:top-6">
      <Panel>
        <SectionTitle
          eyebrow="Live Result"
          title="Verdict"
          text="Prediction appears after analysis."
        />

        {result ? (
          <div className="mt-5 overflow-hidden rounded-[1.3rem] border border-slate-200 bg-white sm:rounded-[1.7rem]">
            <div
              className={`p-5 sm:p-6 ${
                isReal
                  ? "bg-gradient-to-br from-emerald-50 to-white"
                  : "bg-gradient-to-br from-rose-50 to-white"
              }`}
            >
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 sm:text-xs">
                Prediction
              </p>

              {modelName && (
                <p className="mt-3 break-words text-sm font-semibold text-slate-500">
                  {modelName}
                </p>
              )}

              <h3
                className={`mt-4 break-words text-3xl font-black tracking-tight sm:text-4xl ${
                  isReal ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {result}
              </h3>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex justify-between text-sm">
                <span className="font-bold text-slate-600">Confidence</span>
                <span className="font-black text-slate-950">
                  {confidenceValue}%
                </span>
              </div>

              <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${
                    isReal ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                  style={{ width: `${confidenceValue}%` }}
                />
              </div>

              {trust && (
                <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-blue-700 sm:text-xs">
                        Trust Score
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-700">
                        Reliability: {trust.level}
                      </p>
                    </div>
                    <p className="text-3xl font-black text-slate-950">
                      {trust.score}
                    </p>
                  </div>
                </div>
              )}

              {/* {warning && (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                  {warning}
                </div>
              )} */}
            </div>
          </div>
        ) : (
          <EmptyState text="Run detection to see the verdict." />
        )}
      </Panel>

      {/* <Panel>
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-700 sm:text-xs">
          Premium Flow
        </p>
        <div className="mt-4 space-y-3">
          <Step number="1" title="Paste News" text="Add headline or article." />
          <Step number="2" title="Run AI Model" text="Get prediction and score." />
          <Step number="3" title="Review Insights" text="Check trust and analysis." />
        </div>
      </Panel> */}
    </div>
  );
}

function Panel({ children, className = "" }) {
  return (
    <div
      className={`rounded-[1.3rem] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-[1.8rem] sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

function SectionTitle({ eyebrow, title, text }) {
  return (
    <div className="min-w-0">
      {eyebrow && (
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-700 sm:text-xs sm:tracking-[0.2em]">
          {eyebrow}
        </p>
      )}
      <h3 className="mt-2 text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
        {title}
      </h3>
      {text && <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>}
    </div>
  );
}

function Button({ children, onClick, disabled, variant = "primary" }) {
  const styles = {
    primary:
      "border-blue-700 bg-blue-700 text-white hover:bg-blue-800 shadow-lg shadow-blue-200",
    secondary:
      "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
    royal:
      "border-indigo-700 bg-indigo-700 text-white hover:bg-indigo-800 shadow-lg shadow-indigo-200",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border px-4 py-2.5 text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-50 sm:rounded-2xl sm:px-5 sm:py-3 sm:text-sm ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl border border-white bg-white/85 px-2 py-3 text-center shadow-sm backdrop-blur sm:rounded-3xl sm:px-4 sm:py-4">
      <p className="truncate text-lg font-black text-slate-950 sm:text-2xl">{value}</p>
      <p className="mt-1 truncate text-[9px] font-black uppercase tracking-[0.1em] text-blue-700 sm:text-xs sm:tracking-[0.14em]">
        {label}
      </p>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-3 text-center xl:rounded-3xl xl:p-4">
      <p className="truncate text-xl font-black text-blue-800 xl:text-2xl">{value}</p>
      <p className="mt-1 text-[9px] font-black uppercase tracking-[0.1em] text-slate-400 xl:text-xs">
        {label}
      </p>
    </div>
  );
}

function StatusPill({ label, value, tone }) {
  const styles =
    tone === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-100"
      : "bg-rose-50 text-rose-700 border-rose-100";

  return (
    <div className={`rounded-2xl border px-4 py-3 ${styles}`}>
      <p className="text-xl font-black">{value}</p>
      <p className="text-[10px] font-black uppercase tracking-[0.13em] sm:text-xs">
        {label}
      </p>
    </div>
  );
}

function Step({ number, title, text }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-black text-white">
        {number}
      </div>
      <div>
        <p className="text-sm font-black text-slate-900">{title}</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">{text}</p>
      </div>
    </div>
  );
}

function QualityCheck({ check }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-amber-100 bg-amber-50 p-4 sm:rounded-3xl">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-white">
        {check.status ? "Y" : "!"}
      </span>
      <div>
        <p className="text-sm font-black text-slate-900">{check.label}</p>
        <p className="mt-1 text-xs leading-6 text-slate-600">{check.detail}</p>
      </div>
    </div>
  );
}

function AnalysisTile({ label, value, detail }) {
  return (
    <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 sm:rounded-3xl sm:p-5">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-blue-700 sm:text-xs">
        {label}
      </p>
      <p className="mt-3 break-words text-xl font-black text-slate-950 sm:text-2xl">
        {value}
      </p>
      <p className="mt-3 break-words text-xs leading-6 text-slate-500">{detail}</p>
    </div>
  );
}

function InfoBox({ title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5">
      <p className="text-sm font-black text-slate-900">{title}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function ChipList({ words }) {
  return (
    <div className="flex flex-wrap gap-2">
      {words.map((word) => (
        <span
          key={word}
          className="max-w-full break-words rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700"
        >
          {word}
        </span>
      ))}
    </div>
  );
}

function KeywordGroup({ label, words }) {
  return (
    <div className="mt-6">
      <p className="text-sm font-black text-slate-900">{label}</p>
      <div className="mt-3">
        {words.length > 0 ? (
          <ChipList words={words} />
        ) : (
          <span className="text-sm text-slate-500">No clear signals found</span>
        )}
      </div>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/50 p-6 text-center text-sm font-semibold text-slate-500 sm:rounded-3xl sm:p-10">
      {text}
    </div>
  );
}