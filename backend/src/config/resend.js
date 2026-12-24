import { Resend } from 'resend';
import { env } from './env.js';

export const isResendConfigured = Boolean(env.resendApiKey);

export const resend = isResendConfigured ? new Resend(env.resendApiKey) : null;
