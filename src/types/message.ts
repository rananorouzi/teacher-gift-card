export type WallMessage = {
  id: number;
  name: string;
  content: string;
  created_at: string;
  voice_mime?: string | null;
  voice_base64?: string | null;
};
