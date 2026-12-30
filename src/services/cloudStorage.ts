import { supabase } from '../lib/supabase';
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_DOCUMENT_BYTES } from '../lib/validation';

const DOCUMENTS_BUCKET = 'documents';

export async function uploadPrivateDocument(
  userId: string,
  documentId: string,
  file: File
): Promise<{ storagePath: string }> {
  if (!supabase) throw new Error('Supabase Storage is not configured.');

  const lower = file.name.toLowerCase();
  const mime = file.type || (lower.endsWith('.pdf') ? 'application/pdf' : 'text/plain');
  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(mime)) {
    throw new Error('Only PDF and TXT files are allowed.');
  }
  if (file.size <= 0 || file.size > MAX_DOCUMENT_BYTES) {
    throw new Error('File must be between 1 byte and 50 MB.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const storagePath = `${userId}/${documentId}/${safeName}`;

  const { error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(storagePath, file, {
      contentType: mime,
      upsert: false,
    });

  if (error) throw error;
  return { storagePath };
}

export async function getSignedDocumentUrl(
  storagePath: string,
  expiresInSeconds = 900
): Promise<string> {
  if (!supabase) throw new Error('Supabase Storage is not configured.');
  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error || !data?.signedUrl) {
    throw error ?? new Error('Could not generate signed URL.');
  }
  return data.signedUrl;
}

export async function deletePrivateDocument(storagePath: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.storage.from(DOCUMENTS_BUCKET).remove([storagePath]);
  if (error) throw error;
}
