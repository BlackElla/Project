const extAPI = globalThis.browser || chrome;

if (typeof importScripts === 'function') {
  try {
    importScripts('rf_model.js');
  } catch (e) {
    console.error("importScripts error:", e);
  }
}

// Listen for when a tab finishes loading
extAPI.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && tab.url.startsWith('http')) {
    checkUrl(tab.url, tabId);
  }
});

function entropy(str) {
  if (!str) return 0.0;
  let freq = {};
  for (let i = 0; i < str.length; i++) {
    freq[str[i]] = (freq[str[i]] || 0) + 1;
  }
  let ent = 0;
  for (let char in freq) {
    let p = freq[char] / str.length;
    ent -= p * Math.log2(p);
  }
  return ent;
}

function extractFeatures(urlStr) {
  let urlObj;
  try {
    urlObj = new URL(urlStr);
  } catch(e) {
    try { urlObj = new URL("http://" + urlStr); } 
    catch(e2) { return Array(20).fill(0); }
  }
  
  const hostname = urlObj.hostname || "";
  let pathname = urlObj.pathname || "";
  
  if (pathname === '/') {
      pathname = '';
  }
  
  const hostname_length = hostname.length;
  const path_length = pathname.length;
  const url_length = urlStr.length;
  
  const num_dots = (hostname.match(/\./g) || []).length;
  const num_hyphens = (hostname.match(/\-/g) || []).length;
  const has_at_symbol = urlStr.includes('@') ? 1 : 0;
  const has_double_slash = pathname.includes('//') ? 1 : 0;
  const num_digits = (hostname.match(/\d/g) || []).length;
  const has_ip = hostname.match(/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/) ? 1 : 0;
  
  const lowerUrl = urlStr.toLowerCase();
  const sensitiveWords = ["login", "secure", "account", "verify", "bank", "update", "admin", "confirm"];
  const has_sensitive = sensitiveWords.some(w => lowerUrl.includes(w)) ? 1 : 0;
  
  const lowerHost = hostname.toLowerCase();
  const shorteners = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "ow.ly", "buff.ly", "is.cc", "goo.to"];
  const has_shortener = shorteners.some(s => lowerHost.includes(s)) ? 1 : 0;
  
  const is_https = lowerUrl.startsWith("https://") ? 1 : 0;
  const num_special_chars = (urlStr.match(/[=?_&%]/g) || []).length;
  const num_subdomains = Math.max(0, (hostname.match(/\./g) || []).length - 1);

  const host_entropy = entropy(hostname);
  const path_entropy = entropy(pathname);
  const has_port = urlObj.port ? 1 : 0;
  const suspicious_tlds = ['.xyz', '.top', '.club', '.online', '.site', '.vip'];
  const suspicious_tld = suspicious_tlds.some(tld => hostname.endsWith(tld)) ? 1 : 0;
  const num_digits_path = (pathname.match(/\d/g) || []).length;
  const num_letters_host = (hostname.match(/[a-zA-Z]/g) || []).length;

  return [
    hostname_length, path_length, url_length, num_dots, num_hyphens, has_at_symbol, 
    has_double_slash, num_digits, has_ip, has_sensitive, has_shortener, is_https, 
    num_special_chars, num_subdomains, host_entropy, path_entropy, has_port, 
    suspicious_tld, num_digits_path, num_letters_host
  ];
}


async function checkUrl(url, tabId) {
  try {
    const features = extractFeatures(url);
    // score() is loaded globally via rf_model.js
    // m2cgen generates an array of scores per class (e.g. [phishingScore, legitScore])
    const scores = score(features);
    
    // Class 1 (legit) is index 1.
    const prediction = scores[1] > scores[0] ? "legitimate" : "phishing";

    // Inject content.js if needed
    extAPI.scripting.executeScript({
      target: { tabId: tabId },
      files: ['content.js']
    }, () => {
      if (extAPI.runtime.lastError) {
        console.log("Could not inject script:", extAPI.runtime.lastError.message);
        return;
      }
      // Send message
      extAPI.tabs.sendMessage(tabId, {
        action: "showResult",
        prediction: prediction,
        url: url
      }).catch(e => console.log("Could not send message to tab", e));
    });
  } catch (error) {
    console.error("Error analyzing URL locally:", error);
  }
}
