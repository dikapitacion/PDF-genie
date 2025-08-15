/* eslint-disable @typescript-eslint/no-explicit-any */
// SPDX-FileCopyrightText: 2024 Google LLC
//
// SPDX-License-Identifier: Apache-2.0

"use client"; // This directive marks the component as a Client Component.

import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';

// pdf.js is expected to be loaded via a <script> tag.
// We need to declare the global object to satisfy TypeScript.
declare const pdfjsLib: any;

const App = () => {
  const [file, setFile] = useState<File | null>(null);
  const [chatHistory, setChatHistory] = useState<{ role: string; parts: { text: string }[] }[]>([]);
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pdfText, setPdfText] = useState('');
  const [isPdfJsLoaded, setIsPdfJsLoaded] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom of the chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  // Load pdf.js library dynamically
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      setIsPdfJsLoaded(true);
    };
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);


  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!isPdfJsLoaded) {
      setChatHistory([{
        role: 'model',
        parts: [{ text: 'PDF library is still loading, please wait a moment and try again.' }]
      }]);
      return;
    }

    const droppedFile = acceptedFiles[0];
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile);
      setIsLoading(true);
      setChatHistory([]); // Clear previous chat
      try {
        const reader = new FileReader();
        reader.onload = async (event) => {
          try {
            const typedArray = new Uint8Array(event.target?.result as ArrayBuffer);
            const pdf = await pdfjsLib.getDocument(typedArray).promise;
            let text = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const content = await page.getTextContent();
              text += content.items.map((item: any) => item.str).join(' ');
            }
            setPdfText(text);
            setChatHistory([{
              role: 'model',
              parts: [{
                text: `PDF "${droppedFile.name}" loaded successfully. You can now ask questions about its content.`
              }]
            }]);
          } catch (pdfError) {
             console.error("Error processing PDF:", pdfError);
             setChatHistory([{
                role: 'model',
                parts: [{ text: 'Failed to process the PDF file. It might be corrupted or in an unsupported format.' }]
             }]);
          } finally {
            setIsLoading(false);
          }
        };
        reader.readAsArrayBuffer(droppedFile);
      } catch (error) {
        console.error("Error reading file:", error);
        setChatHistory([{
          role: 'model',
          parts: [{
            text: 'Error reading the file. Please try again.'
          }]
        }]);
        setIsLoading(false);
      }
    }
  }, [isPdfJsLoaded]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
    disabled: !isPdfJsLoaded
  });

  const handleQuestionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuestion(e.target.value);
  };

  const handleAskQuestion = async () => {
    if (!question.trim() || !pdfText) return;

    const newHistory = [...chatHistory, {
      role: 'user',
      parts: [{
        text: question
      }]
    }];
    setChatHistory(newHistory);
    setQuestion('');
    setIsLoading(true);

    try {
      const promptHistory = [
        { role: "user", parts: [{ text: `Here is the content of a PDF document:\n\n${pdfText}` }]},
        { role: "model", parts: [{ text: "Great, I have the context of the PDF. Ask me anything about it."}]}
      ];

      newHistory.forEach(entry => {
        promptHistory.push({ role: entry.role, parts: [{ text: entry.parts[0].text }] });
      });


      const payload = {
        contents: promptHistory,
      };
      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }

      const result = await response.json();
      const text = result.candidates[0].content.parts[0].text;

      setChatHistory([...newHistory, {
        role: 'model',
        parts: [{
          text
        }]
      }]);
    } catch (error) {
      console.error("Error asking question:", error);
      setChatHistory([...newHistory, {
        role: 'model',
        parts: [{
          text: 'Sorry, I encountered an error trying to answer your question.'
        }]
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen flex flex-col items-center p-4 font-sans">
      <div className="w-full max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-6 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
          PDF Genie
        </h1>

        {!file ? (
          <div
            {...getRootProps()}
            className={`cursor-pointer border-4 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ${
              isDragActive ? 'border-purple-500 bg-gray-800' : 'border-gray-600 hover:border-purple-400'
            } ${!isPdfJsLoaded ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input {...getInputProps()} />
            {!isPdfJsLoaded ? (
                 <p className="text-lg">Loading PDF reader...</p>
            ) : (
              <>
                <p className="text-lg">
                  {isDragActive ? 'Drop the PDF here...' : 'Drag & drop a PDF file here, or click to select one'}
                </p>
                <p className="text-sm text-gray-400 mt-2">
                  Your document will be processed locally in your browser.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="bg-gray-800 p-6 rounded-2xl shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <p className="font-semibold text-lg">Loaded PDF: <span className="text-purple-400">{file.name}</span></p>
              <button
                onClick={() => { setFile(null); setPdfText(''); setChatHistory([]); }}
                className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg transition-colors"
              >
                Remove
              </button>
            </div>

            <div ref={chatContainerRef} className="h-96 overflow-y-auto bg-gray-900 rounded-lg p-4 mb-4 border border-gray-700">
              <div className="space-y-4">
                {chatHistory.map((entry, index) => (
                  <div key={index} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 rounded-lg max-w-[80%] whitespace-pre-wrap ${entry.role === 'user' ? 'bg-blue-900' : 'bg-gray-700'}`}>
                      <p>{entry.parts[0].text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="text"
                value={question}
                onChange={handleQuestionChange}
                onKeyPress={(e) => e.key === 'Enter' && handleAskQuestion()}
                placeholder="Ask a question about the PDF..."
                className="flex-grow bg-gray-700 text-white rounded-l-lg p-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                disabled={isLoading}
              />
              <button
                onClick={handleAskQuestion}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-r-lg transition-colors disabled:bg-gray-500"
                disabled={isLoading || !question.trim()}
              >
                {isLoading ? 'Thinking...' : 'Ask'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
