import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Bot, MessageCircle, Mic, Square } from 'lucide-react';
import './ChatBox.css';

const ChatBox = ({ productId, productName }) => {
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: `Hi! I'm the AI assistant for ${productName}. You can ask me anything about it!`,
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState('en');
  
  // Voice states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [pendingAudioUrl, setPendingAudioUrl] = useState('');
  const [audioPlaybackError, setAudioPlaybackError] = useState(false);

  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  // Handle language change - update initial message if it's the only one
  useEffect(() => {
    if (messages.length === 1 && messages[0].sender === 'bot') {
      const greetings = {
        ml: `ഹായ്! ഞാൻ ${productName}-ന്റെ AI അസിസ്റ്റന്റാണ്. ഇതിനെക്കുറിച്ച് എന്ത് വേണമെങ്കിലും നിങ്ങൾക്ക് എന്നോട് ചോദിക്കാം!`,
        en: `Hi! I'm the AI assistant for ${productName}. You can ask me anything about it!`,
        ar: `مرحباً! أنا مساعد الذكاء الاصطناعي لـ ${productName}. يمكنك سؤالي عن أي شيء يتعلق به!`
      };
      setMessages([{ sender: 'bot', text: greetings[language] || greetings.en }]);
    }
  }, [language, productName]);

  useEffect(() => {
    let timer;
    if (isRecording) {
      timer = setInterval(() => setRecordingTime((prev) => prev + 1), 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(timer);
  }, [isRecording]);

  const formatDuration = (seconds) => {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${secs}`;
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  // Handle standard text chat
  const handleSend = async (e) => {
    e?.preventDefault();
    if (!input.trim() || loading || isRecording) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/chat/`, {
        product_id: productId,
        question: userMessage,
        language: language
      });
      setMessages(prev => [...prev, { sender: 'bot', text: response.data.answer }]);
    } catch (error) {
      const errorMsg = language === 'ml' ? 'ക്ഷമിക്കണം, എനിക്ക് ഇപ്പോൾ കണക്ട് ചെയ്യാൻ കഴിയുന്നില്ല.' : 'Sorry, I cannot connect right now.';
      setMessages(prev => [...prev, { sender: 'bot', text: errorMsg }]);
    } finally {
      setLoading(false);
    }
  };

  // Handle Voice Recording Logic
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await handleVoiceSubmit(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone access denied or unavailable", err);
      alert("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const playVoiceResponse = async (audioBase64) => {
    try {
      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const audioBlob = new Blob([bytes], { type: 'audio/mpeg' });
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = audioRef.current;

      if (!audio) {
        console.warn('Audio element is not available for playback.');
        return false;
      }

      audio.src = audioUrl;
      audio.preload = 'auto';
      audio.playsInline = true;
      audio.muted = false;
      audio.autoplay = true;
      audio.setAttribute('playsinline', '');

      const cleanupAudioUrl = () => {
        URL.revokeObjectURL(audioUrl);
        setPendingAudioUrl('');
        setAudioPlaybackError(false);
      };

      audio.onended = cleanupAudioUrl;
      audio.onerror = () => {
        setPendingAudioUrl(audioUrl);
        setAudioPlaybackError(true);
      };

      setPendingAudioUrl('');
      setAudioPlaybackError(false);
      await audio.play();
      return true;
    } catch (err) {
      console.warn('Voice playback failed:', err);
      setAudioPlaybackError(true);
      return false;
    }
  };

  const handleVoiceSubmit = async (audioBlob) => {
    setLoading(true);
    
    const formData = new FormData();
    formData.append('product_id', productId);
    formData.append('audio', audioBlob, 'record.webm');
    formData.append('language', language);

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/chat/voice/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const { question, answer, audio_base64 } = response.data;
      
      setMessages(prev => [
        ...prev, 
        { sender: 'user', text: question },
        { sender: 'bot', text: answer }
      ]);

      if (audio_base64) {
        const played = await playVoiceResponse(audio_base64);
        if (!played && audioRef.current) {
          setPendingAudioUrl(audioRef.current.src);
        }
      }

    } catch (error) {
      console.error(error);
      const errorMsg = language === 'ml' ? 'ക്ഷമിക്കണം, വോയ്‌സ് സംഭാഷണം പരാജയപ്പെട്ടു.' : 'Sorry, voice chat failed.';
      setMessages(prev => [...prev, { sender: 'bot', text: errorMsg }]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button className="chat-fab zoom-in" onClick={() => setIsOpen(true)}>
        <MessageCircle size={24} />
      </button>
    );
  }

  return (
    <div className="chat-wrapper slide-up">
      <div className="chat-header">
        <div className="chat-title">
          <Bot size={20} className="mr-2" />
          <span>{language === 'ml' ? 'പ്രൊഡക്റ്റ് അസിസ്റ്റന്റ്' : 'Product Assistant'}</span>
        </div>
        <div className="header-actions">
          <select 
            className="language-select" 
            value={language} 
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="ml">മലയാളം</option>
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
          <button className="close-btn" onClick={() => setIsOpen(false)}>×</button>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message-row ${msg.sender}`}>
            <div className={`message-bubble ${msg.sender}`}>
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="message-row bot">
            <div className="message-bubble bot typing-indicator">
              <span></span><span></span><span></span>
            </div>
          </div>
        )}
        {pendingAudioUrl && (
          <div className="message-row bot audio-fallback-row">
            <div className="message-bubble bot audio-fallback-bubble">
              <button
                type="button"
                className="audio-playback-button"
                onClick={async () => {
                  try {
                    await audioRef.current?.play();
                    setPendingAudioUrl('');
                    setAudioPlaybackError(false);
                  } catch (err) {
                    console.warn('Manual audio playback failed:', err);
                  }
                }}
              >
                {language === 'ml' ? 'വോയ്സ് വീണ്ടും പ്ലേ ചെയ്യൂ' : 'Play voice response'}
              </button>
            </div>
          </div>
        )}
        <audio ref={audioRef} style={{ display: 'none' }} playsInline />
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-area" onSubmit={handleSend}>
        <div className="chat-input-row">
          {isRecording ? (
            <button type="button" className="record-control" onClick={stopRecording}>
              <span className="record-dot" />
              <span>{language === 'ml' ? 'റിക്കോർഡിങ്' : 'Recording'}</span>
              <strong>{formatDuration(recordingTime)}</strong>
              <Square size={14} />
            </button>
          ) : (
            <button type="button" className="mic-btn" onClick={startRecording} disabled={loading || input.trim().length > 0}>
              <Mic size={18} />
            </button>
          )}

          <input
            type="text"
            className="chat-input"
            placeholder={
              isRecording 
                ? (language === 'ml' ? "ശ്രദ്ധിക്കുന്നു..." : "Listening...") 
                : (language === 'ml' ? "ഒരു ചോദ്യം ചോദിക്കൂ..." : "Ask a question...")
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isRecording || loading}
          />

          <button type="submit" className="send-btn" disabled={loading || isRecording || !input.trim()}>
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatBox;
