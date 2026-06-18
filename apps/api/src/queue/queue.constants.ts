export const QUEUE_NAMES = {
    EXPORTS: 'exports',
    PDFS: 'pdfs',
    AI: 'ai',
    TRIAL_USAGE: 'trial-usage',
} as const;
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
