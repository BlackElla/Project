// content.js
// Prevent adding multiple listeners if injected multiple times
if (!window.phishingDetectorInjected) {
  window.phishingDetectorInjected = true;
  const extAPI = globalThis.browser || chrome;

  extAPI.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "showResult") {
      showPopup(request.prediction, request.url);
    }
    return true;
  });

  function showPopup(prediction, url) {
    // Remove existing popup if any
    const existing = document.getElementById('phishing-detector-popup-wrapper');
    if (existing) {
      existing.remove();
    }

    const isLegit = prediction === "legitimate";
    
    // Create wrapper
    const wrapper = document.createElement('div');
    wrapper.id = 'phishing-detector-popup-wrapper';
    
    const popupClasses = isLegit ? 'pdd-legit' : 'pdd-phishing';
    const icon = isLegit ? '✅' : '⚠️';
    const text = isLegit ? 'Legitimate' : 'Phishing';
    const desc = isLegit ? 'This website appears safe.' : 'Warning: Suspected phishing!';

    wrapper.innerHTML = `
      <div class="pdd-popup ${popupClasses}">
        <div class="pdd-content">
          <div class="pdd-icon">${icon}</div>
          <div class="pdd-info">
            <div class="pdd-title">${text}</div>
            <div class="pdd-desc">${desc}</div>
          </div>
          <button class="pdd-close" id="pdd-close-btn">✖</button>
        </div>
      </div>
    `;

    document.body.appendChild(wrapper);

    // Add close listener
    document.getElementById('pdd-close-btn').addEventListener('click', () => {
      wrapper.remove();
    });

    // Optionally auto-hide legit sites after 5 seconds to not be intrusive
    if (isLegit) {
      setTimeout(() => {
        if (document.getElementById('phishing-detector-popup-wrapper')) {
           wrapper.style.opacity = '0';
           setTimeout(() => wrapper.remove(), 500);
        }
      }, 5000);
    }
  }
}
