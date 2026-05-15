require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { OpenAI } = require('openai');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Clients
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder'
);

// Middleware
app.use(cors());
app.use(express.json());

// In Vercel, static files are served from the root 'public' directory automatically.
// We keep this for local development but it won't interfere with Vercel.
if (process.env.NODE_ENV !== 'production') {
    app.use(express.static(path.join(__dirname, '../public')));
}

// API Routes
app.post('/api/analyze', async (req, res) => {
    const { text } = req.body;

    // 1. Validation
    if (!text || typeof text !== 'string' || text.trim() === '') {
        return res.status(400).json({ error: '분석할 텍스트를 입력해주세요.' });
    }

    if (text.length > 1000) {
        return res.status(400).json({ error: '텍스트는 최대 1000자까지 입력 가능합니다.' });
    }

    try {
        // 2. OpenAI Sentiment Analysis
        // Using Structured Outputs (JSON Mode)
        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini", // or gpt-3.5-turbo
            messages: [
                {
                    role: "system",
                    content: "너는 한국어 텍스트 감성 분석기다. 사용자 텍스트를 positive, negative, neutral 중 하나로 분류한다. confidence는 0부터 100 사이의 정수로 작성한다. reason은 한국어로 한 문장만 작성한다. 과장하지 말고 텍스트 근거만 사용한다. 반드시 JSON 형식으로 응답하라: { \"sentiment\": \"positive|negative|neutral\", \"confidence\": 0-100, \"reason\": \"string\" }"
                },
                {
                    role: "user",
                    content: text
                }
            ],
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(response.choices[0].message.content);

        // 3. Optional: Save to Supabase
        try {
            if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
                const { error: dbError } = await supabase
                    .from('sentiment_logs')
                    .insert([
                        {
                            input_text: text,
                            sentiment: result.sentiment,
                            confidence: result.confidence,
                            reason: result.reason
                        }
                    ]);
                
                if (dbError) {
                    console.error('Supabase Save Error:', dbError.message);
                }
            }
        } catch (dbErr) {
            console.error('Supabase Integration Error:', dbErr.message);
            // Non-blocking error
        }

        // 4. Return Result
        res.json(result);

    } catch (error) {
        console.error('OpenAI API Error:', error);
        res.status(500).json({ error: 'AI 분석 중 문제가 발생했습니다. API 키 설정을 확인하거나 잠시 후 다시 시도해주세요.' });
    }
});

// Start Server
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = app;
