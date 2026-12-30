import { z } from 'zod';

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(1, 'Display name is required').max(80),
  timezone: z.string().trim().min(1).max(64),
  daily_study_goal_minutes: z.number().int().min(5).max(720),
});

export const subjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(80),
  short_name: z.string().trim().min(1).max(24),
  tone: z.enum(['sage', 'sky', 'lavender', 'peach']),
  icon: z.enum(['code', 'sigma', 'zap', 'flask', 'book']),
  description: z.string().max(280).default(''),
});

export const noteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().max(200_000),
  category: z.enum(['personal', 'ai', 'chapter', 'video', 'general']).default('personal'),
  source_page: z.number().int().positive().nullable().optional(),
  source_excerpt: z.string().max(1000).nullable().optional(),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
  duration_minutes: z.number().int().min(1).max(480),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  reminder: z.boolean().default(false),
});

export const youtubeUrlSchema = z
  .string()
  .trim()
  .url('Enter a valid URL')
  .refine(
    (val) => {
      try {
        const host = new URL(val).hostname.replace(/^www\./, '').replace(/^m\./, '');
        return host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com';
      } catch {
        return false;
      }
    },
    { message: 'URL must be a YouTube video or playlist link' }
  );

export const ALLOWED_UPLOAD_MIME_TYPES = ['application/pdf', 'text/plain'];
export const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;
