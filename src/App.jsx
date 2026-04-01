import { useState } from 'react';
import './App.css';

function App() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [error, setError] = useState(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setLoading(true);
    setError(null);
    
    // Clear previous image when starting a new generation
    if (image) {
      URL.revokeObjectURL(image);
      setImage(null);
    }

    try {
      // SECURITY NOTE: API key should not be exposed in client side code!
      // - Use a .env file for local development.
      // - Use environment variables in Netlify/Vercel settings for deployment.
      const apiKey = import.meta.env.VITE_HF_API_KEY;
      if (!apiKey) {
        throw new Error('API Key missing. Please make sure VITE_HF_API_KEY is set in your .env file.');
      }

      const response = await fetch(
        'https://router.huggingface.co/hf-inference/models/stabilityai/stable-diffusion-xl-base-1.0',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: prompt }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to generate image (Status: ${response.status})`);
      }

      const blob = await response.blob();
      const imageUrl = URL.createObjectURL(blob);
      setImage(imageUrl);
    } catch (err) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred while generating the image.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    // Submit on Enter key
    if (e.key === 'Enter') {
      handleGenerate();
    }
  };

  const handleDownload = () => {
    if (image) {
      const a = document.createElement('a');
      a.href = image;
      a.download = `generated-${prompt.replace(/[^a-z0-9]/gi, '_').substring(0, 30)}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="app-container">
      <div className="card">
        <h1 className="title">AI Image Generator</h1>
        
        <div className="input-group">
          <input
            type="text"
            className="prompt-input"
            placeholder="Describe the image you want to see..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />
          <button
            className="generate-btn"
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            title={!prompt.trim() ? "Enter a prompt first" : "Generate Image"}
          >
            {loading ? (
              <span className="loading-text">
                <div className="spinner"></div>
                Generating
              </span>
            ) : (
              'Generate'
            )}
          </button>
        </div>

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        <div className="image-container">
          {loading && !image ? (
            <div className="placeholder-text">
              <div className="bouncing-dots">
                <span></span><span></span><span></span>
              </div>
              <p>Magic is happening...</p>
            </div>
          ) : image ? (
            <>
              <img src={image} alt={prompt} className="generated-image" />
              <div className="controls-overlay">
                <button className="download-btn" onClick={handleDownload}>
                  Download Image
                </button>
              </div>
            </>
          ) : (
            <div className="placeholder-text">
              Your stunning masterpiece will appear here
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
