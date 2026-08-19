/**
 * YouTube Video Summarizer - Frontend
 * Server-side caching integration with n8n workflow
 */

const N8N_WEBHOOK_URL = 'http://localhost:5678/webhook/summarize-yt';

// DOM Elements
const form = document.getElementById('summarizerForm');
const youtubeUrlInput = document.getElementById('youtubeUrl');
const summaryStyleRadios = document.querySelectorAll('input[name="summaryStyle"]');
const generateBtn = document.getElementById('generateBtn');
const statusSection = document.getElementById('statusSection');
const statusText = document.getElementById('statusText');
const cacheSection = document.getElementById('cacheSection');
const cacheLabel = document.getElementById('cacheLabel');
const cacheIcon = document.getElementById('cacheIcon');
const cacheTime = document.getElementById('cacheTime');
const outputSection = document.getElementById('outputSection');
const summaryOutput = document.getElementById('summaryOutput');
const copyBtn = document.getElementById('copyBtn');
const newSummaryBtn = document.getElementById('newSummaryBtn');
const errorSection = document.getElementById('errorSection');
const errorMessage = document.getElementById('errorMessage');
const dismissErrorBtn = document.getElementById('dismissErrorBtn');

/**
 * Extract YouTube video ID from URL
 */
function extractVideoId(url) {
    const videoIdRegex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(videoIdRegex);
    return match ? match[1] : null;
}

/**
 * Validate YouTube URL
 */
function isValidYouTubeUrl(url) {
    return /^https?:\/\/(www\.)?youtube\.com\/watch\?v=[a-zA-Z0-9_-]{11}|https?:\/\/youtu\.be\/[a-zA-Z0-9_-]{11}/.test(url.trim());
}

/**
 * Clear all UI sections
 */
function clearUI() {
    statusSection.style.display = 'none';
    outputSection.style.display = 'none';
    cacheSection.style.display = 'none';
    errorSection.style.display = 'none';
}

/**
 * Show status message
 */
function showStatus(message) {
    clearUI();
    statusText.textContent = message;
    statusSection.style.display = 'block';
}

/**
 * Show error message
 */
function showError(message) {
    clearUI();
    errorMessage.textContent = message;
    errorSection.style.display = 'block';
    errorSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Display summary with cache badge
 */
function displaySummary(data) {
    clearUI();
    summaryOutput.textContent = data.summary;
    outputSection.style.display = 'block';
    
    // Show cache badge
    cacheSection.style.display = 'block';
    const badge = document.querySelector('.cache-badge');
    
    if (data.fromCache) {
        cacheLabel.innerHTML = `<strong>💾 Cached Result</strong>`;
        badge.classList.remove('fresh');
        badge.classList.add('cached');
        
        const cachedDate = new Date(data.cachedAt);
        const now = new Date();
        const diff = now - cachedDate;
        
        let timeStr = '';
        if (diff < 60000) {
            timeStr = 'just now';
        } else if (diff < 3600000) {
            const mins = Math.floor(diff / 60000);
            timeStr = `${mins}m ago`;
        } else if (diff < 86400000) {
            const hours = Math.floor(diff / 3600000);
            timeStr = `${hours}h ago`;
        } else {
            const days = Math.floor(diff / 86400000);
            timeStr = `${days}d ago`;
        }
        
        cacheTime.textContent = `(${timeStr})`;
    } else {
        cacheLabel.innerHTML = `<strong>✨ Fresh AI Generation</strong>`;
        badge.classList.remove('cached');
        badge.classList.add('fresh');
        cacheTime.textContent = '(just now)';
    }
    
    outputSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * Set button loading state
 */
function setButtonLoading(isLoading) {
    if (isLoading) {
        generateBtn.disabled = true;
        generateBtn.classList.add('loading');
        generateBtn.innerHTML = '<span class="spinner"></span><span class="btn-text">Processing...</span>';
    } else {
        generateBtn.disabled = false;
        generateBtn.classList.remove('loading');
        generateBtn.innerHTML = '<span class="btn-icon">✨</span><span class="btn-text">Generate Summary</span>';
    }
}

/**
 * Get selected summary style
 */
function getSelectedStyle() {
    const checked = document.querySelector('input[name="summaryStyle"]:checked');
    return checked ? checked.value : 'bullet';
}

/**
 * Main function: Generate summary
 */
async function generateSummary(e) {
    e.preventDefault();
    
    const url = youtubeUrlInput.value.trim();
    const style = getSelectedStyle();
    
    // Validation
    if (!url) {
        showError('Please enter a YouTube URL');
        return;
    }
    
    if (!isValidYouTubeUrl(url)) {
        showError('Invalid YouTube URL. Please use a valid YouTube link (youtube.com/watch?v=... or youtu.be/...)');
        return;
    }
    
    const videoId = extractVideoId(url);
    if (!videoId) {
        showError('Could not extract video ID from URL');
        return;
    }
    
    // Show loading state
    showStatus('Processing your video...');
    setButtonLoading(true);
    
    try {
        const response = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                url: url,
                style: style
            })
        });
        
        if (!response.ok) {
            let errorMsg = `HTTP Error ${response.status}`;
            try {
                const errorData = await response.json();
                errorMsg = errorData.message || errorData.error || errorMsg;
            } catch {
                const text = await response.text();
                if (text) errorMsg = text;
            }
            throw new Error(errorMsg);
        }
        
        const data = await response.json();
        
        if (data.status !== 'success' || !data.summary) {
            throw new Error(data.message || 'No summary received from the server');
        }
        
        // Display summary
        displaySummary(data);
        
    } catch (error) {
        console.error('Error:', error);
        let errorMsg = error.message || 'Failed to generate summary';
        
        if (errorMsg.includes('Failed to fetch')) {
            errorMsg = 'Cannot reach n8n server. Please ensure n8n is running at http://localhost:5678';
        } else if (errorMsg.includes('401') || errorMsg.includes('403')) {
            errorMsg = 'Authentication error. Please check your Groq API key is configured in n8n.';
        }
        
        showError(`Error: ${errorMsg}`);
    } finally {
        setButtonLoading(false);
    }
}

