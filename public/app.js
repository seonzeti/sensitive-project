document.addEventListener('DOMContentLoaded', () => {
    const textInput = document.getElementById('text-input');
    const analyzeBtn = document.getElementById('analyze-btn');
    const loadingArea = document.getElementById('loading-area');
    const errorBox = document.getElementById('error-box');
    const errorMessage = document.getElementById('error-message');
    const resultCard = document.getElementById('result-card');
    
    const sentimentValue = document.getElementById('sentiment-value');
    const confidenceBar = document.getElementById('confidence-bar');
    const confidenceValue = document.getElementById('confidence-value');
    const reasonText = document.getElementById('reason-text');

    const sentimentMap = {
        'positive': '긍정',
        'negative': '부정',
        'neutral': '중립'
    };

    analyzeBtn.addEventListener('click', async () => {
        const text = textInput.value.trim();

        // Validate input
        if (!text) {
            showError('분석할 문장을 입력해 주세요.');
            return;
        }

        // Reset UI
        hideError();
        hideResult();
        setLoading(true);

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || '분석 중 오류가 발생했습니다.');
            }

            displayResult(data);
        } catch (error) {
            console.error('Analysis Error:', error);
            showError(error.message);
        } finally {
            setLoading(false);
        }
    });

    function setLoading(isLoading) {
        if (isLoading) {
            analyzeBtn.disabled = true;
            analyzeBtn.textContent = '분석 중...';
            loadingArea.classList.remove('hidden');
        } else {
            analyzeBtn.disabled = false;
            analyzeBtn.textContent = '분석 하기';
            loadingArea.classList.add('hidden');
        }
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorBox.classList.remove('hidden');
    }

    function hideError() {
        errorBox.classList.add('hidden');
    }

    function displayResult(data) {
        sentimentValue.textContent = sentimentMap[data.sentiment] || data.sentiment;
        
        // Update color based on sentiment
        if (data.sentiment === 'positive') sentimentValue.style.color = '#fff176';
        else if (data.sentiment === 'negative') sentimentValue.style.color = '#ff6b6b';
        else sentimentValue.style.color = '#ffffff';

        confidenceValue.textContent = `${data.confidence}%`;
        confidenceBar.style.width = `${data.confidence}%`;
        reasonText.textContent = data.reason;

        resultCard.classList.remove('hidden');
        resultCard.scrollIntoView({ behavior: 'smooth' });
    }

    function hideResult() {
        resultCard.classList.add('hidden');
    }
});
