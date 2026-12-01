import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Download, ExternalLink, Loader2, Lock, Music, Pause, Play, School } from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthContext } from '@/components/AuthProvider';
import { useToast } from '@/hooks/use-toast';
import { useSongsCatalog, type SongTrack } from '@/hooks/useSongsCatalog';
import { isNativePurchaseAvailable } from '@/lib/revenuecat';
import { previewWindow } from '@/lib/songPreview';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useSEO } from '@/hooks/useSEO';
import SEOOptimizer from '@/components/SEOOptimizer';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/i18n/format';
import CheckoutRights from '@/components/legal/CheckoutRights';

import { SONG_ALBUMS, songAlbumByKey, type SongAlbumKey } from '../../supabase/functions/_shared/songAlbums';

const formatDuration = (seconds: number | null) => {
  if (!seconds || seconds <= 0) return null;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const SongsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const { toast } = useToast();
  const { loading, error, purchasedAlbums = [], songs } = useSongsCatalog();
  const isNative = isNativePurchaseAvailable();
  const { t } = useTranslation();
  const k = (key: string, opts?: Record<string, unknown>) => t(`pages.songs.${key}`, opts) as string;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewEndRef = useRef<number | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [signOpen, setSignOpen] = useState(false);
  const [signName, setSignName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState<SongAlbumKey>('album-1');

  useSEO({
    title: k('seoTitle'),
    description: k('seoDescription'),
    canonical: '/songs',
  });

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
    };
  }, []);

  const togglePlay = (song: SongTrack) => {
    const isFull = !!song.fullUrl;
    const url = isFull ? song.fullUrl : song.previewUrl;
    if (!url) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (playingId === song.id && !audio.paused) {
      audio.pause();
      setPlayingId(null);
      return;
    }
    previewEndRef.current = null;
    const start = () => {
      if (!isFull) {
        const win = previewWindow(audio.duration);
        audio.currentTime = win.start;
        previewEndRef.current = win.end;
      } else {
        audio.currentTime = 0;
      }
      void audio.play().then(() => setPlayingId(song.id)).catch(() => {
        toast({ title: k('playbackFailed'), description: k('tryAgainMoment'), variant: 'destructive' });
      });
    };
    if (audio.src !== url) {
      audio.src = url;
      audio.addEventListener('loadedmetadata', start, { once: true });
      audio.load();
    } else if (audio.readyState >= 1) {
      start();
    } else {
      audio.addEventListener('loadedmetadata', start, { once: true });
      audio.load();
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    const end = previewEndRef.current;
    if (audio && end !== null && audio.currentTime >= end) {
      audio.pause();
      previewEndRef.current = null;
      setPlayingId(null);
    }
  };

  const handleBuy = (key: SongAlbumKey) => {
    if (!songs.some(song => (song.album_key ?? 'album-1') === key)) return;
    setSelectedAlbum(key);
    setAgreed(false);
    if (!user) {
      navigate('/auth?redirect=/songs');
      return;
    }
    setSignOpen(true);
  };

  const startCheckout = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { planId: songAlbumByKey(selectedAlbum)?.planId, licenceSignature: { name: signName.trim(), agreed } },
      });
      if (error) throw new Error(error.message);
      const checkout = data as { url?: string; checkout_receipt?: string };
      const url = checkout.url;
      if (!url) throw new Error(k('checkoutNotStarted'));
      if (checkout.checkout_receipt) sessionStorage.setItem('song_checkout_receipt', checkout.checkout_receipt);
      window.location.href = url;
    } catch (err) {
      toast({
        title: k('checkoutFailed'),
        description: err instanceof Error ? err.message : k('tryAgain'),
        variant: 'destructive',
      });
      setBusy(false);
    }
  };
  const canSign = agreed && signName.trim().length >= 2;

  const openWebsite = () => {
    window.open('https://montessorilifeskillsapp.com/songs', '_system');
  };

  return (
    <SEOOptimizer>
      <PageLayout title={k('pageTitle')} onBack={() => navigate('/')}>
        <audio ref={audioRef} onEnded={() => setPlayingId(null)} onTimeUpdate={handleTimeUpdate} preload="none" />

        <Dialog open={signOpen} onOpenChange={(o) => !busy && setSignOpen(o)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{k('signTitle')}</DialogTitle>
              <DialogDescription>
                {k('signIntro')}
                <span className="block mt-2 font-medium text-foreground">{k('selectedAlbum', { album: k('albumLabel', { number: selectedAlbum === 'album-1' ? 1 : 2 }) })}</span>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <a href="/songs-licence" target="_blank" rel="noopener" className="text-sm text-primary underline inline-flex items-center gap-1">
                {k('readFull')} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <div className="flex items-start gap-3">
                <Checkbox id="licence-agree" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />
                <Label htmlFor="licence-agree" className="text-sm leading-snug font-normal">
                  {k('agree')}
                </Label>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="licence-name">{k('signatureLabel')}</Label>
                <Input id="licence-name" value={signName} onChange={(e) => setSignName(e.target.value)} placeholder={k('signaturePlaceholder')} maxLength={120} autoComplete="name" />
                <p className="text-xs text-muted-foreground">
                  {k('signedAs', { email: user?.email ?? '', date: formatDate(new Date(), { dateStyle: 'medium' }) })}
                </p>
              </div>
              <CheckoutRights />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSignOpen(false)} disabled={busy}>{k('cancel')}</Button>
              <Button data-adult-action="purchase" onClick={startCheckout} disabled={!canSign || busy}>
                {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />}
                {k('signAndPay')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="space-y-6">
          <header>
            <h2 className="text-xl font-bold text-foreground">{k('introTitle')}</h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-2xl">{k('introBody')}</p>
          </header>

          {/* Song list */}
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" aria-hidden="true" />
            </div>
          ) : error ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                {k('loadError')}
              </CardContent>
            </Card>
          ) : SONG_ALBUMS.map((album, albumIndex) => {
            const tracks = songs.filter(song => (song.album_key ?? 'album-1') === album.key);
            const owned = purchasedAlbums.includes(album.key);
            return (
            <section key={album.key} id={album.key} className="space-y-4 border-t border-border pt-6">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold text-foreground">{k('albumLabel', { number: albumIndex + 1 })}</h2>
                  <p className="text-lg font-semibold text-foreground mt-1">{k('priceLabel', { price: '$' + (album.unitAmount / 100).toFixed(2) })}</p>
                  <p className="text-sm text-muted-foreground mt-1">{k('separate')}</p>
                  {owned && <p className="text-sm text-foreground mt-2 inline-flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{k('owned')}</p>}
                </div>
                {!owned && tracks.length > 0 && (isNative ?
                  <Button data-adult-action="external" variant="outline" onClick={openWebsite}><ExternalLink className="w-4 h-4 mr-2" />{k('buyWebsite')}</Button> :
                  <Button data-adult-action="purchase" onClick={() => handleBuy(album.key)} disabled={busy}><Music className="w-4 h-4 mr-2" />{user ? k('getFull') : k('signInToBuy')}</Button>
                )}
              </div>
              {tracks.length === 0 ? <p className="text-sm text-muted-foreground py-4">{k('notYet')}</p> :
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tracks.map((song, index) => {
                const isPlaying = playingId === song.id;
                const fullAvailable = !!song.fullUrl;
                return (
                  <Card key={song.id} className="overflow-hidden flex flex-col">
                    <div className="relative bg-muted">
                      {song.coverUrl ? (
                        <img decoding="async"
                          src={song.coverUrl}
                          alt={k('coverAlt', { title: song.title })}
                          className="w-full h-40 object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-40 flex items-center justify-center bg-primary/5">
                          <Music className="w-10 h-10 text-primary/40" aria-hidden="true" />
                        </div>
                      )}
                      <Button
                        variant="outline"
                        disabled={!song.fullUrl && !song.previewUrl}
                        onClick={() => togglePlay(song)}
                        className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-background/90 backdrop-blur px-4 py-2 text-sm font-medium shadow hover:bg-background transition-colors"
                        aria-label={isPlaying ? k('pauseLabel', { title: song.title }) : k('previewLabel', { title: song.title })}
                      >
                        {isPlaying ? (
                          <Pause className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Play className="w-4 h-4" aria-hidden="true" />
                        )}
                        {isPlaying ? k('pause') : fullAvailable ? k('play') : k('preview')}
                      </Button>
                      <span className="absolute top-3 right-3 text-xs rounded-full bg-background/90 px-2 py-0.5 text-muted-foreground">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <CardContent className="p-4 flex-1 flex flex-col">
                      <h3 className="font-semibold text-foreground">{song.title}</h3>
                      {song.description && (
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2 flex-1">{song.description}</p>
                      )}
                      <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                        <span>
                          {formatDuration(song.duration_seconds) ? k('fullSongLength', { length: formatDuration(song.duration_seconds) }) : k('fullSong')}
                        </span>
                        {fullAvailable ? (
                          <span className="inline-flex items-center gap-1 text-primary font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                             {k('fullAccess')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            {k('withCollection')}
                          </span>
                        )}
                      </div>
                      {fullAvailable && song.downloadUrl && (
                        <Button asChild variant="outline" size="sm" className="mt-3 w-full">
                          <a href={song.downloadUrl} aria-label={k('downloadLabel', { title: song.title })}>
                            <Download className="w-4 h-4 mr-2" aria-hidden="true" />
                            {k('download')}
                          </a>
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
              </div>}
            </section>
            );
          })}

          {/* Schools licensing */}
          <Card>
            <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-full bg-primary/15 text-primary shrink-0">
                  <School className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{k('schoolsTitle')}</h3>
                  <p className="text-sm text-muted-foreground">
                    {k('schoolsBody')}{' '}
                    <a href="/songs-licence" className="underline">{k('readLicense')}</a>
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" className="shrink-0">
                <a
                  href="mailto:montessorilifeskills@gmail.com?subject=School%20license%3A%20app%2C%20School%20Portal%20and%20songs"
                >
                  {k('askSchool')}
                </a>
              </Button>
            </CardContent>
          </Card>

           <p className="text-xs text-muted-foreground text-center">
             {k('copyright')}
             {' '}<a href="/terms-of-service" className="underline hover:text-foreground">{k('copyrightLink')}</a>
          </p>
        </div>
      </PageLayout>
    </SEOOptimizer>
  );
};

export default SongsPage;
