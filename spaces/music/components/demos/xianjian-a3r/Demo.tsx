import { useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Link, Stack, Typography } from '@mui/material';
import {
  ArrowBackRounded, ExploreRounded, MusicNoteRounded, OpenInNewRounded, PlayArrowRounded, QuizRounded, SchoolRounded,
} from '@mui/icons-material';
import { resolveContentHref } from '../../../../../src/site-paths';

const article = { spaceSlug: 'music', relativePath: 'xianjian-a3r.md' };
const instrument = resolveContentHref('./assets/xianjian-a3r.html', article, import.meta.env.BASE_URL)!;
const poster = resolveContentHref('./assets/xianjian-a3r.jpg', article, import.meta.env.BASE_URL);
const progressKey = 'xianjian:caged:v1';
const hints = {
  guitar: ['C → G → Am → F', '各 4 拍'],
  chord: ['点弦听音', '× 表示不弹'],
  scale: ['点弦听音', '点左侧弹空弦'],
  caged: ['CAGED', 'X 键止音'],
};
type Entry = 'guitar' | 'scale' | 'caged' | 'caged-explore' | 'caged-practice';

export default function GuitarDemo({ caged = false }: { caged?: boolean }) {
  const [entry, setEntry] = useState<Entry | null>(null);
  const [mode, setMode] = useState<keyof typeof hints>('guitar');
  const frame = useRef<HTMLIFrameElement>(null);
  const playerReady = useRef(false);
  const action = caged ? '学习 CAGED' : '开始弹奏';
  const open = (target: Entry) => {
    setMode(target === 'guitar' || target === 'scale' ? target : 'caged');
    setEntry(target);
  };
  const close = () => {
    // The player may still have edits queued behind an earlier save.
    const player = frame.current?.contentWindow;
    if (player && playerReady.current) player.postMessage({ type: 'xianjian:close' }, '*');
    else setEntry(null);
  };

  useEffect(() => {
    if (!entry) return;
    // The sandboxed player has an opaque origin and cannot use localStorage directly.
    function refresh() {
      const player = frame.current?.contentWindow;
      if (!player) return;
      try {
        player.postMessage({ type: 'xianjian:progress', data: localStorage.getItem(progressKey) }, '*');
      } catch {
        player.postMessage({ type: 'xianjian:progress', unavailable: true }, '*');
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === progressKey || event.key === null) refresh();
    }
    function onMessage(event: MessageEvent) {
      const player = frame.current?.contentWindow;
      if (!player || event.source !== player) return;
      const { type, mode, base, data } = event.data ?? {};
      if (type === 'xianjian:mode') {
        if (mode === 'guitar' || mode === 'chord' || mode === 'scale' || mode === 'caged') setMode(mode);
      } else if (type === 'xianjian:closed') {
        setEntry(null);
      } else if (type === 'xianjian:progress-read') {
        playerReady.current = true;
        refresh();
      } else if (type === 'xianjian:progress-write' && typeof data === 'string') {
        // A different tab may have saved while the iframe was answering.
        // Return its snapshot for the player to reapply only the pending edits.
        const commit = () => {
          const type = 'xianjian:progress-result';
          try {
            const latest = localStorage.getItem(progressKey);
            const saved = latest === base;
            if (saved) localStorage.setItem(progressKey, data);
            player.postMessage({ type, saved, data: saved ? data : latest }, '*');
          } catch {
            player.postMessage({ type, unavailable: true }, '*');
          }
        };
        if (navigator.locks) void navigator.locks.request(progressKey, commit).catch(commit);
        else commit();
      }
    }
    window.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', refresh);
    return () => {
      playerReady.current = false;
      window.removeEventListener('message', onMessage);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', refresh);
    };
  }, [entry]);

  return <>
    <ButtonBase
      disableRipple
      aria-label={action}
      aria-haspopup="dialog"
      onClick={() => open(caged ? 'caged' : 'guitar')}
      sx={{
        display: 'block', width: '100%', containerType: 'inline-size',
        bgcolor: '#151618', borderRadius: 1, overflow: 'hidden',
        '&.Mui-focusVisible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 3 },
        '&:hover > span': { bgcolor: '#ffda9e' },
      }}
    >
      <Box component="img" src={poster} alt="G 和弦指法，亮点标出第 6、5、1 弦的按弦位置"
        width={1710} height={659} sx={{ display: 'block', width: '100%', height: 'auto' }} />
      <Box component="span" sx={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 0.5,
        position: 'absolute', bottom: '12%', right: '9%', height: 44, px: 2.5,
        borderRadius: 6, bgcolor: '#f1bf7b', color: '#251a0d', fontSize: 16, fontWeight: 650,
        '@container (max-width: 340px)': { position: 'static', mb: 2 },
      }}>
        <PlayArrowRounded />{action}
      </Box>
    </ButtonBase>
    <Stack direction="row" alignItems="center" flexWrap="wrap" columnGap={1.5} sx={{ mt: 1, containerType: 'inline-size' }}>
      <Button size="small" aria-haspopup="dialog" startIcon={caged ? <ExploreRounded /> : <MusicNoteRounded />}
        onClick={() => open(caged ? 'caged-explore' : 'scale')}>
        {caged ? '自由探索' : '练习音阶'}
      </Button>
      <Button size="small" aria-haspopup="dialog" startIcon={caged ? <QuizRounded /> : <SchoolRounded />}
        onClick={() => open(caged ? 'caged-practice' : 'caged')}>
        {caged ? '专项练习' : '练习 CAGED'}
      </Button>
      <Typography variant="caption" color="text.secondary"
        sx={{ '@container (max-width: 460px)': { order: 1, flexBasis: '100%' } }}>
        首次演奏加载约 6.4 MB
      </Typography>
      <Link href={caged ? instrument + '#caged' : instrument} target="_blank" rel="noopener" variant="body2" underline="hover"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 36, ml: 'auto' }}>
        单独打开<OpenInNewRounded fontSize="inherit" />
      </Link>
    </Stack>

    {/* Closing the player releases its audio and WebGL context. */}
    {entry && <Dialog fullScreen open onClose={close} aria-label="弦间 · Yamaha A3R 吉他练习" transitionDuration={0}
      slotProps={{ paper: { sx: { bgcolor: '#141517', color: '#f5f4f1' } } }}>
      <Box component="iframe" ref={frame} title="弦间 3D 原声吉他" src={entry === 'guitar' ? instrument : instrument + '#' + entry}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" allowFullScreen
        onLoad={(event) => event.currentTarget.contentWindow?.focus()}
        sx={{ display: 'block', width: '100%', flex: 1, minHeight: 0, border: 0 }} />
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{
        borderTop: '1px solid #ffffff1b', px: { xs: 1.5, sm: 3 }, pb: 'env(safe-area-inset-bottom)',
      }}>
        <Typography variant="body2" sx={{
          color: '#f1bf7b', fontWeight: 600, whiteSpace: 'nowrap', '@media (max-width: 359px)': { fontSize: 12 },
        }}>
          {hints[mode][0]}
          <Box component="span" sx={{ ml: 1.5, color: '#c1bfbc', fontWeight: 400 }}>
            {hints[mode][1]}
          </Box>
        </Typography>
        {/* Leave the player its 340px minimum height on short landscape screens, plus the divider. */}
        <Button color="inherit" startIcon={<ArrowBackRounded />} onClick={close}
          sx={{ py: 0, flexShrink: 0, minHeight: 'clamp(34px, 100dvh - 341px, 48px)' }}>
          返回文章
        </Button>
      </Stack>
    </Dialog>}
  </>;
}
