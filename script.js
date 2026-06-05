/* ==========================================================================
   INSTAGLIDE INTERACTIVE JAVASCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Elements Selection
  const downloadForm = document.getElementById('download-form');
  const instagramUrlInput = document.getElementById('instagram-url');
  const btnDownload = document.getElementById('btn-download');
  
  const loader = document.getElementById('loader');
  const resultContainer = document.getElementById('result-container');
  const outputVideo = document.getElementById('output-video');
  const videoSource = document.getElementById('video-source');
  const videoTitle = document.getElementById('video-title');
  const btnDirectDownload = document.getElementById('btn-direct-download');
  const btnCopyLink = document.getElementById('btn-copy-link');
  const btnReset = document.getElementById('btn-reset');
  
  const errorBanner = document.getElementById('error-banner');
  const errorText = document.getElementById('error-text');
  
  const historyPanel = document.getElementById('history-panel');
  const historyList = document.getElementById('history-list');
  const btnClearHistory = document.getElementById('btn-clear-history');

  // Load and Render History on init
  renderHistory();

  // Form Submission
  downloadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = instagramUrlInput.value.trim();

    // Reset UI States
    hideError();
    resultContainer.style.display = 'none';

    // Simple URL validation
    if (!url || !url.includes('instagram.com')) {
      showError('Please enter a valid Instagram URL (e.g. instagram.com/reel/...)');
      return;
    }

    // Show loading state
    setLoading(true);

    try {
      const response = await fetch(`/download/instagram?url=${encodeURIComponent(url)}`);
      const data = await response.json();

      if (response.ok && data.status && data.result) {
        const result = data.result;
        
        // Show success and populate details
        setLoading(false);
        displayResult(result.title, result.videoUrl);
        
        // Save to local history
        saveToHistory(result.title, result.videoUrl, url);
      } else {
        setLoading(false);
        showError(data.error || 'Failed to retrieve Instagram media. The link might be private or invalid.');
      }
    } catch (err) {
      setLoading(false);
      showError('Unable to connect to the downloader API. Please try again later.');
      console.error(err);
    }
  });

  // Reset Button
  btnReset.addEventListener('click', () => {
    instagramUrlInput.value = '';
    resultContainer.style.display = 'none';
    outputVideo.pause();
    videoSource.src = '';
    outputVideo.load();
    hideError();
  });

  // Copy Link Button
  btnCopyLink.addEventListener('click', () => {
    const videoUrl = btnDirectDownload.href;
    if (!videoUrl) return;

    navigator.clipboard.writeText(videoUrl).then(() => {
      // Success feedback animation
      const originalText = btnCopyLink.innerHTML;
      btnCopyLink.innerHTML = `<i data-lucide="check"></i><span>Copied!</span>`;
      lucide.createIcons();
      btnCopyLink.style.borderColor = '#10B981';
      btnCopyLink.style.color = '#10B981';
      
      setTimeout(() => {
        btnCopyLink.innerHTML = originalText;
        lucide.createIcons();
        btnCopyLink.style.borderColor = '';
        btnCopyLink.style.color = '';
      }, 2000);
    }).catch(err => {
      console.error('Could not copy link: ', err);
    });
  });

  // Clear History Button
  btnClearHistory.addEventListener('click', () => {
    localStorage.removeItem('instaglide_history');
    renderHistory();
  });

  // Helper: Display Results
  function displayResult(title, videoUrl) {
    videoTitle.textContent = title || 'Instagram Video';
    
    // Set video sources
    videoSource.src = videoUrl;
    btnDirectDownload.href = videoUrl;
    
    // Force reload player
    outputVideo.load();
    
    // Reveal container
    resultContainer.style.display = 'block';
    
    // Auto scroll smoothly to results
    resultContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Helper: Set Loading state UI
  function setLoading(isLoading) {
    if (isLoading) {
      loader.style.display = 'flex';
      btnDownload.disabled = true;
      btnDownload.style.opacity = '0.6';
    } else {
      loader.style.display = 'none';
      btnDownload.disabled = false;
      btnDownload.style.opacity = '1';
    }
  }

  // Helper: Errors
  function showError(message) {
    errorText.textContent = message;
    errorBanner.style.display = 'flex';
    errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideError() {
    errorBanner.style.display = 'none';
  }

  // Helper: Local History persistence
  function saveToHistory(title, videoUrl, originalUrl) {
    let history = JSON.parse(localStorage.getItem('instaglide_history')) || [];
    
    // Filter duplicates
    history = history.filter(item => item.originalUrl !== originalUrl);

    // Add new to front
    history.unshift({
      title: title || 'Instagram Video',
      videoUrl: videoUrl,
      originalUrl: originalUrl,
      timestamp: new Date().toLocaleDateString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'})
    });

    // Cap history length at 6 items
    if (history.length > 6) {
      history.pop();
    }

    localStorage.setItem('instaglide_history', JSON.stringify(history));
    renderHistory();
  }

  function renderHistory() {
    const history = JSON.parse(localStorage.getItem('instaglide_history')) || [];
    
    if (history.length === 0) {
      historyPanel.style.display = 'none';
      historyList.innerHTML = '';
      return;
    }

    historyPanel.style.display = 'block';
    historyList.innerHTML = '';

    history.forEach((item, index) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'history-item';
      itemEl.style.animationDelay = `${index * 0.08}s`; // Stagger animation

      itemEl.innerHTML = `
        <div class="history-info">
          <div class="history-video-icon">
            <i data-lucide="video" style="width: 18px; height: 18px;"></i>
          </div>
          <div class="history-text">
            <h4 class="history-title">${escapeHTML(item.title)}</h4>
            <span class="history-date">${item.timestamp}</span>
          </div>
        </div>
        <a class="history-dl-btn" href="${item.videoUrl}" target="_blank" download title="Download Video">
          <i data-lucide="download" style="width: 16px; height: 16px;"></i>
        </a>
      `;

      // Clicking history item header loads it back into player
      itemEl.querySelector('.history-info').addEventListener('click', () => {
        instagramUrlInput.value = item.originalUrl;
        displayResult(item.title, item.videoUrl);
      });

      historyList.appendChild(itemEl);
    });

    // Re-initialize dynamic icons
    if (window.lucide) {
      lucide.createIcons();
    }
  }

  // Helper: Escape HTML strings to avoid XSS
  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }
});
