/**
 * ולידציה של URLs למצלמות חיות
 */

/**
 * רשימה לבנה של דומיינים מותרים ל-YouTube
 */
const YOUTUBE_ALLOWED_DOMAINS = [
  'youtube.com',
  'www.youtube.com', 
  'youtube-nocookie.com',
  'www.youtube-nocookie.com'
];

/**
 * בדיקה אם URL הוא YouTube embed תקין
 */
function isValidYouTubeUrl(url) {
  try {
    const urlObj = new URL(url);
    
    // בדיקת דומיין מותר
    if (!YOUTUBE_ALLOWED_DOMAINS.includes(urlObj.hostname)) {
      return { valid: false, error: 'YouTube domain not allowed. Use youtube.com/embed/ or youtube-nocookie.com/embed/' };
    }
    
    // בדיקה שהנתיב מתחיל ב-/embed/
    if (!urlObj.pathname.startsWith('/embed/')) {
      return { valid: false, error: 'YouTube URL must use /embed/ format' };
    }
    
    // בדיקה שיש video ID (לפחות 11 תווים אחרי /embed/)
    const videoId = urlObj.pathname.substring(7); // מסיר את '/embed/'
    if (!videoId || videoId.length < 11) {
      return { valid: false, error: 'Invalid YouTube video ID' };
    }
    
    // בדיקה שהפרוטוקול הוא HTTPS
    if (urlObj.protocol !== 'https:') {
      return { valid: false, error: 'YouTube URLs must use HTTPS' };
    }
    
    return { valid: true };
  } catch (error) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

/**
 * בדיקה כללית של streamUrl
 */
function validateStreamUrl(url, provider = 'custom') {
  if (!url || typeof url !== 'string' || url.trim().length === 0) {
    return { valid: false, error: 'streamUrl is required' };
  }
  
  const trimmedUrl = url.trim();
  
  // בדיקה בסיסית של URL
  try {
    const urlObj = new URL(trimmedUrl);
    
    // בדיקה שהפרוטוקול הוא HTTP או HTTPS
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { valid: false, error: 'URL must use HTTP or HTTPS protocol' };
    }
  } catch (error) {
    return { valid: false, error: 'Invalid URL format' };
  }
  
  // ולידציה ספציפית לפי provider
  switch (provider) {
    case 'youtube':
      return isValidYouTubeUrl(trimmedUrl);
      
    case 'vimeo':
      // ולידציה בסיסית ל-Vimeo
      if (!trimmedUrl.includes('vimeo.com')) {
        return { valid: false, error: 'Vimeo URLs must contain vimeo.com' };
      }
      return { valid: true };
      
    case 'custom':
    case 'other':
    default:
      // ולידציה בסיסית בלבד
      return { valid: true };
  }
}

/**
 * המרת YouTube URL רגיל ל-embed
 */
function convertYouTubeToEmbed(url) {
  try {
    const urlObj = new URL(url);
    
    // אם זה כבר embed URL, החזר כמו שהוא
    if (urlObj.pathname.startsWith('/embed/')) {
      return url;
    }
    
    // המרה מ-watch?v= ל-embed
    if (urlObj.pathname === '/watch' && urlObj.searchParams.has('v')) {
      const videoId = urlObj.searchParams.get('v');
      return `https://www.youtube-nocookie.com/embed/${videoId}`;
    }
    
    // המרה מ-short URL (youtu.be)
    if (urlObj.hostname === 'youtu.be') {
      const videoId = urlObj.pathname.substring(1); // מסיר את ה-'/'
      return `https://www.youtube-nocookie.com/embed/${videoId}`;
    }
    
    return url; // החזר כמו שהוא אם לא מזוהה
  } catch (error) {
    return url;
  }
}

/**
 * אימות שדות LiveCam
 */
function validateLiveCamData(data) {
  const errors = [];
  const cleanData = {};
  
  // beachId
  if (!data.beachId) {
    errors.push('beachId is required');
  } else {
    cleanData.beachId = data.beachId;
  }
  
  // provider
  const validProviders = ['youtube', 'vimeo', 'custom', 'other'];
  const provider = data.provider || 'custom';
  if (!validProviders.includes(provider)) {
    errors.push(`Invalid provider. Must be one of: ${validProviders.join(', ')}`);
  } else {
    cleanData.provider = provider;
  }
  
  // streamUrl
  if (!data.streamUrl) {
    errors.push('streamUrl is required');
  } else {
    let streamUrl = data.streamUrl.trim();
    
    // המרה אוטומטית ל-YouTube embed אם נדרש
    if (provider === 'youtube') {
      streamUrl = convertYouTubeToEmbed(streamUrl);
    }
    
    const urlValidation = validateStreamUrl(streamUrl, provider);
    if (!urlValidation.valid) {
      errors.push(`streamUrl: ${urlValidation.error}`);
    } else {
      cleanData.streamUrl = streamUrl;
    }
  }
  
  // title (אופציונלי)
  if (data.title !== undefined) {
    if (typeof data.title === 'string' && data.title.trim().length > 0) {
      if (data.title.trim().length > 100) {
        errors.push('title must be 100 characters or less');
      } else {
        cleanData.title = data.title.trim();
      }
    }
  }
  
  // description (אופציונלי)
  if (data.description !== undefined) {
    if (typeof data.description === 'string' && data.description.trim().length > 0) {
      if (data.description.trim().length > 500) {
        errors.push('description must be 500 characters or less');
      } else {
        cleanData.description = data.description.trim();
      }
    }
  }
  
  // isActive
  if (data.isActive !== undefined) {
    cleanData.isActive = Boolean(data.isActive);
  }
  
  return {
    valid: errors.length === 0,
    errors,
    data: cleanData
  };
}

module.exports = {
  validateStreamUrl,
  isValidYouTubeUrl,
  convertYouTubeToEmbed,
  validateLiveCamData,
  YOUTUBE_ALLOWED_DOMAINS
};
