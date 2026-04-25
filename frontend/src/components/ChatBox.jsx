import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Bot, MessageCircle, Mic, Square } from 'lucide-react';
import './ChatBox.css';

const ChatBox = ({ productId, productName }) => {
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: `ഹായ്! ഞാൻ ${productName}-ന്റെ AI അസിസ്റ്റന്റാണ്. ഇതിനെക്കുറിച്ച് എന്ത് വേണമെങ്കിലും നിങ്ങൾക്ക് എന്നോട് ചോദിക്കാം!`,
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState('ml');
  
  // Voice states
  const [isRecording, setIsRecording] = useState(false);
  
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  // Handle language change - update initial message if it's the only one
  useEffect(() => {
    if (messages.length === 1 && messages[0].sender === 'bot') {
      const greeting = language === 'ml' 
        ? `ഹായ്! ഞാൻ ${productName}-ന്റെ AI അസിസ്റ്റന്റാണ്. ഇതിനെക്കുറിച്ച് എന്ത് വേണമെങ്കിലും നിങ്ങൾക്ക് എന്നോട് ചോദിക്കാം!`
        : `Hi! I'm the AI assistant for ${productName}. You can ask me anything about it!`;
      setMessages([{ sender: 'bot', text: greeting }]);
    }
  }, [language, productName]);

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
      const types = ['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav'];
      const supportedType = types.find(type => MediaRecorder.isTypeSupported(type)) || 'audio/webm';
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType: supportedType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: supportedType });
        await handleVoiceSubmit(audioBlob, supportedType);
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

  const handleVoiceSubmit = async (audioBlob, mimeType) => {
    setLoading(true);
    
    const formData = new FormData();
    formData.append('product_id', productId);
    
    // Determine extension based on mimeType
    const extension = mimeType.split('/')[1].split(';')[0];
    formData.append('audio', audioBlob, `record.${extension}`);
    formData.append('language', language);

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/chat/voice/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Alternative: Append to formData directly
      // formData.append('language', language);
      
      const { question, answer, audio_base64 } = response.data;
      
      // Append user transcription and bot answer
      setMessages(prev => [
        ...prev, 
        { sender: 'user', text: question },
        { sender: 'bot', text: answer }
      ]);
      
      // Play Audio automatically
      if (audio_base64) {
        const audio = new Audio(`data:audio/mp3;base64,${audio_base64}`);
        audio.playbackRate = 1.15; // Increased speed for natural flow
        audio.play();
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
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-area" onSubmit={handleSend} style={{ alignItems: 'center' }}>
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
        
        {isRecording ? (
          <button type="button" className="mic-btn recording" onClick={stopRecording}>
            <Square size={16} fill="white" />
          </button>
        ) : (
          <button type="button" className="mic-btn" onClick={startRecording} disabled={loading || input.trim().length > 0}>
            <Mic size={18} />
          </button>
        )}

        <button type="submit" className="send-btn" disabled={loading || isRecording || !input.trim()}>
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

export default ChatBox;
