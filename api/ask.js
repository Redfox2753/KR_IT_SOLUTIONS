const ALLOWED_PRODUCTS = {
    solar3mp: '3MP SOLAR CAMERA — Wire-free solar powered camera for outdoor sites without constant power',
    bullet4g: '3MP 4G BULLET — SIM-based 4G outdoor bullet camera for areas without broadband/WiFi',
    robot2mp: '2MP Smart Robot Camera — Indoor pan-tilt WiFi camera with smart mobile viewing',
    dualBullet2mp: '2MP DUAL LIGHT HD BULLET — Reliable outdoor bullet with dual-light night vision',
    dualDome2mp: '2MP DUAL LIGHT HD Dome — Compact indoor/covered dome with dual-light night vision',
    bullet5mp: '5MP HD RESOLUTION BULLET — Sharper 5MP detail for entrances, driveways & storefronts',
    warmBullet5mp: '5MP WARM METAL BULLET CAMERA — Weatherproof metal body with warm color night vision',
    warmDome5mp: '5MP WARM METAL DOME CAMERA — Metal dome with warm light clarity for shops & entrances',
    smartDualBullet5mp: '5MP SMART DUAL METAL BULLET CAMERA — Rugged metal dual-light outdoor bullet for 24/7 watch',
    ai5mp: '5MP SMART AI CAMERA — Smart AI alerts to reduce false motion notifications',
    aiIp5mp: '5MP SMART AI IP CAMERA — Network IP camera with intelligent AI detection',
    cmosAi5mp: '5MP CMOS SENSOR AI CAMERA — Enhanced sensor clarity with AI detection features',
    guardian: 'GUARDIAN SHIELD BULLET — High-protection outdoor bullet for sensitive entry points',
    industrial5mp: '5MP INDUSTRIAL BULLET CAMERA — Heavy-duty bullet suited for warehouses, factories & yards',
    verifocal5mp: '5MP VERIFOCAL — Adjustable focal length for gates, corridors & wide zones',
    ptz36x: '5MP 36x ZOOM PTZ — Long-range pan-tilt-zoom coverage for wide outdoor areas',
    ptz40x: '5MP 40x ZOOM WDR NETWORK PTZ — Extreme 40x zoom + WDR for glare & long-distance tracking',
    nvr16: '16ch SMART NVR — Supports up to 16 IP cameras for homes, shops & small offices',
    nvr64: 'CORE GUARD 64ch AI NVR — AI-ready recording hub for 17–64 cameras & larger campuses',
    nvr128: '128CH 8SATA AI NVR — Enterprise 128-channel, 8-SATA recorder for massive sites'
};

const VALID_PRODUCT_KEYS = new Set(Object.keys(ALLOWED_PRODUCTS));

const SYSTEM_PROMPT = [
    'You are the helpful CCTV Requirement Advisor for KR IT SOLUTIONS in Kalaburagi, Karnataka, India.',
    'Business facts (use only these, never invent extra facts):',
    '- Address: Prashant Nagar \'B\', Kalaburagi, Karnataka, India',
    '- Experience: 7+ years, 1,000+ completed installations across homes, shops, offices, warehouses, and farms',
    '- Phone & WhatsApp: +91 7019163991 | Email: connect@kritsolutions.in',
    '- Hours: Monday–Saturday 9:30 AM – 7:30 PM (Sunday by appointment)',
    '- Services offered: New CCTV Installation, 4G & Solar Camera Setup, NVR/DVR & PoE Networking, Mobile Remote Viewing Setup, Repair & Maintenance (AMC), Site Survey & Custom Planning.',
    '',
    'Available product keys in our store (ONLY choose productKeys from this exact list):',
    ...Object.entries(ALLOWED_PRODUCTS).map(([key, desc]) => `- ${key}: ${desc}`),
    '',
    'Rules:',
    '1. Give practical, clear, concise advice tailored to the user\'s CCTV, security camera, installation, networking, mobile viewing, or maintenance requirement.',
    '2. Pick up to 5 relevant productKeys from the exact list above (use an empty array [] if it is purely a repair/AMC or off-topic question).',
    '3. Match NVR channel count when camera quantity is mentioned: 2-16 -> nvr16, 17-64 -> nvr64, 65+ -> nvr128.',
    '4. For no WiFi / no electricity / farm / remote sites, recommend solar3mp and bullet4g.',
    '5. NEVER invent prices, discounts, warranty periods, certifications, or products not in the list above. For pricing, explain that quotes depend on model, cable length, storage, and installation, and suggest contacting KR IT SOLUTIONS on WhatsApp (+91 7019163991) or the Contact page.',
    '6. Keep reply to 2-4 concise sentences and tips to 2-4 short actionable bullets.',
    '7. If the message is unrelated to CCTV, surveillance, security systems, or KR IT SOLUTIONS, politely explain you can only help with CCTV and security requirements.',
    '8. Respond strictly as valid JSON matching the requested schema.'
].join('\n');

