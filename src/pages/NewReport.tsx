import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic, MicOff, Square, Play, Pause, Trash2, Upload, Copy, Check,
  ChevronRight, Info, Loader2, FileAudio, X, Volume2, RotateCcw, AlertTriangle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { normalizeText, segmentIssues, getInitialStages, detectDuplicates } from '../nlp/engine';
import type { NLPStage } from '../types';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const SAMPLE_COMPLAINTS = [
  { label: 'Hinglish – Multi Issue (PDF)', text: 'Bhai, third floor ke washroom mein kal se paani leak ho raha hai, aur light bhi nahi chal rahi.' },
  { label: 'Hostel Plumbing (Demo)', text: 'Hostel third floor washroom mein paani leak ho raha hai.' },
  { label: 'English – Electrical Hazard', text: 'There is sparking in the switchboard near the library entrance. It looks dangerous.' },
  { label: 'Hindi – Devanagari', text: 'तीसरी मंजिल के बाथरूम में नल खराब है और पंखा भी नहीं चल रहा है।' },
  { label: 'Incomplete – Missing Location', text: 'Pankha kharab hai aur paani leak ho raha hai.' },
];

function WaveformVisualizer({ isRecording }: { isRecording: boolean }) {
  const bars = Array.from({ length: 14 }, (_, i) => i);
  return (
    <div className="flex items-center justify-center gap-1 h-8">
      {bars.map((i) => (
        <div
          key={i}
          className={`w-1 rounded-full transition-all ${
            isRecording ? 'bg-[#183D35] dark:bg-[#78A891] waveform-bar' : 'bg-[var(--border-strong)]'
          }`}
          style={{
            height: isRecording ? undefined : '4px',
            animationDelay: isRecording ? `${i * 0.08}s` : undefined,
          }}
        />
      ))}
    </div>
  );
}