/**
 * Copy summary to clipboard
 */
async function copySummary() {
    const text = summaryOutput.textContent;
    
    if (!text) {
        showError('No summary to copy');
        return;
    }
    
    try {
        await navigator.clipboard.writeText(text);
        
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '✅ Copied!';
        copyBtn.disabled = true;
        
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.disabled = false;
        }, 2000);
    } catch (error) {
        console.error('Copy error:', error);
        showError('Failed to copy to clipboard');
    }
}

/**
 * Reset form for new summary
 */
function startNewSummary() {
    clearUI();
    youtubeUrlInput.value = '';
    youtubeUrlInput.focus();
}

/**
 * Event Listeners
 */
form.addEventListener('submit', generateSummary);
copyBtn.addEventListener('click', copySummary);
newSummaryBtn.addEventListener('click', startNewSummary);
dismissErrorBtn.addEventListener('click', clearUI);

/**
 * Allow Enter key to submit in input
 */
youtubeUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        generateSummary(e);
    }
});

/**
 * Clear UI when user clicks URL input
 */
youtubeUrlInput.addEventListener('focus', clearUI);

/**
 * Initialize
 */
document.addEventListener('DOMContentLoaded', () => {
    clearUI();
    console.log('🎬 YouTube Summarizer initialized');
    console.log('📍 n8n endpoint:', N8N_WEBHOOK_URL);
});

/**
 * Debug utilities
 */
window.debug = {
    testConnection: async () => {
        console.log('Testing connection to n8n...');
        try {
            const response = await fetch('http://localhost:5678/healthz', {
                method: 'GET'
            });
            console.log('n8n connection status:', response.status);
            return response.ok;
        } catch (error) {
            console.error('Cannot reach n8n:', error.message);
            return false;
        }
    },
    mockSummary: () => {
        displaySummary({
            status: 'success',
            videoId: 'TEST123456',
            summary: `Key Points from the Video:

• This is a test summary
• Multiple bullet points are displayed
• The formatting is clean and easy to read
• Perfect for quick understanding

Background:
The video covered important concepts that are relevant to understanding the topic.

Main Topics:
1. Introduction to the subject matter
2. Core principles and theory
3. Practical applications
4. Real-world examples
5. Future implications

Conclusion:
This was an informative video that provided valuable insights into the topic.`,
            fromCache: false,
            style: 'bullet'
        });
    },
    getSettings: () => {
        return {
            n8nUrl: N8N_WEBHOOK_URL,
            userAgent: navigator.userAgent
        };
    }
};

console.log('💡 Debug commands available: debug.testConnection(), debug.mockSummary(), debug.getSettings()');
