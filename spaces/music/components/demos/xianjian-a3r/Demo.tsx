import { useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Link, Stack, Typography } from '@mui/material';
import { ArrowBackRounded, MusicNoteRounded, OpenInNewRounded, PlayArrowRounded } from '@mui/icons-material';
import { resolveContentHref } from '../../../../../src/site-paths';

const article = { spaceSlug: 'music', relativePath: 'xianjian-a3r.md' };
const instrument = resolveContentHref('./assets/xianjian-a3r.html', article, import.meta.env.BASE_URL);
const poster = resolveContentHref('./assets/xianjian-a3r.jpg', article, import.meta.env.BASE_URL);

const exercises = [
  ['scale', '练习音阶'], ['caged', 'CAGED 指板'], ['find', '随机找音'],
  ['interval', '音程探索'], ['triad', '三和弦'],
] as const;
const tips = {
  guitar: ['C → G → Am → F', '各 4 拍'],
  chord: ['点弦听音', '× 不弹'],
  scale: ['点弦听音', '点左侧弹空弦'],
  caged: ['CAGED', '选和弦和指型'],
  find: ['随机找音', '看题目选音'],
  interval: ['音程探索', '点指板选音'],
  triad: ['三和弦', '听最低音'],
};
type Mode = keyof typeof tips;

export default function GuitarDemo() {
  const [entry, setEntry] = useState<Mode | null>(null);
  const [mode, setMode] = useState<Mode>('guitar');
  const frame = useRef<HTMLIFrameElement>(null);
  const open = (mode: Mode) => {
    setMode(mode);
    setEntry(mode);
  };
  const close = () => setEntry(null);

  useEffect(() => {
    if (!entry) return;
    // A sandboxed frame has an opaque origin. Only accept the mounted player's mode.
    function onMode(event: MessageEvent) {
      if (event.source && event.source === frame.current?.contentWindow && event.data?.type === 'xianjian:mode') {
        if (Object.hasOwn(tips, event.data.mode)) setMode(event.data.mode);
      }
    }
    window.addEventListener('message', onMode);
    return () => window.removeEventListener('message', onMode);
  }, [entry]);

  return <>
    <ButtonBase
      disableRipple
      aria-label="开始弹奏"
      aria-haspopup="dialog"
      onClick={() => open('guitar')}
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
        <PlayArrowRounded />开始弹奏
      </Box>
    </ButtonBase>
    <Stack direction="row" alignItems="center" flexWrap="wrap" columnGap={0.5} sx={{ mt: 1 }}>
      {exercises.map(([id, label]) => (
        <Button key={id} size="small" aria-haspopup="dialog" startIcon={id === 'scale' ? <MusicNoteRounded /> : undefined}
          sx={{ minWidth: 0, minHeight: 40, textTransform: 'none' }} onClick={() => open(id)}>
          {label}
        </Button>
      ))}
    </Stack>
    <Stack direction="row" alignItems="center" flexWrap="wrap" columnGap={1.5} sx={{ containerType: 'inline-size' }}>
      <Typography variant="caption" color="text.secondary"
        sx={{ '@container (max-width: 315px)': { order: 1, flexBasis: '100%' } }}>
        首次演奏加载约 6.4 MB
      </Typography>
      <Link href={instrument} target="_blank" rel="noopener" variant="body2" underline="hover"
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
          {tips[mode][0]}
          <Box component="span" sx={{ ml: 1.5, color: '#c1bfbc', fontWeight: 400 }}>
            {tips[mode][1]}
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
