export const INITIAL_AI_PRICING = [
    { provider: 'gemini', model: 'gemini-2.5-flash', inputPricePer1MTokens: 0.30, outputPricePer1MTokens: 2.50, audioInputPricePer1MTokens: 1.00, supportsAudio: true, isDefault: true },
    { provider: 'gemini', model: 'gemini-2.5-flash-lite', inputPricePer1MTokens: 0.10, outputPricePer1MTokens: 0.40, audioInputPricePer1MTokens: 0.30, supportsAudio: true, isDefault: true },
    { provider: 'gemini', model: 'gemini-3.1-flash-lite-preview', inputPricePer1MTokens: 0.25, outputPricePer1MTokens: 1.50, audioInputPricePer1MTokens: 0.50, supportsAudio: true, isDefault: true },
    { provider: 'gemini', model: 'gemini-3-flash', inputPricePer1MTokens: 0.50, outputPricePer1MTokens: 3.00, audioInputPricePer1MTokens: 1.00, supportsAudio: true, isDefault: true },
    { provider: 'anthropic', model: 'claude-haiku-4-5', inputPricePer1MTokens: 3.00, outputPricePer1MTokens: 15.00, supportsAudio: false, isDefault: true },
    { provider: 'anthropic', model: 'claude-sonnet-4-6', inputPricePer1MTokens: 1.00, outputPricePer1MTokens: 5.00, supportsAudio: false, isDefault: true },
];
