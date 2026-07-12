import { supabase } from './supabase';

export async function logActivity(
  assetId: string,
  type: string,
  description: string,
  metadata: Record<string, unknown> = {}
) {
  const { error } = await supabase.from('activity_log').insert({
    asset_id: assetId,
    type,
    description,
    metadata,
  });
  if (error) console.error('Failed to log activity:', error.message);
}

export async function uploadEvidence(
  file: File,
  issueId: string | null,
  maintenanceId: string | null,
  uploadedByName: string = 'Owner'
) {
  const ext = file.name.split('.').pop() || 'bin';
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `${issueId ?? maintenanceId ?? 'general'}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('evidence')
    .upload(path, file, { cacheControl: '3600', upsert: false });

  if (uploadError) throw new Error(uploadError.message);

  const { data: urlData } = supabase.storage.from('evidence').getPublicUrl(path);
  const publicUrl = urlData.publicUrl;

  const { data, error: dbError } = await supabase
    .from('evidence')
    .insert({
      issue_id: issueId,
      maintenance_id: maintenanceId,
      storage_path: path,
      public_url: publicUrl,
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      uploaded_by_name: uploadedByName,
    })
    .select()
    .single();

  if (dbError) throw new Error(dbError.message);
  return data;
}

export async function deleteEvidence(id: string, storagePath: string) {
  const { error: storageError } = await supabase.storage.from('evidence').remove([storagePath]);
  if (storageError) console.error('Storage delete error:', storageError.message);

  const { error } = await supabase.from('evidence').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