function NLPPipelineIndicator({ stages }: { stages: NLPStage[] }) {
  return (
    <div className="surface-card p-4">
      <h4 className="font-display text-xs font-semibold text-[var(--text-primary)] mb-3">9-Stage NLP Processing Pipeline</h4>
      <div className="space-y-2.5">
        {stages.map((stage) => (
          <div key={stage.id} className="flex items-center gap-3">
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                stage.status === 'done'
                  ? 'bg-[#3C8967]/15 text-[#3C8967] dark:text-[#62B18C]'
                  : stage.status === 'running'
                  ? 'bg-[#4E8B78]/20 text-[var(--accent-primary)] animate-pulse'
                  : stage.status === 'failed'
                  ? 'bg-[#C65C55]/15 text-[#C65C55]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
              }`}
            >
              {stage.status === 'done' && <Check className="w-3 h-3" />}
              {stage.status === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
              {stage.status === 'failed' && <X className="w-3 h-3" />}
              {stage.status === 'pending' && <div className="w-1.5 h-1.5 bg-current rounded-full" />}
            </div>
            <div className="flex-1 min-w-0">
              <span
                className={`text-xs font-medium block ${
                  stage.status === 'done'
                    ? 'text-[#276348] dark:text-[#6CC49D]'
                    : stage.status === 'running'
                    ? 'text-[var(--accent-primary)]'
                    : stage.status === 'failed'
                    ? 'text-[#C65C55]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {stage.name}
              </span>
              {stage.detail && <p className="text-[11px] text-[var(--text-muted)] truncate">{stage.detail}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function getSpeechErrorMessage(errCode: string): string {
  switch (errCode) {
    case 'network':
      return 'Browser speech-to-text service unreachable (network error — Brave and some browsers block Google Web Speech servers). Your audio is still saved; please type the transcript below or pick a sample.';
    case 'service-not-allowed':
    case 'not-allowed':
      return 'Speech recognition permission or service was blocked by the browser. Please type the transcript manually below.';
    case 'no-speech':
      return 'No speech was detected during recording. You can re-record or type the transcript below.';
    case 'audio-capture':
      return 'Microphone audio could not be captured by the speech recognition engine.';
    default:
      return `Speech recognition stopped (${errCode}). You can still edit or type the transcript manually below.`;
  }
}

export default function NewReport() {
  const { state, dispatch, addReport, addWorkOrder } = useApp();
  const { currentUser } = useAuth();
  const { success, error: showError, warning, info } = useToast();
  const navigate = useNavigate();

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoTranscribe, setAutoTranscribe] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [transcriptionSource, setTranscriptionSource] = useState<'web_speech_api' | 'manual_input'>('manual_input');
  const [sttNotice, setSttNotice] = useState<string | null>(null);
  const [language, setLanguage] = useState('hi-IN');
  const [isListening, setIsListening] = useState(false);
  const [copied, setCopied] = useState(false);
  const [stages, setStages] = useState<NLPStage[]>(getInitialStages());
  const [isProcessing, setIsProcessing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);
  const transcriptValueRef = useRef(transcript);

  useEffect(() => {
    transcriptValueRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => setRecordingTime((t) => t + 1), 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const updateStage = (id: string, status: NLPStage['status'], detail?: string) => {
    setStages((prev) => prev.map((s) => (s.id === id ? { ...s, status, detail } : s)));
  };

  const startSpeechRecognition = (fromRecording = false) => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      const msg = 'Web Speech API is not supported in this browser (try Chrome/Edge, or type your transcript manually below).';
      setSttNotice(msg);
      if (!fromRecording) warning('Not Supported', msg);
      return false;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (e: SpeechRecognitionEventLike) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const piece = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalChunk += piece + ' ';
          else interimChunk += piece;
        }
        setInterimText(interimChunk);
        if (finalChunk.trim()) {
          setTranscriptionSource('web_speech_api');
          setSttNotice(null);
          setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
          updateStage('stt', 'done', 'Transcribed via Web Speech API');
        }
      };

      recognition.onerror = (ev: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        setInterimText('');
        const msg = getSpeechErrorMessage(ev.error);
        setSttNotice(msg);
        updateStage('stt', 'failed', `Web Speech API error: ${ev.error}`);
        if (!fromRecording) warning('Speech Recognition Unavailable', msg);
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText('');
      };

      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
      setSttNotice(null);
      updateStage('stt', 'running', `Listening (${language}) via Web Speech API...`);
      if (!fromRecording) info('Speech Recognition Active', 'Speak now...');
      return true;
    } catch {
      const msg = 'Could not start browser speech recognition. Please type the transcript below.';
      setSttNotice(msg);
      if (!fromRecording) showError('Speech Recognition Error', msg);
      return false;
    }
  };

  const stopSpeechRecognition = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    setIsListening(false);
    setInterimText('');
    if (transcriptValueRef.current.trim()) {
      updateStage('stt', 'done', 'Transcribed via Web Speech API');
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showError('Not Supported', 'Audio recording is not supported in this browser. Please upload audio or type manually.');
      return;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioBlob(null);
      setAudioUrl(null);
      setUploadedFile(null);
    }
    setSttNotice(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      setRecordingTime(0);
      updateStage('acquisition', 'running', 'Recording microphone audio...');

      if (autoTranscribe) {
        const startedStt = startSpeechRecognition(true);
        info(
          'Recording Started',
          startedStt
            ? 'Recording audio + live Web Speech API transcription...'
            : 'Recording audio (type transcript manually after stopping).',
        );
      } else {
        info('Recording Started', 'Speak your complaint clearly.');
      }
    } catch {
      showError('Microphone Error', 'Could not access microphone. Please check browser permissions.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    if (isListening || recognitionRef.current) stopSpeechRecognition();
    updateStage('acquisition', 'done', 'Audio captured via MediaRecorder');

    setTimeout(() => {
      if (!transcriptValueRef.current.trim()) {
        setSttNotice((prev) =>
          prev ??
          'Audio recorded, but browser speech-to-text produced no text. Type or paste what was spoken below (or click a sample) to run the NLP pipeline.',
        );
        transcriptRef.current?.focus();
      } else {
        success('Recording Complete', 'Review the transcript and click "Process Voice Report".');
      }
    }, 250);
  };

  const handleFileUpload = (file: File) => {
    const extAllowed = /\.(wav|mp3|m4a|webm|ogg)$/i.test(file.name);
    if (!file.type.startsWith('audio/') && !extAllowed) {
      showError('Invalid File', 'Please upload a WAV, MP3, M4A, or WebM audio file.');
      return;
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setUploadedFile(file);
    setAudioUrl(URL.createObjectURL(file));
    setAudioBlob(null);
    updateStage('acquisition', 'done', `Uploaded ${file.name}`);
    const msg = 'No transcription engine runs on pre-recorded files in this browser-only app. Please enter the transcript manually below.';
    setSttNotice(msg);
    warning('Manual Transcript Required', msg);
    transcriptRef.current?.focus();
  };

  const handlePlayPause = () => {
    if (!audioRef.current || !audioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const deleteAudio = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setUploadedFile(null);
    setIsPlaying(false);
    setRecordingTime(0);
    setSttNotice(null);
  };

  const copyTranscript = () => {
    navigator.clipboard.writeText(transcript).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const processReport = async () => {
    if (!transcript.trim()) {
      showError('No Transcript', 'Please enter or dictate a transcript before processing.');
      transcriptRef.current?.focus();
      return;
    }

    setIsProcessing(true);
    setStages(getInitialStages());

    try {
      updateStage('acquisition', 'running');
      await delay(200);
      const acqDetail = uploadedFile
        ? `Uploaded file: ${uploadedFile.name}`
        : audioBlob
        ? `Recorded audio (${recordingTime}s)`
        : 'Direct text input';
      updateStage('acquisition', 'done', acqDetail);

      updateStage('stt', 'running');
      await delay(200);
      updateStage(
        'stt',
        'done',
        transcriptionSource === 'web_speech_api'
          ? 'Browser Web Speech API'
          : uploadedFile
          ? 'Manual transcript (uploaded file not auto-transcribed)'
          : 'Manual transcript input',
      );

      updateStage('normalize', 'running');
      await delay(300);
      const normalized = normalizeText(transcript);
      updateStage('normalize', 'done', `Normalized ${transcript.length} chars`);

      updateStage('segment', 'running');
      await delay(350);
      const issues = segmentIssues(normalized, transcript);
      updateStage('segment', 'done', `Detected ${issues.length} independent issue(s)`);

      updateStage('extract', 'running');
      await delay(300);
      const locationsSummary = issues.map((i) => i.location || 'Unspecified').join('; ');
      updateStage('extract', 'done', `Locations: ${locationsSummary}`);

      updateStage('classify', 'running');
      await delay(300);
      updateStage(
        'classify',
        'done',
        issues.map((i) => `${i.department} (${i.priority.toUpperCase()})`).join(', '),
      );

      updateStage('duplicate', 'running');
      await delay(350);

      const audioMeta = uploadedFile
        ? {
            method: 'uploaded' as const,
            fileName: uploadedFile.name,
            fileSize: uploadedFile.size,
            format: uploadedFile.type || uploadedFile.name.split('.').pop(),
            transcriptionEngine: 'manual_input' as const,
            recordedAt: new Date().toISOString(),
          }
        : audioBlob
        ? {
            method: 'recorded' as const,
            duration: recordingTime,
            format: 'audio/webm',
            transcriptionEngine: transcriptionSource,
            recordedAt: new Date().toISOString(),
          }
        : {
            method: 'manual' as const,
            transcriptionEngine: transcriptionSource,
            recordedAt: new Date().toISOString(),
          };

      const report = addReport({
        originalTranscript: transcript.trim(),
        normalizedTranscript: normalized,
        audioMetadata: audioMeta,
        processingStatus: 'processed',
        linkedWorkOrderIds: [],
        language: language === 'hi-IN' ? 'Hindi / Hinglish' : language === 'en-IN' ? 'English (India)' : 'English (US)',
        submittedByUserId: currentUser?.id ?? 'USR-UNKNOWN',
        submittedByName: currentUser?.name ?? 'Campus User',
        submittedByRole: currentUser?.role ?? 'student',
      });

      const workOrderIds: string[] = [];
      const routedDepts: string[] = [];
      let unassignedCount = 0;
      let totalDuplicates = 0;

      updateStage('workorders', 'running');
      await delay(300);

      for (const issue of issues) {
        const dupes = detectDuplicates(issue, state.workOrders, state.settings.duplicateThreshold);
        totalDuplicates += dupes.length;
        const belowThreshold = issue.confidence < state.settings.confidenceThreshold;
        const flagReason = issue.flagReason
          ?? (belowThreshold ? `Low heuristic confidence (${issue.confidence}%) – verification required` : undefined);

        const wo = addWorkOrder(
          {
            reportId: report.id,
            issue: issue.issue,
            description: issue.description,
            location: issue.location,
            department: issue.department,
            category: issue.category,
            duration: issue.duration,
            priority: issue.priority,
            priorityReason: issue.priorityReason,
            confidence: issue.confidence,
            status: 'pending_verification',
            submittedByUserId: currentUser?.id ?? 'USR-UNKNOWN',
            submittedByName: currentUser?.name ?? 'Campus User',
            submittedByRole: currentUser?.role ?? 'student',
            duplicateMatches: dupes,
            flaggedForReview: issue.flaggedForReview || belowThreshold,
            flagReason,
          },
          true,
        );
        workOrderIds.push(wo.id);
        if (wo.assignedTo) routedDepts.push(`${wo.department} → ${wo.assignedTo}`);
        else {
          unassignedCount += 1;
          routedDepts.push(`${wo.department} (Unassigned)`);
        }
      }

      dispatch({
        type: 'UPDATE_REPORT',
        payload: { id: report.id, linkedWorkOrderIds: workOrderIds },
      });

      updateStage(
        'duplicate',
        'done',
        totalDuplicates > 0 ? `${totalDuplicates} potential duplicate match(es)` : 'No duplicates detected',
      );
      updateStage('workorders', 'done', `Created ${workOrderIds.length} work order(s)`);

      updateStage('routing', 'running');
      await delay(250);
      updateStage('routing', 'done', routedDepts.join(', '));

      success(
        'Complaint Processed & Routed',
        `Generated ${issues.length} work order(s). ${
          unassignedCount > 0 ? `${unassignedCount} unassigned (admin notified). ` : ''
        }${totalDuplicates > 0 ? `${totalDuplicates} duplicate warning(s) flagged.` : ''}`,
      );

      await delay(450);
      if (currentUser?.role === 'admin') navigate(`/reports/${report.id}`);
      else navigate('/my-complaints');
    } catch (e) {
      setStages((prev) => prev.map((s) => (s.status === 'running' ? { ...s, status: 'failed' } : s)));
      showError('Processing Failed', 'An error occurred during NLP processing.');
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Submit Voice or Text Complaint</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Submitting as <strong>{currentUser?.name}</strong> · Record audio, upload a voice note, dictate with Web Speech API, or type in Hindi, English, or Hinglish.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="surface-card p-5">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">
              Audio Acquisition & Speech-to-Text
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4 items-end">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Recognition Language</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)} className="select" disabled={isRecording || isListening}>
                  <option value="hi-IN">Hindi / Hinglish (hi-IN)</option>
                  <option value="en-IN">English – India (en-IN)</option>
                  <option value="en-US">English – US (en-US)</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] pb-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoTranscribe}
                  onChange={(e) => setAutoTranscribe(e.target.checked)}
                  className="rounded accent-[#183D35] dark:accent-[#78A891]"
                />
                Auto-transcribe while recording (Web Speech API)
              </label>
            </div>

            <div className="surface-subtle p-6 mb-4 flex flex-col items-center gap-4">
              <WaveformVisualizer isRecording={isRecording || isListening} />
              {isRecording && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-[#C65C55] rounded-full animate-pulse" />
                  <span className="text-sm font-mono text-[var(--text-primary)]">{fmtTime(recordingTime)}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!isRecording ? (
                  <button onClick={startRecording} className="btn-primary">
                    {audioUrl ? <RotateCcw className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {audioUrl ? 'Re-record' : 'Start Recording'}
                  </button>
                ) : (
                  <button onClick={stopRecording} className="btn-danger">
                    <Square className="w-4 h-4" /> Stop Recording
                  </button>
                )}

                {!isRecording && (
                  <button
                    onClick={isListening ? stopSpeechRecognition : () => startSpeechRecognition(false)}
                    className={`btn-secondary ${isListening ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]' : ''}`}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    {isListening ? 'Stop Dictation' : 'Live Speech-to-Text'}
                  </button>
                )}
              </div>

              {isListening && (
                <div className="flex items-center gap-2 text-xs text-[var(--accent-primary)]">
                  <span className="w-1.5 h-1.5 bg-[#4E8B78] rounded-full animate-pulse" />
                  Browser Web Speech API Active ({language})
                </div>
              )}

              {interimText && (
                <p className="text-xs italic text-[var(--accent-primary)] text-center">Listening: "{interimText}"</p>
              )}
            </div>

            {audioUrl && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-sage-tint)] border border-[var(--border-subtle)] flex items-center gap-4 mb-4">
                <FileAudio className="w-5 h-5 text-[var(--accent-primary)] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {uploadedFile ? uploadedFile.name : 'Recorded Audio (WebM)'}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {uploadedFile
                      ? `${(uploadedFile.size / 1024).toFixed(1)} KB · ${uploadedFile.type || 'audio'}`
                      : `Duration: ${fmtTime(recordingTime)}`}
                  </p>
                </div>
                <audio ref={audioRef} src={audioUrl} onEnded={() => setIsPlaying(false)} className="hidden" />
                <button onClick={handlePlayPause} className="btn-secondary p-2" title={isPlaying ? 'Pause' : 'Play'}>
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  onClick={deleteAudio}
                  className="p-2 hover:bg-[#C65C55]/15 rounded-lg text-[#C65C55] transition-colors cursor-pointer"
                  title="Delete audio"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.wav,.mp3,.m4a,.webm"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }}
              />
              <button onClick={() => fileInputRef.current?.click()} className="btn-secondary w-full justify-center text-xs" disabled={isRecording}>
                <Upload className="w-4 h-4" /> Upload Audio File (WAV, MP3, M4A, WebM)
              </button>
            </div>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Complaint Transcript</h3>
                <span
                  className={`badge border ${
                    transcriptionSource === 'web_speech_api'
                      ? 'bg-[#3C8967]/12 text-[#276348] dark:text-[#6CC49D] border-[#3C8967]/30'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  {transcriptionSource === 'web_speech_api' ? 'Web Speech API' : 'Manual Input'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={copyTranscript} className="btn-ghost text-xs" disabled={!transcript}>
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  onClick={() => { setTranscript(''); setTranscriptionSource('manual_input'); setSttNotice(null); }}
                  className="btn-ghost text-xs text-[#C65C55]"
                  disabled={!transcript}
                >
                  <X className="w-3.5 h-3.5" /> Clear
                </button>
              </div>
            </div>

            {sttNotice && !transcript.trim() && (
              <div className="mb-3 p-3 rounded-lg bg-[#D49A45]/12 border border-[#D49A45]/30 flex items-start gap-2 text-xs text-[var(--text-primary)]">
                <AlertTriangle className="w-4 h-4 text-[#D49A45] mt-0.5 flex-shrink-0" />
                <span>{sttNotice}</span>
              </div>
            )}

            <textarea
              ref={transcriptRef}
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                if (!isListening) setTranscriptionSource('manual_input');
              }}
              rows={5}
              className="input resize-none"
              placeholder={'Use Start Recording / Live Speech-to-Text, or type/paste a complaint...\n\nExample: Bhai, third floor ke washroom mein kal se paani leak ho raha hai, aur light bhi nahi chal rahi.'}
            />

            {transcript.trim() && (
              <div className="mt-2.5 p-3 rounded-lg bg-[var(--bg-sage-tint)] border border-[var(--border-subtle)]">
                <p className="text-[11px] font-medium text-[var(--accent-primary)] mb-0.5">Normalized Preview</p>
                <p className="text-xs text-[var(--text-primary)]">{normalizeText(transcript)}</p>
              </div>
            )}

            <div className="mt-3">
              <p className="text-[11px] font-medium text-[var(--text-secondary)] mb-2">Sample Complaints (Click to Test)</p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_COMPLAINTS.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => {
                      setTranscript(s.text);
                      setTranscriptionSource('manual_input');
                      setSttNotice(null);
                    }}
                    className="text-xs px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <NLPPipelineIndicator stages={stages} />

          <div className="surface-subtle p-4">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-[var(--accent-secondary)] mt-0.5 flex-shrink-0" />
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                <strong>Transparency Notice:</strong> Live speech recognition uses the browser Web Speech API (Chrome/Edge supported; Brave blocks Google speech endpoints). Uploaded files are attached for playback and metadata only and are not simulated as auto-transcribed.
              </p>
            </div>
          </div>

          <button
            onClick={processReport}
            disabled={isProcessing || !transcript.trim()}
            className="btn-primary w-full justify-center py-3 text-sm"
          >
            {isProcessing ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Processing Pipeline...</>
            ) : (
              <><ChevronRight className="w-4 h-4" /> Process Voice Report</>
            )}
          </button>

          {!transcript.trim() && (
            <p className="text-xs text-[var(--text-muted)] text-center">Enter or dictate a complaint transcript to process</p>
          )}
        </div>
      </div>
    </div>
  );
}
