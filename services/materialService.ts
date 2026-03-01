import { supabase } from '../lib/supabaseClient';

export interface StudyMaterial {
  id?: string;
  title: string;
  content: string;
  user_id: string;
  created_at?: string;
}

export const saveStudyMaterial = async (title: string, content: string, userId: string) => {
  const { data, error } = await supabase
    .from('materials')
    .insert([
      { title, content, user_id: userId },
    ])
    .select();

  if (error) {
    console.error('Error saving material:', error);
    throw error;
  }
  return data;
};

export const fetchUserMaterials = async (userId: string) => {
  const { data, error } = await supabase
    .from('materials')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching materials:', error);
    throw error;
  }
  return data;
};
