import { createClient } from '@/utils/supabase/client';

export const uploadImageToSupabase = async (
  file: File,
  bucket: string = 'equipment-images'
): Promise<string> => {
  const supabase = createClient();

  // Check if user is authenticated
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('User must be authenticated to upload images');
  }

  // Generate unique filename
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random()
    .toString(36)
    .substring(2)}.${fileExt}`;

  console.log('Uploading file:', fileName, 'to bucket:', bucket);

  // Upload file to Supabase storage
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    console.error('Upload error:', error);
    throw new Error(`Failed to upload image: ${error.message}`);
  }

  console.log('Upload successful:', data);

  // Get public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(fileName);

  console.log('Public URL:', publicUrl);
  return publicUrl;
};

export const deleteImageFromSupabase = async (
  imageUrl: string,
  bucket: string = 'equipment-images'
): Promise<void> => {
  const supabase = createClient();

  // Extract filename from URL
  const fileName = imageUrl.split('/').pop();

  if (!fileName) {
    throw new Error('Invalid image URL');
  }

  const { error } = await supabase.storage.from(bucket).remove([fileName]);

  if (error) {
    throw new Error(`Failed to delete image: ${error.message}`);
  }
};
