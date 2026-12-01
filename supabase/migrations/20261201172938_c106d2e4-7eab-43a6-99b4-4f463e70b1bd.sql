ALTER TABLE public.songs ADD COLUMN album_key text NOT NULL DEFAULT 'album-1';
CREATE OR REPLACE FUNCTION public.validate_song_album() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF NEW.album_key NOT IN ('album-1','album-2') THEN RAISE EXCEPTION 'Invalid song album'; END IF; RETURN NEW; END; $$;
CREATE TRIGGER songs_validate_album BEFORE INSERT OR UPDATE ON public.songs FOR EACH ROW EXECUTE FUNCTION public.validate_song_album();
CREATE INDEX songs_album_active_order_idx ON public.songs(album_key, active, sort_order);