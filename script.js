document.addEventListener('DOMContentLoaded', () => {
    const nameInput = document.getElementById('nameInput');
    const translateBtn = document.getElementById('translateBtn');
    const resultsGrid = document.getElementById('resultsGrid');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const errorMsg = document.getElementById('errorMsg');

    const languages = [
        { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
        { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
        { code: 'ko', name: 'Korean', flag: '🇰🇷' },
        { code: 'zh-CN', name: 'Chinese', flag: '🇨🇳' },
        { code: 'ru', name: 'Russian', flag: '🇷🇺' },
        { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
        { code: 'el', name: 'Greek', flag: '🇬🇷' },
        { code: 'he', name: 'Hebrew', flag: '🇮🇱' },
        { code: 'th', name: 'Thai', flag: '🇹🇭' },
        { code: 'es', name: 'Spanish', flag: '🇪🇸' },
        { code: 'fr', name: 'French', flag: '🇫🇷' },
        { code: 'de', name: 'German', flag: '🇩🇪' }
    ];

    translateBtn.addEventListener('click', handleTranslation);
    nameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleTranslation();
        }
    });

    async function handleTranslation() {
        const name = nameInput.value.trim();

        if (!name) {
            showError('Please enter a valid name.');
            return;
        }

        if (name.length > 50) {
            showError('Name is too long. Please enter a shorter name.');
            return;
        }

        hideError();
        resultsGrid.innerHTML = '';
        loadingIndicator.classList.add('active');
        translateBtn.disabled = true;

        try {
            // Fetch translations sequentially with a small delay to prevent 429 Too Many Requests
            const results = [];
            for (let i = 0; i < languages.length; i++) {
                const lang = languages[i];
                const res = await translateName(name, lang.code);
                results.push(res);

                // Add a small 100ms delay between fetches
                if (i < languages.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
            }

            loadingIndicator.classList.remove('active');

            // Render results with stagger effect
            results.forEach((translatedText, index) => {
                const lang = languages[index];
                renderResultCard(lang, translatedText, index);
            });

        } catch (error) {
            console.error('Translation error:', error);
            loadingIndicator.classList.remove('active');
            showError('An error occurred while translating. Please try again.');
        } finally {
            translateBtn.disabled = false;
        }
    }

    async function translateName(text, targetLang) {
        try {
            // Primary: Google Translate (gtx)
            let url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
            let response = await fetch(url);
            if (response.ok) {
                let data = await response.json();
                if (data && data[0] && data[0][0] && data[0][0][0]) {
                    return data[0][0][0];
                }
            }

            // Fallback 1: Google Translate (dict-chrome-ex)
            url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
            response = await fetch(url);
            if (response.ok) {
                let data = await response.json();
                if (data && data[0] && data[0][0] && data[0][0][0]) {
                    return data[0][0][0];
                }
            }

            // Fallback 2: MyMemory API
            url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${targetLang}`;
            response = await fetch(url);
            if (response.ok) {
                let data = await response.json();
                if (data && data.responseData && data.responseData.translatedText) {
                    return data.responseData.translatedText;
                }
            }

            return text; // Fallback to original text if all fail
        } catch (e) {
            console.warn(`Translation failed for ${targetLang}`, e);
            return text; // Fallback on error
        }
    }

    function renderResultCard(lang, translatedText, index) {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.style.transitionDelay = `${index * 50}ms`;

        card.innerHTML = `
            <div class="card-header">
                <div class="lang-info">
                    <span class="flag">${lang.flag}</span>
                    <span class="lang-name">${lang.name}</span>
                </div>
                <button class="copy-btn" title="Copy to clipboard">
                    <i class="fa-regular fa-copy"></i>
                </button>
            </div>
            <div class="translated-text">${translatedText}</div>
        `;

        const copyBtn = card.querySelector('.copy-btn');
        copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(translatedText).then(() => {
                const icon = copyBtn.querySelector('i');
                icon.className = 'fa-solid fa-check';
                icon.style.color = '#10b981';
                setTimeout(() => {
                    icon.className = 'fa-regular fa-copy';
                    icon.style.color = '';
                }, 2000);
            });
        });

        resultsGrid.appendChild(card);

        // Trigger reflow to ensure transition works
        setTimeout(() => {
            card.classList.add('show');
        }, 10);
    }

    function showError(message) {
        errorMsg.textContent = message;
        errorMsg.classList.add('visible');
    }

    function hideError() {
        errorMsg.classList.remove('visible');
    }
});
