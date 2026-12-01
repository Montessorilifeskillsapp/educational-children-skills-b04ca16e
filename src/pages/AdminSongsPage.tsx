import React, { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, Music, Save, Trash2, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/components/AuthProvider';
import LoadingSpinner from '@/components/LoadingSpinner';
import AdminBackBar from '@/components/AdminBackBar';
import { useToast } from '@/hooks/use-toast';
import { generateAudioPreview } from '@/lib/audioPreview';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SONG_ALBUMS, type SongAlbumKey } from '../../supabase/functions/_shared/songAlbums';
import { matchSongImport, type SongImportDraft } from '@/lib/songBatchImport';

interface SongRow {
  id: string;
  album_key: SongAlbumKey;
  title: string;
  description: string | null;
  sort_order: number;
  storage_path: string;
  preview_path: string | null;
  preview_start_seconds: number;
  cover_path: string | null;
  duration_seconds: number | null;
  active: boolean;
}

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

const AdminSongsPage: React.FC = () => {
  const { user, loading: authLoading } = useAuthContext();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [songs, setSongs] = useState<SongRow[]>([]);
  const [purchases, setPurchases] = useState<{ user_id: string; email: string; purchased_at: string }[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [importDrafts, setImportDrafts] = useState<SongImportDraft[]>([]);
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState('');

  // New-song draft
  const [title, setTitle] = useState('');
  const [albumKey, setAlbumKey] = useState<SongAlbumKey>('album-2');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(String(songs.length + 1));
  const [previewStart, setPreviewStart] = useState('0');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  // Keep recently uploaded audio files so previews can be regenerated in-session.
  const audioFilesRef = useRef<Record<string, File>>({});

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setIsAdmin(false);
      return;
    }
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle()
      .then(({ data }) => setIsAdmin(!!data));
  }, [user, authLoading]);

  async function adminAccessToken() {
    const { data: session } = await supabase.auth.getSession();
    const accessToken = session.session?.access_token;
    if (!accessToken) throw new Error('Not authenticated');
    return accessToken;
  }

  async function callAdmin(payload: Record<string, unknown>) {
    const accessToken = await adminAccessToken();
    const res = await fetch(`${FUNCTIONS_URL}/admin-songs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
      },
      body: JSON.stringify(payload),
    });
    const result = await res.json().catch(() => ({ error: 'Unexpected response' }));
    if (!res.ok) throw new Error(result.error || `Request failed (${res.status})`);
    return result;
  }

  async function uploadAdminFile(kind: 'full' | 'preview' | 'cover', extension: string, file: File | Blob) {
    const accessToken = await adminAccessToken();
    const params = new URLSearchParams({ action: 'upload', kind, extension });
    const contentTypes: Record<string, string> = {
      mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac',
      jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
    };
    const res = await fetch(`${FUNCTIONS_URL}/admin-songs?${params}`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || contentTypes[extension.toLowerCase()] || 'application/octet-stream',
        Authorization: `Bearer ${accessToken}`,
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
      },
      body: file,
    });
    const result = await res.json().catch(() => ({ error: 'Unexpected response' }));
    if (!res.ok) throw new Error(result.error || `Upload failed (${res.status})`);
    return result as { path: string };
  }

  const refresh = async () => {
    try {
      const [list, buys, drafts] = await Promise.all([
        callAdmin({ action: 'list' }),
        callAdmin({ action: 'purchases' }),
        callAdmin({ action: 'album-2-drafts' }),
      ]);
      setSongs((list.songs ?? []) as SongRow[]);
      setPurchases(buys.purchases ?? []);
      setImportDrafts(drafts.drafts ?? []);
    } catch (err: any) {
      toast({ title: 'Could not load songs', description: err.message, variant: 'destructive' });
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      setLoading(true);
      await refresh();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  async function uploadAudioTrack(file: File, startSeconds: number) {
    const extension = file.name.split('.').pop() || 'mp3';
    const { path } = await uploadAdminFile('full', extension, file);

    const preview = await generateAudioPreview(file, startSeconds);
    const { path: previewPath } = await uploadAdminFile('preview', 'wav', preview.blob);

    return { path, previewPath, durationSeconds: preview.durationSeconds };
  }

  async function addSong() {
    if (!title.trim()) {
      toast({ title: 'Add a title first', variant: 'destructive' });
      return;
    }
    if (!audioFile) {
      toast({ title: 'Choose the song file first', variant: 'destructive' });
      return;
    }
    setAdding(true);
    try {
      const start = Math.max(0, Number(previewStart) || 0);
      const { path, previewPath, durationSeconds } = await uploadAudioTrack(audioFile, start);

      let coverPath: string | null = null;
      if (coverFile) {
        const extension = coverFile.name.split('.').pop() || 'jpg';
        const { path: uploadedCoverPath } = await uploadAdminFile('cover', extension, coverFile);
        coverPath = uploadedCoverPath;
      }

      await callAdmin({
        action: 'upsert',
        album_key: albumKey,
        title: title.trim(),
        description: description.trim() || null,
        sort_order: Number(sortOrder) || songs.length + 1,
        storage_path: path,
        preview_path: previewPath,
        preview_start_seconds: start,
        cover_path: coverPath,
        duration_seconds: durationSeconds,
        active: true,
      });

      setTitle('');
      setDescription('');
      setAudioFile(null);
      setCoverFile(null);
      setPreviewStart('0');
      await refresh();
      toast({ title: 'Song added', description: title.trim() });
    } catch (err: any) {
      toast({ title: 'Could not add the song', description: err.message, variant: 'destructive' });
    } finally {
      setAdding(false);
    }
  }

  async function importAlbum2() {
    setImporting(true);
    try {
      const matched = matchSongImport(importDrafts, importFiles);
      for (const { file } of matched) {
        if (!file.size || file.size > 50 * 1024 * 1024) throw new Error(`${file.name} must be non-empty and no larger than 50 MB.`);
      }
      const list = await callAdmin({ action: 'list' });
      const existing = (list.songs ?? []) as SongRow[];
      for (const [index, { draft, file }] of matched.entries()) {
        setImportProgress(`${index + 1} / ${matched.length} · ${draft.title}`);
        const saved = existing.find(song => song.id === draft.id && song.album_key === 'album-2');
        if (saved?.storage_path && saved.preview_path && saved.storage_path !== saved.preview_path) continue;
        const { path, previewPath, durationSeconds } = await uploadAudioTrack(file, 0);
        await callAdmin({
          action: 'upsert', id: draft.id, album_key: 'album-2', title: draft.title,
          description: draft.description, sort_order: draft.sort_order,
          storage_path: path, preview_path: previewPath, duration_seconds: durationSeconds,
          preview_start_seconds: 0, active: false,
        });
      }
      await callAdmin({ action: 'publish-album-2-import' });
      setImportFiles([]);
      setImportProgress('');
      toast({ title: 'Album 2 added', description: 'All ten songs, lyrics and previews are saved.' });
    } catch (err) {
      toast({ title: 'Album 2 upload paused', description: err instanceof Error ? err.message : 'Please try again.', variant: 'destructive' });
    } finally {
      await refresh();
      setImporting(false);
    }
  }

  async function saveSong(row: SongRow, patch: Partial<SongRow>) {
    const merged = { ...row, ...patch };
    setBusyId(row.id);
    try {
      await callAdmin({
        action: 'upsert',
        id: merged.id,
        album_key: merged.album_key,
        title: merged.title,
        description: merged.description,
        sort_order: merged.sort_order,
        storage_path: merged.storage_path,
        preview_path: merged.preview_path,
        preview_start_seconds: merged.preview_start_seconds,
        cover_path: merged.cover_path,
        duration_seconds: merged.duration_seconds,
        active: merged.active,
      });
      setSongs((prev) => prev.map((s) => (s.id === merged.id ? merged : s)));
    } catch (err: any) {
      toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  }

  async function replaceAudio(row: SongRow, file: File) {
    setBusyId(row.id);
    try {
      const { path, previewPath, durationSeconds } = await uploadAudioTrack(file, row.preview_start_seconds);
      audioFilesRef.current[row.id] = file;
      await saveSong(row, { storage_path: path, preview_path: previewPath, duration_seconds: durationSeconds });
      toast({ title: 'Audio replaced', description: row.title });
    } catch (err: any) {
      toast({ title: 'Upload failed', description: err.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  }

  async function replaceCover(row: SongRow, file: File) {
    setBusyId(row.id);
    try {
      const extension = file.name.split('.').pop() || 'jpg';
      const { path } = await uploadAdminFile('cover', extension, file);
      await saveSong(row, { cover_path: path });
      toast({ title: 'Cover updated', description: row.title });
    } catch (err: any) {
      toast({ title: 'Upload failed', description: err.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  }

  const [rebuilding, setRebuilding] = useState<string | null>(null);
  async function rebuildSamples() {
    try {
      const rows = songs.filter((s) => s.storage_path);
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        setRebuilding(`${i + 1} of ${rows.length}: ${row.title}`);
        const { url } = await callAdmin({ action: 'full-url', path: row.storage_path });
        const blob = await (await fetch(url)).blob();
        const preview = await generateAudioPreview(blob);
        const { path: previewPath } = await uploadAdminFile('preview', 'wav', preview.blob);
        await saveSong(row, { preview_path: previewPath, duration_seconds: preview.durationSeconds });
      }
      await refresh();
      toast({ title: 'Samples rebuilt', description: 'Every song now has a 10-second sample from its middle.' });
    } catch (err: any) {
      toast({ title: 'Rebuild failed', description: err.message, variant: 'destructive' });
    } finally {
      setRebuilding(null);
    }
  }

  async function deleteSong(row: SongRow) {
    if (!window.confirm(`Remove "${row.title}" and its audio files? This cannot be undone.`)) return;
    setBusyId(row.id);
    try {
      await callAdmin({ action: 'delete', id: row.id });
      delete audioFilesRef.current[row.id];
      await refresh();
      toast({ title: 'Song removed' });
    } catch (err: any) {
      toast({ title: 'Delete failed', description: err.message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  }

  if (authLoading || isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAdmin) return <Navigate to="/admin/verify" replace />;

  const activeCount = songs.filter((s) => s.active).length;

  return (
    <div className="min-h-screen p-6 max-w-5xl mx-auto space-y-6">
      <AdminBackBar />
      <header>
        <h1 className="text-3xl font-bold">Kerry's Montessori Songs</h1>
        <p className="text-muted-foreground">
          Upload the collection, set the order, and control what families see. A free 10-second sample is
          created automatically from the middle of each song.
        </p>
        <Button variant="outline" className="mt-3" onClick={rebuildSamples} disabled={importing || !!rebuilding || songs.length === 0}>
          {rebuilding ? `Rebuilding sample ${rebuilding}…` : 'Rebuild all 10-second samples'}
        </Button>
      </header>

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Songs', songs.length],
          ['Visible on the Songs page', activeCount],
          ['Album purchases', purchases.length],
        ].map(([label, value]) => (
          <Card key={label as string}>
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground">{label}</div>
              <div className="text-2xl font-bold">{value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Album 2</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="album-2-files">Album 2 MP3 files</Label>
            <Input id="album-2-files" type="file" accept=".mp3,audio/mpeg" multiple disabled={importing || adding || !!rebuilding}
              onChange={e => setImportFiles(Array.from(e.target.files ?? []))} />
          </div>
          {importFiles.length > 0 && <ul className="text-sm text-muted-foreground space-y-1">
            {importFiles.map(file => <li key={file.name} className="break-words">{file.name}</li>)}
          </ul>}
          {importProgress && <p role="status" className="text-sm text-muted-foreground">{importProgress}</p>}
          <Button onClick={importAlbum2} disabled={importing || adding || !!rebuilding || importFiles.length !== 10 || importDrafts.length !== 10}>
            {importing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" /> : <Upload className="w-4 h-4 mr-2" aria-hidden="true" />}
            {importing ? 'Uploading Album 2…' : 'Upload Album 2 · 10 songs'}
          </Button>
        </CardContent>
      </Card>

      {/* Add a new song */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Upload className="w-4 h-4" aria-hidden="true" />
            Add a song
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="song-album">Album</Label>
              <Select value={albumKey} onValueChange={v => { if (v === 'album-1' || v === 'album-2') setAlbumKey(v); }}>
                <SelectTrigger id="song-album"><SelectValue /></SelectTrigger>
                <SelectContent>{SONG_ALBUMS.map(a => <SelectItem key={a.key} value={a.key}>{a.title}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-title">Title</Label>
              <Input id="song-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. The Work Song" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-description">Short description (optional)</Label>
              <Input id="song-description" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-order">Order on the page</Label>
              <Input id="song-order" type="number" min={1} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-preview-start">Preview starts at (seconds)</Label>
              <Input id="song-preview-start" type="number" min={0} value={previewStart} onChange={(e) => setPreviewStart(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-audio">Song file (MP3 or similar)</Label>
              <Input
                id="song-audio"
                type="file"
                accept="audio/*"
                onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="song-cover">Cover art (optional)</Label>
              <Input
                id="song-cover"
                type="file"
                accept="image/*"
                onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
          <Button onClick={addSong} disabled={adding || importing}>
            {adding ? <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" /> : <Music className="w-4 h-4 mr-2" aria-hidden="true" />}
            {adding ? 'Uploading song and preview…' : 'Add song to this album'}
          </Button>
        </CardContent>
      </Card>

      {/* Existing songs */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="space-y-4">
          {songs.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No songs yet. Add the first song above — the Songs page stays hidden from members
                until at least one song is visible.
              </CardContent>
            </Card>
          )}
          {songs.map((row) => {
            const busy = importing || busyId === row.id;
            return (
              <Card key={row.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{row.title}</span>
                      {row.active ? (
                        <Badge>Visible</Badge>
                      ) : (
                        <Badge variant="secondary">Hidden</Badge>
                      )}
                    </div>
                    {busy && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" aria-hidden="true" />}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={`album-${row.id}`}>Album</Label>
                      <Select value={row.album_key} disabled={busy} onValueChange={v => { if (v === 'album-1' || v === 'album-2') void saveSong(row, { album_key: v }); }}>
                        <SelectTrigger id={`album-${row.id}`}><SelectValue /></SelectTrigger>
                        <SelectContent>{SONG_ALBUMS.map(a => <SelectItem key={a.key} value={a.key}>{a.title}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`title-${row.id}`}>Title</Label>
                      <Input
                        id={`title-${row.id}`}
                        defaultValue={row.title}
                        onBlur={(e) => e.target.value !== row.title && saveSong(row, { title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`desc-${row.id}`}>Description</Label>
                      <Input
                        id={`desc-${row.id}`}
                        defaultValue={row.description ?? ''}
                        onBlur={(e) => (e.target.value || null) !== row.description && saveSong(row, { description: e.target.value || null })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`order-${row.id}`}>Order</Label>
                      <Input
                        id={`order-${row.id}`}
                        type="number"
                        min={1}
                        defaultValue={row.sort_order}
                        onBlur={(e) => Number(e.target.value) !== row.sort_order && saveSong(row, { sort_order: Number(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`pstart-${row.id}`}>Preview starts at (seconds)</Label>
                      <Input
                        id={`pstart-${row.id}`}
                        type="number"
                        min={0}
                        defaultValue={row.preview_start_seconds}
                        onBlur={(e) =>
                          Number(e.target.value) !== row.preview_start_seconds &&
                          saveSong(row, { preview_start_seconds: Math.max(0, Number(e.target.value) || 0) })
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        Changing this takes effect the next time the song file or preview is uploaded.
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`audio-${row.id}`}>Replace song file</Label>
                      <Input
                        id={`audio-${row.id}`}
                        type="file"
                        accept="audio/*"
                        disabled={busy}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void replaceAudio(row, file);
                          e.target.value = '';
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`cover-${row.id}`}>Replace cover art</Label>
                      <Input
                        id={`cover-${row.id}`}
                        type="file"
                        accept="image/*"
                        disabled={busy}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void replaceCover(row, file);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between flex-wrap pt-1 gap-3">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`active-${row.id}`}
                        checked={row.active}
                        disabled={busy}
                        onCheckedChange={(checked) => saveSong(row, { active: checked === true })}
                      />
                      <Label htmlFor={`active-${row.id}`} className="text-sm font-normal">
                        Visible on the Songs page
                      </Label>
                    </div>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => deleteSong(row)}>
                      <Trash2 className="w-4 h-4 mr-1" aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminSongsPage;
