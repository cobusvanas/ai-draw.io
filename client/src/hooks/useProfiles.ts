import { useState, useEffect, useCallback } from 'react';
import { profileService, ProfileSummary, PromptProfile, ProfileFields } from '../services/profileService';

export function useProfiles() {
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await profileService.list();
      setProfiles(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const deleteProfile = async (id: string) => {
    await profileService.delete(id);
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  return { profiles, loading, error, refresh: fetchProfiles, deleteProfile };
}

export function useProfile(id: string | undefined) {
  const [profile, setProfile] = useState<PromptProfile | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    profileService
      .get(id)
      .then(setProfile)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load profile'))
      .finally(() => setLoading(false));
  }, [id]);

  const saveProfile = async (data: { name: string; description?: string; fields: ProfileFields }) => {
    if (id) {
      const updated = await profileService.update(id, data);
      setProfile(updated);
      return updated;
    } else {
      const created = await profileService.create(data);
      setProfile(created);
      return created;
    }
  };

  return { profile, loading, error, saveProfile };
}