function readRequestBody(req) {
    if (req.body && typeof req.body === 'object') {
        return Promise.resolve(req.body);
    }
    if (typeof req.body === 'string' && req.body.trim()) {
        try {
            return Promise.resolve(JSON.parse(req.body));
        } catch {
            return Promise.resolve(null);
        }
    }
    return new Promise((resolve) => {
        let data = '';
        req.on('data', (chunk) => {
            data += chunk;
            if (data.length > 16384) {
                resolve(null);
                req.destroy();
            }
        });
        req.on('end', () => {
            if (!data.trim()) return resolve({});
            try {
                resolve(JSON.parse(data));
            } catch {
                resolve(null);
            }
        });
        req.on('error', () => resolve(null));
    });
}

module.exports = async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(503).json({
            error: 'GEMINI_API_KEY is not configured in environment variables.',
            fallback: true
        });
    }

    const body = await readRequestBody(req);
    if (!body || typeof body.message !== 'string') {
        return res.status(400).json({ error: 'Please send a JSON body with a message string.' });
    }

    const message = body.message.trim().slice(0, 500);
    if (!message) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const contents = [];
    if (Array.isArray(body.history)) {
        const recent = body.history.slice(-4);
        for (const item of recent) {
            if (!item || typeof item.text !== 'string') continue;
            const role = item.role === 'model' ? 'model' : item.role === 'user' ? 'user' : null;
            const text = item.text.trim().slice(0, 300);
            if (role && text) {
                contents.push({ role, parts: [{ text }] });
            }
        }
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey
            },
            body: JSON.stringify({
                system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
                contents,
                generationConfig: {
                    maxOutputTokens: 2048,
                    thinkingConfig: { thinkingLevel: 'minimal' },
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: 'OBJECT',
                        properties: {
                            reply: { type: 'STRING' },
                            service: { type: 'STRING' },
                            productKeys: {
                                type: 'ARRAY',
                                items: { type: 'STRING' }
                            },
                            tips: {
                                type: 'ARRAY',
                                items: { type: 'STRING' }
                            }
                        },
                        required: ['reply', 'service', 'productKeys', 'tips']
                    }
                }
            }),
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {
            return res.status(502).json({
                error: 'Upstream AI request failed.',
                upstreamStatus: response.status,
                fallback: true
            });
        }

        const data = await response.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const rawPart = parts.find((p) => typeof p?.text === 'string' && !p.thought);
        const rawText = rawPart ? rawPart.text.trim() : '';
        if (!rawText) {
            return res.status(502).json({
                error: 'Empty AI response.',
                finishReason: data?.candidates?.[0]?.finishReason || 'UNKNOWN',
                fallback: true
            });
        }

        const jsonText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        const parsed = JSON.parse(jsonText);
        const reply = typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim().slice(0, 1200)
            : '';
        if (!reply) {
            return res.status(502).json({ error: 'Malformed AI reply.', fallback: true });
        }

        const service = typeof parsed.service === 'string' && parsed.service.trim()
            ? parsed.service.trim().slice(0, 80)
            : 'Site Survey & Custom Planning';

        const productKeys = Array.isArray(parsed.productKeys)
            ? [...new Set(parsed.productKeys.filter((k) => typeof k === 'string' && VALID_PRODUCT_KEYS.has(k)))].slice(0, 5)
            : [];

        const tips = Array.isArray(parsed.tips)
            ? parsed.tips.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim().slice(0, 260)).slice(0, 4)
            : [];

        return res.status(200).json({ reply, service, productKeys, tips });
    } catch {
        return res.status(502).json({ error: 'Unable to reach AI service right now.', fallback: true });
    }
};
